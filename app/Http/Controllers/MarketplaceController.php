<?php

namespace App\Http\Controllers;

use App\Http\Middleware\ActiveAccount;
use App\Services\{BookingService, BusinessEvents, GoogleSignIn, LeaseService, ListingModeration, ListingPhoto, PaymentService, StatePresenter};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Auth, DB, Storage};
use Illuminate\Validation\Rule;

class MarketplaceController extends Controller
{
    public function __construct(private BusinessEvents $events, private BookingService $bookings) {}
    private function ok(string $message='Perubahan tersimpan.') { return response()->json(['message'=>$message]); }

    public function state(Request $r,StatePresenter $presenter)
    {
        $u=$r->user();
        if ($u && !ActiveAccount::valid($r)) {Auth::logout();$u=null;}
        return response()->json($presenter->bootstrap($u)+['csrfToken'=>csrf_token(),'googleSignup'=>GoogleSignIn::pendingSignup($r)!==null])->header('Cache-Control','private, no-store');
    }

    public function saveFavorite(Request $r, int $id)
    {
        abort_unless(DB::table('kos')->where('id',$id)->where('verifikasi','terverifikasi')->where('terlihat',true)->whereNull('archived_at')->exists(),404);
        DB::table('kos_tersimpan')->insertOrIgnore(['pengguna_id'=>$r->user()->id,'kos_id'=>$id,'created_at'=>now()]);
        return $this->ok('Kos tersimpan di akun Anda.');
    }
    public function removeFavorite(Request $r, int $id)
    {
        DB::table('kos_tersimpan')->where('pengguna_id',$r->user()->id)->where('kos_id',$id)->delete();
        return $this->ok('Kos dihapus dari daftar tersimpan.');
    }

    public function createBooking(Request $r)
    {
        $d=$r->validate(['roomTypeId'=>'required|integer','startDate'=>'required|date_format:Y-m-d|after_or_equal:'.now('Asia/Jakarta')->toDateString(),'notes'=>'nullable|string|max:1000','requestKey'=>'required|uuid']);
        $b=$this->bookings->create($r->user(),$d);return response()->json(['message'=>'Pemesanan diajukan. Menunggu keputusan pemilik.','id'=>(string)$b->id],201);
    }
    public function respondBooking(Request $r,int $id)
    {
        $d=$r->validate(['action'=>['required',Rule::in(['accept','reject'])],'reason'=>'nullable|string|max:1000','version'=>'required|integer|min:1']);
        $this->bookings->respond($r->user(),$id,$d['action'],$d['reason']??'', $d['version']);return $this->ok($d['action']==='accept'?'Pemesanan diterima. Tagihan awal dibuat dan kapasitas ditahan.':'Penolakan tersimpan.');
    }
    public function cancelBooking(Request $r,int $id,PaymentService $payments)
    {
        $d=$r->validate(['quoteToken'=>'nullable|string|size:64']);
        $attempt=$this->bookings->cancel($r->user(),$id,$d['quoteToken']??null);
        if (!$attempt) return $this->ok('Pemesanan dibatalkan.');
        $payments->reconcile($attempt,true);
        $status=DB::table('pemesanan')->where('id',$id)->value('status');
        return $this->ok(match($status){
            'dibatalkan'=>'Pemesanan dibatalkan.',
            'terbayar'=>'Pembayaran telah diterima. Pemesanan tidak dibatalkan.',
            default=>'Pembatalan sedang diperiksa terhadap status pembayaran. Kapasitas tetap ditahan selama status belum pasti.',
        });
    }
    public function cancelPreview(Request $r,int $id)
    {
        return response()->json($this->bookings->cancellationPreview($r->user(),$id));
    }
    public function checkout(Request $r,int $id,PaymentService $payments)
    {
        $d=$r->validate(['requestKey'=>'required|uuid']);return response()->json($payments->checkout($r->user(),$id,$d['requestKey']));
    }
    public function paymentStatus(Request $r,int $id,PaymentService $payments)
    {
        $bill=DB::table('tagihan')->find($id);abort_unless($bill,404);$b=DB::table('pemesanan')->find($bill->pemesanan_id);
        abort_unless($r->user()->peran==='admin'||(int)$b->penyewa_id===$r->user()->id,403);
        foreach(DB::table('percobaan_pembayaran')->where('tagihan_id',$id)->whereIn('status',['dibuat','pending','tidak_pasti'])->pluck('id') as $a) $payments->reconcile($a);
        $bill=DB::table('tagihan')->find($id);return response()->json(['status'=>$bill->status,'paidAt'=>$bill->paid_at]);
    }
    public function webhook(Request $r,PaymentService $payments)
    {
        $payments->webhook($r->all());return $this->ok('Event pembayaran tersimpan.');
    }

    public function saveKos(Request $r,?int $id=null)
    {
        $this->bookings->role($r->user(),'pemilik');
        $d=$r->validate(['name'=>'required|string|min:3|max:150','address'=>'required|string|max:500','district'=>['required',Rule::in(['Bukit Bestari','Tanjungpinang Timur','Tanjungpinang Barat','Tanjungpinang Kota'])],
            'subdistrict'=>'nullable|string|max:100','type'=>['required',Rule::in(['Putra','Putri','Campur'])],'description'=>'required|string|max:5000','contactPhone'=>'required|string|max:20',
            'rules'=>'required|array|min:1|max:20','rules.*'=>'required|string|max:300','lat'=>'required|numeric|between:-90,90','lng'=>'required|numeric|between:-180,180',
            'roomTypes'=>'required|array|min:1|max:30','roomTypes.*.id'=>'nullable|integer','roomTypes.*.name'=>'required|string|max:100','roomTypes.*.totalRooms'=>'required|integer|min:0|max:1000',
            'roomTypes.*.pricePerMonth'=>'required|integer|min:1|max:100000000','roomTypes.*.depositAmount'=>'required|integer|min:0|max:100000000','roomTypes.*.facilities'=>'present|array|max:40','roomTypes.*.facilities.*'=>'string|max:100',
            'images'=>'required|list|min:1|max:10','images.*'=>'required|string|max:500|distinct:strict','generalFacilities'=>'nullable|array|max:40','generalFacilities.*'=>'string|max:100','version'=>$id?'required|integer|min:1':'nullable|integer']);
        if (count(array_unique(array_column($d['roomTypes'],'name')))!==count($d['roomTypes'])) BookingService::reject('Nama tipe kamar harus unik dalam satu kos.');
        $saved=DB::transaction(function () use ($r,$id,$d) {
            if ($id) {
                $lockedRooms=DB::table('tipe_kamar')->where('kos_id',$id)->orderBy('id')->lockForUpdate()->get();
                $old=DB::table('kos')->where('id',$id)->lockForUpdate()->firstOrFail();abort_unless((int)$old->pemilik_id===$r->user()->id,403);
                if ($old->archived_at || (int)$old->versi!==$d['version']) BookingService::reject('Kos diarsipkan atau datanya berubah. Muat ulang data.');
                if ($old->takedown_at) BookingService::reject('Kos diturunkan admin dan tidak dapat diubah sampai pembatasan dicabut.');
            } else { $old=null; $lockedRooms=collect(); }
            $existing=$old?DB::table('foto_kos')->where('kos_id',$id)->pluck('url')->map(fn($url)=>trim($url))->all():[];
            $newPhotos=array_diff($d['images'],$existing);
            // New photos must be reviewed before they can be published.
            $materialChanged=!$old || (bool)$newPhotos;
            if ($old && !$materialChanged) {
                $materialChanged=$d['name']!==$old->nama||$d['address']!==$old->alamat||$d['district']!==$old->kecamatan||strtolower($d['type'])!==$old->tipe||(float)$d['lat']!==(float)$old->lat||(float)$d['lng']!==(float)$old->lng;
                if (!$materialChanged) {
                    $roomMap=$lockedRooms->whereNull('archived_at')->keyBy('id');
                    $subIds=array_values(array_filter(array_column($d['roomTypes'],'id')));
                    if ($roomMap->keys()->sort()->values()->all()!==collect($subIds)->sort()->values()->all()) $materialChanged=true;
                    if (!$materialChanged) foreach ($d['roomTypes'] as $rt) { $rid=$rt['id']??null; if (!$rid){$materialChanged=true;break;}$ex=$roomMap->get($rid);if($ex&&((int)$rt['pricePerMonth']!==(int)$ex->harga_bulanan||(int)$rt['depositAmount']!==(int)$ex->deposit)){$materialChanged=true;break;} }
                }
            }
            $disk=Storage::disk('local');
            foreach ($newPhotos as $url) {
                $key=ListingPhoto::ownedKey($url,$r->user()->id);
                if (!$key||!$disk->exists($key)) BookingService::reject('Pilih dan unggah berkas foto dari perangkat Anda.');
            }
            $fields=['nama'=>$d['name'],'alamat'=>$d['address'],'kecamatan'=>$d['district'],'kelurahan'=>$d['subdistrict']??'','tipe'=>strtolower($d['type']),
                'deskripsi'=>$d['description'],'peraturan'=>json_encode($d['rules'],JSON_UNESCAPED_UNICODE),'kontak'=>$d['contactPhone'],'lat'=>$d['lat'],'lng'=>$d['lng'],
                'fasilitas_umum_json'=>json_encode($d['generalFacilities']??[],JSON_UNESCAPED_UNICODE),'verifikasi'=>$materialChanged?'menunggu':$old->verifikasi,'terlihat'=>$materialChanged?false:(bool)$old->terlihat,'alasan_verifikasi'=>$materialChanged?null:$old->alasan_verifikasi,'versi'=>$old?$old->versi+1:1];
            if ($id) DB::table('kos')->where('id',$id)->update($fields);else $id=DB::table('kos')->insertGetId($fields+['pemilik_id'=>$r->user()->id]);
            $keep=[];
            foreach ($d['roomTypes'] as $room) {
                $rid=$room['id']??null;
                if ($rid) {
                    $rt=DB::table('tipe_kamar')->where('id',$rid)->where('kos_id',$id)->whereNull('archived_at')->first();abort_unless($rt,422,'Tipe kamar bukan milik kos ini.');
                    $a=$this->bookings->availability($rid);
                    if ($room['totalRooms']<$a->dialokasikan+$a->ditahan) BookingService::reject('Kapasitas tidak boleh kurang dari alokasi dan reservasi berjalan.');
                }
                $values=['nama'=>$room['name'],'kapasitas'=>$room['totalRooms'],'harga_bulanan'=>$room['pricePerMonth'],'deposit'=>$room['depositAmount'],'fasilitas_json'=>json_encode($room['facilities'],JSON_UNESCAPED_UNICODE)];
                if ($rid) DB::table('tipe_kamar')->where('id',$rid)->update($values);else $rid=DB::table('tipe_kamar')->insertGetId($values+['kos_id'=>$id]);
                $keep[]=$rid;
            }
            foreach (DB::table('tipe_kamar')->where('kos_id',$id)->whereNull('archived_at')->whereNotIn('id',$keep)->get() as $removed) {
                $a=$this->bookings->availability($removed->id);
                if ($a->dialokasikan+$a->ditahan>0 || DB::table('pemesanan')->where('tipe_kamar_id',$removed->id)->whereIn('status',['menunggu_konfirmasi','dikonfirmasi','pembatalan_diproses'])->exists()) BookingService::reject('Tipe kamar dengan proses berjalan tidak dapat dihapus.');
                DB::table('tipe_kamar')->where('id',$removed->id)->update(['archived_at'=>now()]);
            }
            DB::table('foto_kos')->where('kos_id',$id)->delete();
            foreach ($d['images'] as $i=>$url) DB::table('foto_kos')->insert(['kos_id'=>$id,'url'=>$url,'urutan'=>$i]);
            $this->events->record($r->user()->id,'simpan_kos','kos:'.$id);
            if ($materialChanged) $this->events->notify($this->events->admins(),'kos:'.$id.':version:'.$fields['versi'],'Peninjauan kos','Kos '.$d['name'].' menunggu verifikasi.','admin-verification');
            return $id;
        },3);
        return response()->json(['message'=>'Data tersimpan dan diajukan untuk verifikasi.','id'=>(string)$saved]);
    }

    public function kosStatus(Request $r,int $id)
    {
        $this->bookings->role($r->user(),'pemilik');$d=$r->validate(['action'=>['required',Rule::in(['visibility','archive'])]]);
        DB::transaction(function () use ($r,$id,$d) {
            DB::table('tipe_kamar')->where('kos_id',$id)->orderBy('id')->lockForUpdate()->get();
            $k=DB::table('kos')->where('id',$id)->lockForUpdate()->firstOrFail();abort_unless((int)$k->pemilik_id===$r->user()->id,403);
            if ($k->archived_at) BookingService::reject('Kos telah diarsipkan.');
            if ($k->takedown_at) BookingService::reject('Hanya admin yang dapat mencabut penurunan iklan.');
            if ($d['action']==='visibility') {
                if ($k->verifikasi!=='terverifikasi') BookingService::reject('Hanya kos yang sudah disetujui dapat ditayangkan.');
                DB::table('kos')->where('id',$id)->update(['terlihat'=>!$k->terlihat,'versi'=>$k->versi+1]);
            } else {
                $rooms=DB::table('tipe_kamar')->where('kos_id',$id)->pluck('id');
                if (DB::table('ketersediaan')->whereIn('tipe_kamar_id',$rooms)->where(fn($q)=>$q->where('dialokasikan','>',0)->orWhere('ditahan','>',0))->exists()
                    || DB::table('pemesanan')->whereIn('tipe_kamar_id',$rooms)->whereIn('status',['menunggu_konfirmasi','dikonfirmasi','pembatalan_diproses'])->exists()
                    || DB::table('tagihan')->join('pemesanan','pemesanan.id','=','tagihan.pemesanan_id')->whereIn('pemesanan.tipe_kamar_id',$rooms)->whereIn('tagihan.status',['belum_lunas','dipersengketakan'])->exists()
                    || DB::table('pengembalian_deposit')->join('deposit','deposit.id','=','pengembalian_deposit.deposit_id')->join('sewa','sewa.id','=','deposit.sewa_id')->join('pemesanan','pemesanan.id','=','sewa.pemesanan_id')->whereIn('pemesanan.tipe_kamar_id',$rooms)->whereIn('pengembalian_deposit.status',['menunggu_transfer','diproses','gagal'])->exists()) BookingService::reject('Kos masih memiliki pemesanan, hunian atau kewajiban berjalan.');
                DB::table('kos')->where('id',$id)->update(['archived_at'=>now(),'terlihat'=>false,'versi'=>$k->versi+1]);
            }
            $this->events->record($r->user()->id,$d['action'],'kos:'.$id);
        },3);
        return $this->ok($d['action']==='archive'?'Kos diarsipkan. Riwayat tetap tersimpan.':'Visibilitas diperbarui.');
    }

    public function verifyKos(Request $r,int $id)
    {
        $this->bookings->role($r->user(),'admin');$d=$r->validate(['status'=>['required',Rule::in(['verified','rejected'])],'note'=>'nullable|string|max:1000','version'=>'required|integer|min:1']);
        DB::transaction(function () use ($r,$id,$d) {
            DB::table('tipe_kamar')->where('kos_id',$id)->orderBy('id')->lockForUpdate()->get();$k=DB::table('kos')->where('id',$id)->lockForUpdate()->firstOrFail();
            if ($k->verifikasi!=='menunggu'||$k->archived_at||$d['version']!==(int)$k->versi) BookingService::reject('Versi kos berubah atau tidak lagi menunggu verifikasi.');
            if ($d['status']==='rejected'&&!trim($d['note']??'')) BookingService::reject('Alasan penolakan wajib diisi.');
            DB::table('kos')->where('id',$id)->update(['verifikasi'=>$d['status']==='verified'?'terverifikasi':'ditolak','terlihat'=>$d['status']==='verified','alasan_verifikasi'=>$d['note']??null,'versi'=>$k->versi+1]);
            $this->events->record($r->user()->id,'verifikasi_kos','kos:'.$id,$d['note']??'Disetujui');
            $this->events->notify([$k->pemilik_id],'kos:'.$id.':decision:'.$k->versi,'Hasil verifikasi kos',$d['status']==='verified'?'Kos disetujui dan dapat dicari publik.':'Kos ditolak: '.$d['note'],'owner-my-kos');
        },3);return $this->ok('Keputusan verifikasi tersimpan.');
    }

    public function moderateKos(Request $request, int $id, ListingModeration $moderation)
    {
        $actor = $request->user();
        $this->bookings->role($actor, 'admin');
        $data = $request->validate([
            'action' => ['required', Rule::in(['takedown', 'restore'])],
            'reason' => 'required|string|min:5|max:1000',
            'version' => 'required|integer|min:1',
        ]);
        $takingDown = $data['action'] === 'takedown';
        DB::transaction(function () use ($actor, $id, $data, $takingDown, $moderation) {
            $kos = DB::table('kos')->where('id', $id)->lockForUpdate()->firstOrFail();
            if ($kos->archived_at || $kos->verifikasi !== 'terverifikasi' || (int) $kos->versi !== (int) $data['version']
                || (bool) $kos->takedown_at === $takingDown) {
                BookingService::reject('Status kos berubah atau tindakan tidak tersedia. Muat ulang data kos.');
            }
            if (!$takingDown && $moderation->hasPendingAppeal($kos)) {
                BookingService::reject('Putuskan banding yang menunggu dari menu Banding Kos.');
            }
            $version = $moderation->applyLocked($kos, $actor->id, $takingDown, $data['reason']);
            $key = "kos:$id:moderation:$version";
            $title = $takingDown ? 'Iklan kos diturunkan admin' : 'Pembatasan iklan kos dicabut';
            $message = $kos->nama.': '.$data['reason'];
            $ownerMessage = $takingDown ? ' Anda tidak dapat menayangkan iklan ini sampai admin mencabut pembatasan.'
                : ' Iklan tetap tersembunyi sampai Anda menayangkannya kembali.';
            $this->events->notify([$kos->pemilik_id], $key, $title, $message.$ownerMessage, 'owner-my-kos', inAppNow: true);
            if ($takingDown) {
                $tenants = DB::table('pemesanan')->join('tipe_kamar', 'tipe_kamar.id', '=', 'pemesanan.tipe_kamar_id')
                    ->leftJoin('sewa', 'sewa.pemesanan_id', '=', 'pemesanan.id')->where('tipe_kamar.kos_id', $id)
                    ->where(fn ($query) => $query->whereIn('pemesanan.status', ['menunggu_konfirmasi', 'dikonfirmasi', 'pembatalan_diproses'])
                        ->orWhereIn('sewa.status', ['terjadwal', 'aktif']))
                    ->distinct()->pluck('pemesanan.penyewa_id')->all();
                $this->events->notify($tenants, $key, $title, $message.' Pemesanan, sewa, dan tagihan yang sudah ada tidak dibatalkan.', 'tenant-bookings', inAppNow: true);
            }
        }, 3);
        return $this->ok($takingDown ? 'Iklan diturunkan dan pemberitahuan dikirim.' : 'Pembatasan dicabut. Iklan tetap tersembunyi sampai ditayangkan pemilik.');
    }

    public function userStatus(Request $r,int $id)
    {
        $this->bookings->role($r->user(),'admin');$d=$r->validate(['reason'=>'required|string|min:3|max:1000']);
        DB::transaction(function () use ($r,$id,$d) {
            $admins=DB::table('pengguna')->where('peran','admin')->where('status','aktif')->lockForUpdate()->get();
            $u=DB::table('pengguna')->where('id',$id)->lockForUpdate()->firstOrFail();
            if ($u->status==='tertunda') BookingService::reject('Akun tertunda harus menyelesaikan verifikasi identitas dan OTP.');
            if ($u->peran==='admin'&&$u->status==='aktif'&&$admins->count()<=1) BookingService::reject('Admin aktif terakhir tidak dapat dinonaktifkan.');
            $status=$u->status==='aktif'?'nonaktif':'aktif';DB::table('pengguna')->where('id',$id)->update(['status'=>$status]);
            if ($status==='nonaktif') DB::table('sesi')->where('pengguna_id',$id)->whereNull('revoked_at')->update(['revoked_at'=>now()]);
            $this->events->record($r->user()->id,'status_pengguna','pengguna:'.$id,$d['reason']);
        },3);return $this->ok('Status akun diperbarui. Transaksi dan kewajiban tetap tersimpan.');
    }

    public function exitRequest(Request $r,int $id,LeaseService $leases) { $d=$r->validate(['date'=>'required|date_format:Y-m-d|after_or_equal:'.now('Asia/Jakarta')->toDateString(),'reason'=>'required|string|min:3|max:1000','requestException'=>'boolean']);$leases->request($r->user(),$id,$d);return $this->ok('Pengajuan keluar tersimpan. Menunggu keputusan pemilik.'); }
    public function exitWithdraw(Request $r,int $id,LeaseService $leases) { $d=$r->validate(['exitId'=>'required|integer|min:1']);$leases->withdraw($r->user(),$id,$d['exitId']);return $this->ok('Pengajuan keluar ditarik. Sewa tetap aktif.'); }
    public function exitDecision(Request $r,int $id,LeaseService $leases) { $d=$r->validate(['action'=>['required',Rule::in(['accept','reject'])],'reason'=>'required|string|min:3|max:1000','effectiveDate'=>'nullable|date_format:Y-m-d|after_or_equal:'.now('Asia/Jakarta')->toDateString(),'exception'=>'boolean']);$leases->respond($r->user(),$id,$d);return $this->ok('Keputusan tersimpan. Kamar tetap dialokasikan sampai keluar fisik.'); }
    public function exitPhysical(Request $r,int $id,LeaseService $leases) { $d=$r->validate(['actualDate'=>'required|date_format:Y-m-d','physicalExitConfirmed'=>'required|accepted']);$leases->confirm($r->user(),$id,$d);return $this->ok('Keluar fisik dikonfirmasi. Kamar dilepas.'); }
    public function deposit(Request $r,int $id,LeaseService $leases) { $d=$r->validate(['refund'=>'required|integer|min:0','deduction'=>'required|integer|min:0','reason'=>'nullable|string|max:1000']);$d['reason']=$d['reason']??'';$leases->deposit($r->user(),$id,$d);return $this->ok('Keputusan deposit dicatat. Dana positif tetap menunggu transfer.'); }
    public function transfer(Request $r,int $id,LeaseService $leases) { $d=$r->validate(['result'=>['required',Rule::in(['berhasil','gagal'])],'reference'=>'nullable|string|max:100','reason'=>'nullable|string|max:1000','proof'=>'nullable|file|mimes:jpg,jpeg,png,pdf|max:5120']);$path=$r->file('proof')?->store('deposit','local');try{$leases->transfer($r->user(),$id,$d,$path);}catch(\Throwable $e){if($path)Storage::disk('local')->delete($path);throw $e;}return $this->ok('Hasil transfer dicatat berdasarkan bukti.'); }
    public function warning(Request $r,int $id,LeaseService $leases) { $leases->warning($r->user(),$id);return $this->ok('Peringatan tunggakan disiapkan.'); }
    public function terminate(Request $r,int $id,LeaseService $leases) { $d=$r->validate(['date'=>'required|date_format:Y-m-d|after_or_equal:'.now('Asia/Jakarta')->toDateString(),'reason'=>'required|string|min:3|max:1000']);$leases->warning($r->user(),$id,$d);return $this->ok('Jadwal akhir sewa tersimpan. Kamar tidak dilepas sebelum keluar fisik.'); }

    public function review(Request $r)
    {
        $this->bookings->role($r->user(),'penyewa');$d=$r->validate(['bookingId'=>'required|integer','rating'=>'required|integer|between:1,5','comment'=>'required|string|min:3|max:2000']);
        DB::transaction(function () use ($r,$d) {
            $b=DB::table('pemesanan')->find($d['bookingId']);abort_unless($b,404);abort_unless((int)$b->penyewa_id===$r->user()->id,403);
            $s=DB::table('sewa')->where('pemesanan_id',$b->id)->lockForUpdate()->first();
            if (!$s||$s->status!=='selesai'||DB::table('ulasan')->where('sewa_id',$s->id)->exists()) BookingService::reject('Ulasan hanya sekali untuk sewa yang telah selesai.');
            $id=DB::table('ulasan')->insertGetId(['sewa_id'=>$s->id,'rating'=>$d['rating'],'teks'=>$d['comment'],'status'=>'terlihat','versi'=>1]);$this->events->record($r->user()->id,'beri_ulasan','ulasan:'.$id);
        },3);return $this->ok('Ulasan tersimpan dan rating publik diperbarui.');
    }
    public function moderate(Request $r,int $id)
    {
        $this->bookings->role($r->user(),'admin');$d=$r->validate(['visible'=>'required|boolean','reason'=>'required|string|min:3|max:1000','version'=>'required|integer']);
        DB::transaction(function () use ($r,$id,$d) {$u=DB::table('ulasan')->where('id',$id)->lockForUpdate()->firstOrFail();if((int)$u->versi!==$d['version'])BookingService::reject('Ulasan sudah berubah. Muat ulang data.');DB::table('ulasan')->where('id',$id)->update(['status'=>$d['visible']?'terlihat':'disembunyikan','alasan_moderasi'=>$d['reason'],'versi'=>$u->versi+1]);$this->events->record($r->user()->id,'moderasi_ulasan','ulasan:'.$id,$d['reason']);},3);return $this->ok('Moderasi tersimpan. Agregasi rating mengikuti ulasan yang terlihat.');
    }

    public function complaintParty(Request $r,int $bookingId): object
    {
        $b=DB::table('pemesanan')->join('tipe_kamar','tipe_kamar.id','=','pemesanan.tipe_kamar_id')->join('kos','kos.id','=','tipe_kamar.kos_id')->select('pemesanan.*','kos.pemilik_id')->where('pemesanan.id',$bookingId)->first();abort_unless($b,404);
        abort_unless($r->user()->peran==='admin'||in_array($r->user()->id,[(int)$b->penyewa_id,(int)$b->pemilik_id]),403);return $b;
    }
    public function complaint(Request $r)
    {
        abort_unless(in_array($r->user()->peran,['penyewa','pemilik']),403);$d=$r->validate(['bookingId'=>'required|integer','description'=>'required|string|min:10|max:5000','files'=>'nullable|array|max:5','files.*'=>'file|mimes:jpg,jpeg,png,pdf|max:5120']);$this->complaintParty($r,$d['bookingId']);$paths=[];
        try {
            foreach($r->file('files',[]) as $f)$paths[]=['path'=>$f->store('pengaduan','local'),'mime'=>$f->getMimeType(),'size'=>$f->getSize()];
            DB::transaction(function () use ($r,$d,$paths) {$id=DB::table('pengaduan')->insertGetId(['pemesanan_id'=>$d['bookingId'],'pengaju_id'=>$r->user()->id,'keterangan'=>$d['description'],'status'=>'diproses','versi'=>1]);foreach($paths as $p)DB::table('bukti_pengaduan')->insert(['pengaduan_id'=>$id,'storage_key_privat'=>$p['path'],'jenis'=>$p['mime'],'ukuran_byte'=>$p['size']]);$this->events->record($r->user()->id,'ajukan_pengaduan','pengaduan:'.$id);$this->events->notify($this->events->admins(),'complaint:'.$id.':created','Pengaduan baru','Pengaduan transaksi menunggu peninjauan.','admin-disputes');});
        }catch(\Throwable $e){foreach($paths as $p)Storage::disk('local')->delete($p['path']);throw $e;}return $this->ok('Pengaduan diterima. Bukti hanya dapat diakses pihak transaksi dan admin.');
    }
    public function complaintReply(Request $r,int $id)
    {
        $d=$r->validate(['note'=>'required|string|min:3|max:3000']);$c=DB::table('pengaduan')->find($id);abort_unless($c,404);$b=$this->complaintParty($r,$c->pemesanan_id);
        DB::transaction(function () use ($r,$id,$d,$b) {$c=DB::table('pengaduan')->where('id',$id)->lockForUpdate()->firstOrFail();if($c->status!=='diproses')BookingService::reject('Pengaduan telah ditutup.');DB::table('tindak_lanjut_pengaduan')->insert(['pengaduan_id'=>$id,'pelaku_id'=>$r->user()->id,'catatan'=>$d['note'],'created_at'=>now()]);DB::table('pengaduan')->where('id',$id)->increment('versi');$this->events->notify(array_merge($this->events->admins(),[$b->penyewa_id,$b->pemilik_id]),'complaint:'.$id.':reply:'.($c->versi+1),'Klarifikasi pengaduan','Ada tanggapan baru pada pengaduan transaksi.','tenant-disputes');});return $this->ok('Klarifikasi tersimpan.');
    }
    public function resolve(Request $r,int $id)
    {
        $this->bookings->role($r->user(),'admin');$d=$r->validate(['status'=>['required',Rule::in(['resolved','rejected'])],'note'=>'required|string|min:5|max:3000','version'=>'required|integer']);
        DB::transaction(function () use ($r,$id,$d) {$c=DB::table('pengaduan')->where('id',$id)->lockForUpdate()->firstOrFail();if($c->status!=='diproses'||(int)$c->versi!==$d['version'])BookingService::reject('Pengaduan berubah atau telah ditutup.');$b=$this->complaintParty($r,$c->pemesanan_id);DB::table('pengaduan')->where('id',$id)->update(['status'=>$d['status']==='resolved'?'selesai':'ditolak','catatan_hasil'=>$d['note'],'versi'=>$c->versi+1]);$this->events->record($r->user()->id,'tangani_pengaduan','pengaduan:'.$id,$d['note']);$this->events->notify([$b->penyewa_id,$b->pemilik_id],'complaint:'.$id.':closed','Hasil pengaduan',$d['note'],'tenant-disputes');},3);return $this->ok('Keputusan pengaduan tersimpan.');
    }
    public function evidence(Request $r,int $id)
    {
        $e=DB::table('bukti_pengaduan')->find($id);abort_unless($e,404);$c=DB::table('pengaduan')->find($e->pengaduan_id);$this->complaintParty($r,$c->pemesanan_id);abort_unless(Storage::disk('local')->exists($e->storage_key_privat),404);return Storage::disk('local')->download($e->storage_key_privat,'bukti-'.$id.'.'.($e->jenis==='application/pdf'?'pdf':'jpg'));
    }
    public function notification(Request $r,?int $id=null)
    {
        $q=DB::table('notifikasi')->where('penerima_id',$r->user()->id);if($id){$q->where('id',$id);abort_unless((clone $q)->exists(),404);}$q->whereNull('read_at')->update(['read_at'=>now()]);return $this->ok('Notifikasi ditandai dibaca.');
    }

    public function receipt(Request $r,int $id,StatePresenter $presenter)
    {
        $receipt=DB::table('kuitansi')->find($id);abort_unless($receipt,404);$bill=DB::table('tagihan')->find($receipt->tagihan_id);$this->complaintParty($r,$bill->pemesanan_id);
        $state=$presenter->bootstrap($r->user());$transaction=collect($state['transactions'])->firstWhere('id',(string)$id);abort_unless($transaction,404);return view('receipt',['transaction'=>$transaction]);
    }
}
