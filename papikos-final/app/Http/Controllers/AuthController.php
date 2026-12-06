<?php

namespace App\Http\Controllers;

use App\Models\Pengguna;
use App\Services\{BusinessEvents, IdentityGateway, MessageDelivery};
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Auth, Crypt, DB, Hash, RateLimiter};
use Illuminate\Support\Str;
use Illuminate\Validation\{Rule, ValidationException};

class AuthController extends Controller
{
    public function __construct(private BusinessEvents $events, private MessageDelivery $messages) {}

    public function captcha(Request $r)
    {
        $a = random_int(2, 19); $b = random_int(2, 19);
        $r->session()->put('captcha', ['hash' => hash('sha256', (string) ($a + $b)), 'expires' => time() + 180]);
        return response()->json(['question' => "Berapa hasil $a + $b?", 'csrfToken' => csrf_token()]);
    }

    private function checkCaptcha(Request $r): void
    {
        $saved = $r->session()->pull('captcha');
        if (!$saved || $saved['expires'] < time() || !hash_equals($saved['hash'], hash('sha256', (string) $r->input('captcha', '')))) {
            throw ValidationException::withMessages(['captcha' => 'Jawaban verifikasi keamanan tidak cocok atau telah kedaluwarsa.']);
        }
    }

    private function ticket(array $data): string
    {
        return Crypt::encryptString(json_encode($data + ['expires' => time() + 1800]));
    }

    private function readTicket(string $ticket, string $purpose): array
    {
        try { $data = json_decode(Crypt::decryptString($ticket), true, flags: JSON_THROW_ON_ERROR); }
        catch (\Throwable $e) { abort(422, 'Permintaan verifikasi tidak sah.'); }
        abort_unless(($data['purpose'] ?? '') === $purpose && ($data['expires'] ?? 0) > time(), 422, 'Permintaan verifikasi sudah berakhir.');
        return $data;
    }

    public function register(Request $r)
    {
        $this->checkCaptcha($r);
        $r->merge(['email' => mb_strtolower(trim($r->input('email', '')))]);
        $d=$r->validate(['name'=>'required|string|min:3|max:100','email'=>['required','email','max:191',Rule::unique('pengguna','email')],
            'role'=>['required',Rule::in(['tenant','owner'])],'password'=>'required|string|min:8|max:100']);
        DB::transaction(function () use ($d) {
            $id=DB::table('pengguna')->insertGetId(['nama'=>$d['name'],'email'=>$d['email'],'hp'=>null,
                'password_hash'=>Hash::make($d['password']),'peran'=>$d['role']==='tenant'?'penyewa':'pemilik','status'=>'aktif','created_at'=>now()]);
            $this->events->record($id,'registrasi','pengguna:'.$id);
        });
        return response()->json(['message'=>'Akun berhasil dibuat. Silakan masuk. Lengkapi identitas saat akan mengajukan kos.'],201);
    }

    public function complete(Request $r, IdentityGateway $identity)
    {
        $u=$r->user();
        $d=$r->validate(['name'=>'required|string|min:3|max:100','nik'=>'required|digits:16','phone'=>['required','regex:/^(?:08|62)\d{8,13}$/',Rule::unique('pengguna','hp')->ignore($u->id)]]);
        $hash=hash_hmac('sha256',$d['nik'],config('app.key'));
        $result=$identity->verify($d['nik'],$d['name']);
        if ($result['status']!=='sesuai') throw ValidationException::withMessages(['nik'=>'Identitas belum dapat diverifikasi. Periksa nama dan NIK atau coba kembali.']);
        DB::transaction(function () use ($u,$d,$hash,$result) {
            $fresh=DB::table('pengguna')->where('id',$u->id)->lockForUpdate()->firstOrFail();
            if ($fresh->nik_lookup_hash && $fresh->nik_lookup_hash!==$hash) throw ValidationException::withMessages(['nik'=>'NIK yang sudah tersimpan tidak dapat diganti sendiri.']);
            if (DB::table('pengguna')->where('nik_lookup_hash',$hash)->where('id','<>',$u->id)->exists()) throw ValidationException::withMessages(['nik'=>'Identitas sudah digunakan akun lain.']);
            DB::table('pengguna')->where('id',$u->id)->update(['nama'=>$d['name'],'nik_ciphertext'=>Crypt::encryptString($d['nik']),'nik_lookup_hash'=>$hash]);
            DB::table('verifikasi_identitas')->insert($result+['pengguna_id'=>$u->id,'verified_at'=>now()]);
            $this->events->record($u->id,'lengkapi_identitas','pengguna:'.$u->id);
        },3);
        $challenges=[];
        if ($u->hp!==$d['phone'] || !$u->hp_verified_at) $challenges[]=$this->issueCode($u->id,'hp_baru',$d['phone']);
        return response()->json(['message'=>$challenges?'Identitas tersimpan. Verifikasi nomor HP untuk melanjutkan pengajuan.':'Data pengajuan sudah lengkap.','challenges'=>$challenges]);
    }

    private function issueCode(int $user, string $kind, string $destination): array
    {
        DB::table('token_akun')->where('pengguna_id',$user)->where('jenis',$kind)->whereNull('used_at')->update(['used_at'=>now()]);
        $code = (string) random_int(100000,999999); $nonce = Str::random(40);
        $id = DB::table('token_akun')->insertGetId(['pengguna_id'=>$user,'jenis'=>$kind,'token_hash'=>hash('sha256',$user.':'.$nonce.':'.$code), 'expires_at'=>now()->addMinutes(config('papikos.otp.minutes')),'attempts'=>0]);
        try {
            if ($kind==='email_baru') $this->messages->email($destination,'Verifikasi email PAPIKOS','Kode verifikasi Anda: '.$code.'. Berlaku 5 menit.');
            else $this->messages->otp($destination,$code);
        } catch (\Throwable $e) {
            DB::table('token_akun')->where('id',$id)->update(['used_at'=>now()]); throw $e;
        }
        return ['ticket'=>$this->ticket(['purpose'=>'code','user'=>$user,'token'=>$id,'nonce'=>$nonce,'kind'=>$kind,'destination'=>$destination]),'phone'=>$destination,'deliveryMode'=>config('papikos.otp.driver')];
    }

    public function resend(Request $r)
    {
        $d=$r->validate(['registrationTicket'=>'required|string']);$t=$this->readTicket($d['registrationTicket'],'registration');
        $user=DB::table('pengguna')->where('id',$t['user'])->where('status','tertunda')->firstOrFail();
        abort_unless(DB::table('verifikasi_identitas')->where('pengguna_id',$user->id)->orderByDesc('id')->value('status')==='sesuai',422,'Verifikasi identitas harus sesuai terlebih dahulu.');
        return response()->json($this->issueCode($user->id,'otp',$user->hp));
    }

    public function verifyCode(Request $r)
    {
        $d=$r->validate(['ticket'=>'required|string','code'=>'required|digits:6']);$t=$this->readTicket($d['ticket'],'code');
        if ($t['kind']!=='otp') abort_unless($r->user()?->id===$t['user'],403);
        $result=DB::transaction(function () use ($t,$d) {
            $token=DB::table('token_akun')->where('id',$t['token'])->where('pengguna_id',$t['user'])->where('jenis',$t['kind'])->lockForUpdate()->first();
            if (!$token || $token->used_at || CarbonImmutable::parse($token->expires_at)->isPast() || $token->attempts>=config('papikos.otp.attempts')) return 'Kode berakhir atau batas percobaan tercapai. Kirim ulang kode.';
            if (!hash_equals($token->token_hash,hash('sha256',$t['user'].':'.$t['nonce'].':'.$d['code']))) {
                DB::table('token_akun')->where('id',$token->id)->increment('attempts');return 'Kode verifikasi tidak cocok.';
            }
            $user=DB::table('pengguna')->where('id',$t['user'])->lockForUpdate()->firstOrFail();
            if ($t['kind']==='otp') {
                if ($user->status!=='tertunda') return 'Akun tidak dapat diaktifkan kembali.';
                DB::table('pengguna')->where('id',$user->id)->update(['status'=>'aktif']);
            } else {
                $field=$t['kind']==='email_baru'?'email':'hp';
                if (DB::table('pengguna')->where($field,$t['destination'])->where('id','<>',$user->id)->exists()) return 'Kontak telah dipakai akun lain.';
                DB::table('pengguna')->where('id',$user->id)->update([$field=>$t['destination']] + ($field==='hp'?['hp_verified_at'=>now()]:[]));
            }
            DB::table('token_akun')->where('id',$token->id)->update(['used_at'=>now()]);
            $this->events->record($user->id,'verifikasi_'.$t['kind'],'pengguna:'.$user->id);return null;
        },3);
        if ($result) throw ValidationException::withMessages(['code'=>$result]);
        return response()->json(['message'=>$t['kind']==='otp'?'Akun aktif. Silakan masuk dengan kata sandi Anda.':'Kontak baru berhasil diverifikasi.']);
    }

    public function login(Request $r)
    {
        $this->checkCaptcha($r);
        $d=$r->validate(['identifier'=>'required|string|max:191','password'=>'required|string|max:100']);
        $identifier=mb_strtolower(trim($d['identifier']));$key='login:'.hash('sha256',$identifier.'|'.$r->ip());
        if (RateLimiter::tooManyAttempts($key,5)) abort(429,'Terlalu banyak percobaan. Coba kembali setelah 15 menit.');
        $user=Pengguna::where('email',$identifier)->orWhere('hp',$identifier)->first();
        $valid=$user && Hash::check($d['password'],$user->password_hash) && $user->status==='aktif';
        if (!$valid) {
            RateLimiter::hit($key,900);$this->events->record($user?->id,'login_gagal','autentikasi');
            throw ValidationException::withMessages(['identifier'=>'Kredensial tidak cocok atau akun belum aktif.']);
        }
        RateLimiter::clear($key);Auth::login($user);$r->session()->regenerate();
        $sid=DB::table('sesi')->insertGetId(['pengguna_id'=>$user->id,'token_hash'=>hash('sha256',$r->session()->getId()),'expires_at'=>now()->addMinutes(config('papikos.session_minutes'))]);
        $r->session()->put('sesi_id',$sid);$this->events->record($user->id,'login','pengguna:'.$user->id);
        return response()->json(['message'=>'Berhasil masuk.','csrfToken'=>csrf_token()]);
    }

    public function logout(Request $r)
    {
        DB::table('sesi')->where('id',$r->session()->get('sesi_id'))->update(['revoked_at'=>now()]);
        Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();
        return response()->json(['message'=>'Sesi telah diakhiri.','csrfToken'=>csrf_token()]);
    }

    public function profile(Request $r)
    {
        $u=$r->user();$d=$r->validate(['name'=>'required|string|min:3|max:100','email'=>['required','email','max:191',Rule::unique('pengguna','email')->ignore($u->id)],'phone'=>['nullable','regex:/^(?:08|62)\d{8,13}$/',Rule::unique('pengguna','hp')->ignore($u->id)]]);
        $challenges=[];
        if ($d['email']!==$u->email) $challenges[]=$this->issueCode($u->id,'email_baru',$d['email']);
        if (!empty($d['phone']) && $d['phone']!==$u->hp) $challenges[]=$this->issueCode($u->id,'hp_baru',$d['phone']);
        DB::transaction(function () use ($u,$d) {DB::table('pengguna')->where('id',$u->id)->update(['nama'=>$d['name']]);
            if ($d['name']!==$u->nama) DB::table('verifikasi_identitas')->where('pengguna_id',$u->id)->update(['status'=>'menunggu','verified_at'=>null]);$this->events->record($u->id,'ubah_profil','pengguna:'.$u->id);});
        return response()->json(['message'=>$challenges?'Nama tersimpan. Verifikasi kontak baru sebelum kontak lama diganti.':'Profil tersimpan.','challenges'=>$challenges]);
    }

    public function password(Request $r)
    {
        $d=$r->validate(['currentPassword'=>'required|string','newPassword'=>'required|string|min:8|max:100']);$u=$r->user();
        if (!Hash::check($d['currentPassword'],$u->password_hash)) throw ValidationException::withMessages(['currentPassword'=>'Sandi lama tidak cocok.']);
        DB::transaction(function () use ($u,$d) {DB::table('pengguna')->where('id',$u->id)->update(['password_hash'=>Hash::make($d['newPassword'])]);DB::table('sesi')->where('pengguna_id',$u->id)->whereNull('revoked_at')->update(['revoked_at'=>now()]);$this->events->record($u->id,'ganti_sandi','pengguna:'.$u->id);});
        Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();
        return response()->json(['message'=>'Sandi berubah. Semua sesi lama diakhiri. Silakan masuk kembali.','csrfToken'=>csrf_token()]);
    }

    public function forgot(Request $r)
    {
        $this->checkCaptcha($r);$d=$r->validate(['email'=>'required|email|max:191']);
        $u=DB::table('pengguna')->where('email',mb_strtolower($d['email']))->first();
        if ($u) {
            $raw=Str::random(64);DB::table('token_akun')->where('pengguna_id',$u->id)->where('jenis','reset_sandi')->whereNull('used_at')->update(['used_at'=>now()]);
            $tokenId=DB::table('token_akun')->insertGetId(['pengguna_id'=>$u->id,'jenis'=>'reset_sandi','token_hash'=>hash('sha256',$raw),'expires_at'=>now()->addMinutes(30),'attempts'=>0]);
            $link=url('/reset-password/'.$raw).'?email='.rawurlencode($u->email);
            try{$this->messages->email($u->email,'Atur ulang sandi PAPIKOS','Buka tautan ini dalam 30 menit: '.$link);}
            catch(\Throwable $e){DB::table('outbox')->insert(['event_key'=>'account-reset:'.$tokenId,'jenis'=>'account_email','payload_json'=>Crypt::encryptString(json_encode(['token_id'=>$tokenId,'email'=>$u->email,'subject'=>'Atur ulang sandi PAPIKOS','body'=>'Buka tautan ini dalam 30 menit: '.$link])),'created_at'=>now(),'attempts'=>0]);}
        }
        return response()->json(['message'=>'Jika email terdaftar, instruksi pemulihan akan dikirimkan.']);
    }

    public function reset(Request $r)
    {
        $d=$r->validate(['token'=>'required|string','email'=>'required|email','password'=>'required|string|min:8|max:100']);
        $ok=DB::transaction(function () use ($d) {
            $u=DB::table('pengguna')->where('email',mb_strtolower($d['email']))->lockForUpdate()->first();
            if (!$u) return false;
            $t=DB::table('token_akun')->where('pengguna_id',$u->id)->where('jenis','reset_sandi')->where('token_hash',hash('sha256',$d['token']))->whereNull('used_at')->where('expires_at','>',now())->lockForUpdate()->first();
            if (!$t) return false;
            DB::table('token_akun')->where('id',$t->id)->update(['used_at'=>now()]);DB::table('pengguna')->where('id',$u->id)->update(['password_hash'=>Hash::make($d['password'])]);DB::table('sesi')->where('pengguna_id',$u->id)->whereNull('revoked_at')->update(['revoked_at'=>now()]);
            $this->events->record($u->id,'reset_sandi','pengguna:'.$u->id);return true;
        },3);
        if (!$ok) throw ValidationException::withMessages(['token'=>'Tautan pemulihan tidak sah, sudah dipakai, atau kedaluwarsa.']);
        return response()->json(['message'=>'Sandi berhasil diatur ulang. Silakan masuk kembali.']);
    }
}
