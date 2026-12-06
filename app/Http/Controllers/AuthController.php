<?php

namespace App\Http\Controllers;

use App\Models\Pengguna;
use App\Services\{BookingProfile, BusinessEvents, GoogleSignIn, MessageDelivery};
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Auth, Cache, Crypt, DB, Hash, RateLimiter};
use Illuminate\Support\Str;
use Illuminate\Validation\{Rule, ValidationException};

class AuthController extends Controller
{
    private const RESET_MINUTES = 30;

    public function __construct(private BusinessEvents $events, private MessageDelivery $messages) {}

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
        $r->merge(['email' => mb_strtolower(trim($r->input('email', '')))]);
        $d=$r->validate(['name'=>'required|string|min:3|max:100','email'=>['required','email','max:191',Rule::unique('pengguna','email')],
            'role'=>['required',Rule::in(['tenant','owner'])],'password'=>'required|string|min:8|max:100']);
        DB::transaction(function () use ($d) {
            $id=DB::table('pengguna')->insertGetId(['nama'=>$d['name'],'email'=>$d['email'],'hp'=>null,
                'password_hash'=>Hash::make($d['password']),'peran'=>$d['role']==='tenant'?'penyewa':'pemilik','status'=>'aktif','created_at'=>now()]);
            $this->events->record($id,'registrasi','pengguna:'.$id);
        });
        return response()->json(['message'=>'Akun berhasil dibuat. Silakan masuk.'],201);
    }

    private function issueCode(int $user, string $kind, string $destination): array
    {
        $code = (string) random_int(100000,999999); $nonce = Str::random(40); $minutes = (int) config('papikos.otp.minutes');
        $id = DB::transaction(function () use ($user,$kind,$nonce,$code,$minutes) {
            DB::table('pengguna')->where('id',$user)->lockForUpdate()->firstOrFail();
            DB::table('token_akun')->where('pengguna_id',$user)->where('jenis',$kind)->whereNull('used_at')->update(['used_at'=>now()]);
            return DB::table('token_akun')->insertGetId(['pengguna_id'=>$user,'jenis'=>$kind,'token_hash'=>hash('sha256',$user.':'.$nonce.':'.$code),'expires_at'=>now()->addMinutes($minutes),'attempts'=>0]);
        },3);
        try {
            if ($kind==='otp' || $kind==='email_baru') $this->messages->emailCode($destination,$code,$minutes);
            else $this->messages->otp($destination,$code);
        } catch (\Throwable $e) {
            DB::table('token_akun')->where('id',$id)->update(['used_at'=>now()]);
            abort(503,'Kode belum bisa dikirim. Coba kembali nanti.');
        }
        return ['ticket'=>$this->ticket(['purpose'=>'code','user'=>$user,'token'=>$id,'nonce'=>$nonce,'kind'=>$kind,'destination'=>$destination]),
            'destination'=>$destination,'deliveryMode'=>$kind==='hp_baru'?config('papikos.otp.driver'):(config('papikos.email_api_key')?'api':config('mail.default'))];
    }

    private function sendLoginOtp(Request $r, Pengguna $user, int $deadline)
    {
        $key='login-otp-send:'.$user->id;
        if (RateLimiter::tooManyAttempts($key,1)) abort(429,'Tunggu '.RateLimiter::availableIn($key).' detik sebelum mengirim ulang kode.');
        RateLimiter::hit($key,60);
        $challenge=$this->issueCode($user->id,'otp',$user->email);
        $r->session()->put('login_otp',['id'=>$user->id,'version'=>hash('sha256',$user->password_hash),'email'=>$user->email,'deadline'=>$deadline,'ticket'=>$challenge['ticket']]);
        return response()->json(['otpRequired'=>true,'deliveryMode'=>$challenge['deliveryMode'],'retryAfter'=>60,'message'=>'Kode masuk telah dikirim.']);
    }

    private function loginOtpUser(Request $r, ?array $pending): Pengguna
    {
        $user=$pending ? Pengguna::find($pending['id']) : null;
        abort_unless(config('papikos.email_login_otp') && !$r->user() && $user?->status==='aktif' && $user->password_hash!==null &&
            now()->timestamp < $pending['deadline'] && $user->email===$pending['email'] &&
            hash_equals($pending['version'],hash('sha256',$user->password_hash)),422,'Mulai kembali dari halaman masuk.');
        return $user;
    }

    public function resend(Request $r)
    {
        $pending=$r->session()->get('login_otp');
        return $this->sendLoginOtp($r,$this->loginOtpUser($r,$pending),$pending['deadline']);
    }

    public function confirmLoginOtp(Request $r)
    {
        $d=$r->validate(['code'=>'required|digits:6']);
        $pending=$r->session()->get('login_otp');
        $user=DB::transaction(function () use ($r,$pending,$d) {
            if ($pending) Pengguna::whereKey($pending['id'])->lockForUpdate()->first();
            $user=$this->loginOtpUser($r,$pending);
            $t=$this->readTicket($pending['ticket'],'code');
            $token=$this->matchingCode($t,(string)$d['code']);
            if (!$token) return null;
            DB::table('token_akun')->where('id',$token->id)->update(['used_at'=>now()]);
            return $user;
        },3);
        if (!$user) throw ValidationException::withMessages(['code'=>'Kode tidak cocok, kedaluwarsa, atau batas percobaan tercapai.']);
        $this->startSession($r,$user);
        return response()->json(['message'=>'Berhasil masuk.','csrfToken'=>csrf_token(),'role'=>$user->peran]);
    }

    private function matchingCode(array $t, string $code): ?object
    {
        $token=DB::table('token_akun')->where('id',$t['token'])->where('pengguna_id',$t['user'])->where('jenis',$t['kind'])->lockForUpdate()->first();
        if (!$token || $token->used_at || CarbonImmutable::parse($token->expires_at)->isPast() || $token->attempts>=config('papikos.otp.attempts')) return null;
        if (!hash_equals($token->token_hash,hash('sha256',$t['user'].':'.$t['nonce'].':'.$code))) {
            DB::table('token_akun')->where('id',$token->id)->increment('attempts');
            return null;
        }
        return $token;
    }

    public function verifyCode(Request $r)
    {
        $d=$r->validate(['ticket'=>'required|string','code'=>'required|digits:6']);$t=$this->readTicket($d['ticket'],'code');
        abort_unless(in_array($t['kind'],['email_baru','hp_baru'],true) && $r->user()?->id===$t['user'],403);
        $result=DB::transaction(function () use ($t,$d) {
            $user=DB::table('pengguna')->where('id',$t['user'])->lockForUpdate()->firstOrFail();
            if ($t['kind']==='email_baru' && $user->password_hash===null) return 'Email akun Google tidak dapat diubah di PAPIKOS.';
            $token=$this->matchingCode($t,(string)$d['code']);
            if (!$token) return 'Kode tidak cocok, kedaluwarsa, atau batas percobaan tercapai.';
            $field=$t['kind']==='email_baru'?'email':'hp';
            if (DB::table('pengguna')->where($field,$t['destination'])->where('id','<>',$user->id)->exists()) return 'Kontak telah dipakai akun lain.';
            DB::table('pengguna')->where('id',$user->id)->update([$field=>$t['destination']] + ($field==='hp'?['hp_verified_at'=>now()]:['google_subject'=>null]));
            DB::table('token_akun')->where('id',$token->id)->update(['used_at'=>now()]);
            $this->events->record($user->id,'verifikasi_'.$t['kind'],'pengguna:'.$user->id);return null;
        },3);
        if ($result) throw ValidationException::withMessages(['code'=>$result]);
        return response()->json(['message'=>'Kontak baru berhasil diverifikasi.']);
    }

    public function login(Request $r)
    {
        $d=$r->validate(['identifier'=>'required|email|max:191','password'=>'required|string|max:100']);
        $r->session()->forget('login_otp');
        $identifier=mb_strtolower(trim($d['identifier']));$key='login:'.hash('sha256',$identifier.'|'.$r->ip());
        if (RateLimiter::tooManyAttempts($key,5)) abort(429,'Terlalu banyak percobaan. Coba kembali setelah 15 menit.');
        $user=Pengguna::where('email',$identifier)->first();
        $valid=$user && $user->status==='aktif' && $user->password_hash!==null && Hash::check($d['password'],$user->password_hash);
        if (!$valid) {
            RateLimiter::hit($key,900);$this->events->record($user?->id,'login_gagal','autentikasi');
            throw ValidationException::withMessages(['identifier'=>'Kredensial tidak cocok atau akun belum aktif.']);
        }
        RateLimiter::clear($key);
        if (config('papikos.email_login_otp')) {
            abort_if($r->user(),409,'Keluar dari akun sebelum masuk kembali.');
            return $this->sendLoginOtp($r,$user,now()->addMinutes(15)->timestamp);
        }
        $this->startSession($r,$user);
        return response()->json(['message'=>'Berhasil masuk.','csrfToken'=>csrf_token(),'role'=>$user->peran]);
    }

    private function startSession(Request $r, Pengguna $user): void
    {
        if ($previous=$r->session()->get('sesi_id')) DB::table('sesi')->where('id',$previous)->update(['revoked_at'=>now()]);
        $r->session()->forget(['login_otp','google_auth',GoogleSignIn::SIGNUP_KEY]);
        Auth::login($user);$r->session()->regenerate();
        $sid=DB::table('sesi')->insertGetId(['pengguna_id'=>$user->id,'token_hash'=>hash('sha256',$r->session()->getId()),'expires_at'=>now()->addMinutes(config('papikos.session_minutes'))]);
        $r->session()->put('sesi_id',$sid);$this->events->record($user->id,'login','pengguna:'.$user->id);
    }

    public function googleStart(Request $r, GoogleSignIn $google)
    {
        abort_unless($google->configured(),503,'Login Google belum dikonfigurasi.');
        $r->session()->forget(GoogleSignIn::SIGNUP_KEY);
        $state=Str::random(40);$verifier=Str::random(64);
        $r->session()->put('google_auth',['state'=>$state,'verifier'=>$verifier,'account'=>$r->user()?->id,'expires'=>now()->addMinutes(10)->timestamp]);
        return response()->json(['url'=>$google->authorizationUrl($state,$verifier)]);
    }

    public function googleCallback(Request $r, GoogleSignIn $google)
    {
        $pending=$r->session()->pull('google_auth');$state=$r->query('state');$code=$r->query('code');
        if (!$pending || !$google->configured() || now()->timestamp >= $pending['expires'] || !is_string($state) ||
            !hash_equals($pending['state'],$state) || !is_string($code) || $code==='' || $pending['account']!==$r->user()?->id) {
            return redirect('/?google=failed');
        }
        $profile=$google->account($code,$pending['verifier']);
        if (!$profile) return redirect('/?google=failed');

        if ($pending['account']!==null) {
            try {
                $user=DB::transaction(function () use ($r,$pending,$profile) {
                    $user=Pengguna::whereKey($pending['account'])->lockForUpdate()->first();
                    if ($user?->status!=='aktif' || mb_strtolower($user->email)!==$profile['email'] ||
                        ($user->google_subject!==null && $user->google_subject!==$profile['sub'])) return null;
                    $session=DB::table('sesi')->where('id',$r->session()->get('sesi_id'))->where('pengguna_id',$user->id)
                        ->where('token_hash',hash('sha256',$r->session()->getId()))->whereNull('revoked_at')->where('expires_at','>',now())->exists();
                    if (!$session) return null;
                    if ($user->google_subject===null) {
                        $user->google_subject=$profile['sub'];$user->save();
                        $this->events->record($user->id,'tautkan_google','pengguna:'.$user->id);
                    }
                    return $user;
                },3);
            } catch (UniqueConstraintViolationException) { $user=null; }
            if (!$user) return redirect('/?google=link_failed');
        } else {
            $user=Pengguna::where('google_subject',$profile['sub'])->first();
            if (!$user) {
                if (Pengguna::where('email',$profile['email'])->exists()) return redirect('/?google=link_required');
                $r->session()->put(GoogleSignIn::SIGNUP_KEY,$profile+['expires'=>now()->addMinutes(10)->timestamp]);
                return redirect('/?google=signup');
            }
            if ($user->status!=='aktif' || mb_strtolower($user->email)!==$profile['email']) return redirect('/?google=failed');
            $this->startSession($r,$user);
        }
        $path=match($user->peran){'pemilik'=>'/pemilik','admin'=>'/admin',default=>'/penyewa'};
        return redirect($path.($pending['account']!==null?'?google=linked':'?google=login'));
    }

    public function googleComplete(Request $r, GoogleSignIn $google)
    {
        $d=$r->validate(['role'=>['required',Rule::in(['tenant','owner'])]]);
        $pending=$google->configured()?GoogleSignIn::pendingSignup($r):null;
        abort_unless($pending,422,'Pilihan akun Google kedaluwarsa. Mulai kembali dengan Google.');
        $r->session()->forget(GoogleSignIn::SIGNUP_KEY);
        try {
            $user=DB::transaction(function () use ($pending,$d) {
                $id=DB::table('pengguna')->insertGetId(['nama'=>$pending['name'],'email'=>$pending['email'],
                    'password_hash'=>null,'google_subject'=>$pending['sub'],'peran'=>$d['role']==='tenant'?'penyewa':'pemilik',
                    'status'=>'aktif','created_at'=>now()]);
                $this->events->record($id,'registrasi_google','pengguna:'.$id);
                return Pengguna::findOrFail($id);
            },3);
        } catch (UniqueConstraintViolationException) {
            abort(422,'Akun sudah terdaftar. Kembali ke halaman masuk.');
        }
        $this->startSession($r,$user);
        return response()->json(['message'=>'Akun dibuat.','role'=>$user->peran,'csrfToken'=>csrf_token()]);
    }

    public function logout(Request $r)
    {
        DB::table('sesi')->where('id',$r->session()->get('sesi_id'))->update(['revoked_at'=>now()]);
        Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();
        return response()->json(['message'=>'Sesi telah diakhiri.','csrfToken'=>csrf_token()]);
    }

    public function profile(Request $r)
    {
        $u=$r->user();
        $d=$r->validate([
            'name'=>'required|string|min:3|max:100',
            'email'=>[Rule::requiredIf($u->password_hash!==null),'email','max:191',Rule::unique('pengguna','email')->ignore($u->id)],
            'phone'=>['nullable','regex:'.BookingProfile::PHONE_PATTERN,Rule::unique('pengguna','hp')->ignore($u->id)],
        ]);
        $challenges=[];
        $email=mb_strtolower($d['email']??$u->email);
        if ($u->password_hash===null && $email!==$u->email) throw ValidationException::withMessages(['email'=>'Email akun Google tidak dapat diubah di PAPIKOS.']);
        if ($email!==$u->email) $challenges[]=$this->issueCode($u->id,'email_baru',$email);
        if (!empty($d['phone']) && ($d['phone']!==$u->hp || !$u->hp_verified_at)) {
            $phone=$d['phone'];
            $normalized=str_starts_with($phone,'0') ? '62'.substr($phone,1) : $phone;
            abort_unless(Cache::add('profile-phone-otp:'.hash('sha256',$normalized),true,60),429,'Tunggu satu menit sebelum meminta kode baru.');
            $challenges[]=$this->issueCode($u->id,'hp_baru',$phone);
        }
        DB::transaction(function () use ($u,$d) {DB::table('pengguna')->where('id',$u->id)->update(['nama'=>$d['name']]);$this->events->record($u->id,'ubah_profil','pengguna:'.$u->id);});
        return response()->json(['message'=>$challenges?'Nama tersimpan. Verifikasi kontak baru sebelum kontak lama diganti.':'Profil tersimpan.','challenges'=>$challenges]);
    }

    public function password(Request $r)
    {
        $d=$r->validate(['currentPassword'=>'required|string','newPassword'=>'required|string|min:8|max:100']);$u=$r->user();
        if ($u->password_hash===null || !Hash::check($d['currentPassword'],$u->password_hash)) throw ValidationException::withMessages(['currentPassword'=>'Akun tidak memiliki sandi atau sandi lama tidak cocok.']);
        DB::transaction(function () use ($u,$d) {DB::table('pengguna')->where('id',$u->id)->update(['password_hash'=>Hash::make($d['newPassword'])]);DB::table('sesi')->where('pengguna_id',$u->id)->whereNull('revoked_at')->update(['revoked_at'=>now()]);$this->events->record($u->id,'ganti_sandi','pengguna:'.$u->id);});
        Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();
        return response()->json(['message'=>'Sandi berubah. Semua sesi lama diakhiri. Silakan masuk kembali.','csrfToken'=>csrf_token()]);
    }

    public function forgot(Request $r)
    {
        $d=$r->validate(['email'=>'required|email|max:191']);
        $u=DB::table('pengguna')->where('email',mb_strtolower($d['email']))->first();
        if ($u?->password_hash!==null) {
            $raw=Str::random(64);DB::table('token_akun')->where('pengguna_id',$u->id)->where('jenis','reset_sandi')->whereNull('used_at')->update(['used_at'=>now()]);
            $tokenId=DB::table('token_akun')->insertGetId(['pengguna_id'=>$u->id,'jenis'=>'reset_sandi','token_hash'=>hash('sha256',$raw),'expires_at'=>now()->addMinutes(self::RESET_MINUTES),'attempts'=>0]);
            $link=url('/reset-password/'.$raw).'?email='.rawurlencode($u->email);
            try {
                $this->messages->resetEmail($u->email,$link,self::RESET_MINUTES);
            } catch (\Throwable $e) {
                DB::table('outbox')->insert(['event_key'=>'account-reset:'.$tokenId,'jenis'=>'account_email',
                    'payload_json'=>Crypt::encryptString(json_encode(['token_id'=>$tokenId,'email'=>$u->email,'reset_url'=>$link,'minutes'=>self::RESET_MINUTES])),
                    'created_at'=>now(),'attempts'=>0]);
            }
        }
        return response()->json(['message'=>'Jika email terdaftar, instruksi pemulihan akan dikirimkan.']);
    }

    public function reset(Request $r)
    {
        $d=$r->validate(['token'=>'required|string','email'=>'required|email','password'=>'required|string|min:8|max:100']);
        $ok=DB::transaction(function () use ($d) {
            $u=DB::table('pengguna')->where('email',mb_strtolower($d['email']))->lockForUpdate()->first();
            if (!$u || $u->password_hash===null) return false;
            $t=DB::table('token_akun')->where('pengguna_id',$u->id)->where('jenis','reset_sandi')->where('token_hash',hash('sha256',$d['token']))->whereNull('used_at')->where('expires_at','>',now())->lockForUpdate()->first();
            if (!$t) return false;
            DB::table('token_akun')->where('id',$t->id)->update(['used_at'=>now()]);DB::table('pengguna')->where('id',$u->id)->update(['password_hash'=>Hash::make($d['password'])]);DB::table('sesi')->where('pengguna_id',$u->id)->whereNull('revoked_at')->update(['revoked_at'=>now()]);
            $this->events->record($u->id,'reset_sandi','pengguna:'.$u->id);return true;
        },3);
        if (!$ok) throw ValidationException::withMessages(['token'=>'Tautan pemulihan tidak sah, sudah dipakai, atau kedaluwarsa.']);
        return response()->json(['message'=>'Sandi berhasil diatur ulang. Silakan masuk kembali.']);
    }
}
