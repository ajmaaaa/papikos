<?php

namespace App\Services;

use App\Models\Pengguna;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class LeaseService
{
    public function __construct(private BusinessEvents $events, private BookingService $bookings) {}

    private function chain(int $bookingId, Pengguna $user, string $role): array
    {
        $this->bookings->role($user, $role);
        $b=DB::table('pemesanan')->find($bookingId);abort_unless($b,404);
        $room=DB::table('tipe_kamar')->where('id',$b->tipe_kamar_id)->lockForUpdate()->firstOrFail();
        $kos=DB::table('kos')->find($room->kos_id);
        abort_unless($role==='penyewa'?(int)$b->penyewa_id===$user->id:(int)$kos->pemilik_id===$user->id,403);
        $lease=DB::table('sewa')->where('pemesanan_id',$b->id)->lockForUpdate()->firstOrFail();
        return [$b,$lease,$kos];
    }

    public function request(Pengguna $user,int $id,array $d): void
    {
        DB::transaction(function () use ($user,$id,$d) {
            [$b,$s,$k]=$this->chain($id,$user,'penyewa');
            if ($s->status!=='aktif') BookingService::reject('Pengajuan keluar hanya untuk sewa aktif.');
            if (DB::table('pengajuan_keluar')->where('sewa_id',$s->id)->whereIn('status',['menunggu','disetujui'])->exists()) BookingService::reject('Masih ada pengajuan keluar yang berjalan.');
            if (CarbonImmutable::parse($d['date'])->lessThan(now('Asia/Jakarta')->startOfDay()->addDays(30)) && !($d['requestException']??false)) BookingService::reject('Pemberitahuan keluar minimal 30 hari. Ajukan pengecualian jika tanggal lebih awal.');
            $exit=DB::table('pengajuan_keluar')->insertGetId(['sewa_id'=>$s->id,'tanggal_pengajuan'=>now(),'tanggal_usulan'=>$d['date'],'alasan'=>$d['reason'],'status'=>'menunggu','pengecualian_diminta'=>(bool)($d['requestException']??false),'pengecualian_h30'=>false]);
            $this->events->record($user->id,'ajukan_keluar','pengajuan_keluar:'.$exit,$d['reason']);
            $this->events->notify([$k->pemilik_id],'exit:'.$exit.':requested','Pengajuan keluar kos','Penyewa mengusulkan keluar pada '.$d['date'].'. Alokasi kamar tetap berlaku sampai keluar fisik.','owner-tenants');
        },3);
    }

    public function withdraw(Pengguna $user,int $id,int $exitId): void
    {
        $this->bookings->role($user,'penyewa');
        DB::transaction(function () use ($user,$id,$exitId) {
            $b=DB::table('pemesanan')->find($id);abort_unless($b,404);
            DB::table('tipe_kamar')->where('id',$b->tipe_kamar_id)->lockForUpdate()->firstOrFail();
            $b=DB::table('pemesanan')->where('id',$id)->lockForUpdate()->firstOrFail();
            abort_unless((int)$b->penyewa_id===$user->id,403);
            $s=DB::table('sewa')->where('pemesanan_id',$b->id)->lockForUpdate()->firstOrFail();
            $e=DB::table('pengajuan_keluar')->where('id',$exitId)->where('sewa_id',$s->id)->lockForUpdate()->first();
            if (!$e) BookingService::reject('Pengajuan keluar tidak ditemukan pada sewa ini.');
            if ($e->status==='ditarik') return;
            if ($e->status!=='menunggu' || $s->status!=='aktif') BookingService::reject('Hanya pengajuan keluar yang masih menunggu pada sewa aktif yang dapat ditarik.');
            DB::table('pengajuan_keluar')->where('id',$e->id)->update(['status'=>'ditarik']);
            $owner=DB::table('tipe_kamar')->join('kos','kos.id','=','tipe_kamar.kos_id')->where('tipe_kamar.id',$b->tipe_kamar_id)->value('kos.pemilik_id');
            $this->events->record($user->id,'tarik_pengajuan_keluar','pengajuan_keluar:'.$e->id);
            $this->events->notify([$owner],'exit:'.$e->id.':withdrawn','Pengajuan keluar ditarik','Penyewa menarik pengajuan keluar tanggal '.$e->tanggal_usulan.' untuk pemesanan '.$b->kode.'. Sewa tetap aktif.','owner-tenants');
        },3);
    }

    public function respond(Pengguna $user,int $id,array $d): void
    {
        DB::transaction(function () use ($user,$id,$d) {
            [$b,$s,$k]=$this->chain($id,$user,'pemilik');
            $e=DB::table('pengajuan_keluar')->where('sewa_id',$s->id)->where('status','menunggu')->lockForUpdate()->first();
            if (!$e || $s->status!=='aktif') BookingService::reject('Tidak ada pengajuan keluar yang menunggu keputusan.');
            $approved=$d['action']==='accept';$date=$d['effectiveDate']??$e->tanggal_usulan;
            if ($approved) {
                if (CarbonImmutable::parse($date)->lessThan(CarbonImmutable::parse($e->tanggal_pengajuan)->timezone('Asia/Jakarta')->startOfDay()->addDays(30)) && !($d['exception']??false)) BookingService::reject('Tanggal sebelum H30 membutuhkan persetujuan pengecualian dengan alasan.');
                if (($d['exception']??false) && !trim($d['reason'])) BookingService::reject('Alasan pengecualian wajib diisi.');
                DB::table('sewa')->where('id',$s->id)->update(['tanggal_akhir_disepakati'=>$date]);
            }
            DB::table('pengajuan_keluar')->where('id',$e->id)->update(['status'=>$approved?'disetujui':'ditolak','tanggal_efektif'=>$approved?$date:null,
                'pengecualian_h30'=>$approved&&($d['exception']??false),'catatan_pemilik'=>$d['reason']]);
            $this->events->record($user->id,'keputusan_keluar','pengajuan_keluar:'.$e->id,$d['reason']);
            $this->events->notify([$b->penyewa_id],'exit:'.$e->id.':'.$d['action'],'Keputusan keluar kos',$approved?'Tanggal akhir disetujui: '.$date.'. Kamar baru dilepas setelah keluar fisik.':'Pengajuan ditolak: '.$d['reason'],'tenant-bookings');
        },3);
    }

    public function confirm(Pengguna $user,int $id,array $d): void
    {
        DB::transaction(function () use ($user,$id,$d) {
            [$b,$s,$k]=$this->chain($id,$user,'pemilik');
            if ($s->status==='selesai') return;
            if (!$s->tanggal_akhir_disepakati || $s->tanggal_akhir_disepakati>now('Asia/Jakarta')->toDateString() || !$d['physicalExitConfirmed']) BookingService::reject('Konfirmasi hanya setelah tanggal akhir efektif dan penghuni benar-benar keluar.');
            if ($d['actualDate']<$s->tanggal_akhir_disepakati || $d['actualDate']>now('Asia/Jakarta')->toDateString()) BookingService::reject('Tanggal keluar fisik tidak sah.');
            $unpaid=DB::table('tagihan')->where('pemesanan_id',$b->id)->where('status','belum_lunas')->lockForUpdate()->get(['id','nominal']);
            DB::table('sewa')->where('id',$s->id)->update(['status'=>'selesai','tanggal_keluar_aktual'=>$d['actualDate']]);
            $this->events->record($user->id,'keluar_fisik','sewa:'.$s->id,json_encode(['tagihan_belum_lunas'=>$unpaid->pluck('id')->map(fn($id)=>(int)$id)->all(),'total_belum_lunas'=>(int)$unpaid->sum('nominal')]));
            $this->events->notify([$b->penyewa_id],'lease:'.$s->id.':ended','Masa sewa selesai','Kamar dilepas setelah keluar fisik. Keputusan deposit dan bukti pengiriman dana dicatat terpisah.','tenant-bookings');
        },3);
    }

    public function deposit(Pengguna $user,int $id,array $d): void
    {
        DB::transaction(function () use ($user,$id,$d) {
            [$b,$s,$k]=$this->chain($id,$user,'pemilik');
            if ($s->status!=='selesai') BookingService::reject('Deposit diputuskan setelah keluar fisik efektif.');
            $deposit=DB::table('deposit')->where('sewa_id',$s->id)->lockForUpdate()->first();
            if (!$deposit) BookingService::reject('Tidak ada deposit yang diterima untuk sewa ini.');
            if ($d['refund']+$d['deduction']!==(int)$deposit->nominal_diterima || ($d['deduction']>0&&!trim($d['reason']))) BookingService::reject('Jumlah kembali dan potongan harus sama dengan deposit diterima. Potongan wajib beralasan.');
            $existing=DB::table('pengembalian_deposit')->where('deposit_id',$deposit->id)->first();
            if ($existing && in_array($existing->status,['berhasil','selesai_tanpa_transfer'])) BookingService::reject('Pengembalian yang selesai tidak dapat diubah.');
            DB::table('pengembalian_deposit')->updateOrInsert(['deposit_id'=>$deposit->id],['nominal_kembali'=>$d['refund'],'nominal_potongan'=>$d['deduction'],'alasan_potongan'=>$d['reason'],
                'status'=>$d['refund']>0?'menunggu_transfer':'selesai_tanpa_transfer','bukti_privat'=>null,'transferred_at'=>null]);
            if($d['refund']===0)app(MoneyLedger::class)->closeDeposit($s,DB::table('pengembalian_deposit')->where('deposit_id',$deposit->id)->first());
            $this->events->record($user->id,'keputusan_deposit','deposit:'.$deposit->id,$d['reason']);
            $decisionKey=hash('sha256',json_encode(['refund'=>(int)$d['refund'],'deduction'=>(int)$d['deduction'],'reason'=>(string)$d['reason']]));
            $this->events->notify([$b->penyewa_id],'deposit:'.$deposit->id.':decision:'.$decisionKey,'Keputusan deposit',$d['refund']>0?'Pengembalian Rp '.number_format($d['refund'],0,',','.').' menunggu transfer.':'Deposit dipotong sesuai keputusan; tidak ada transfer dana.','tenant-bookings');
        },3);
    }

    public function transfer(Pengguna $user,int $id,array $d,?string $path): void
    {
        DB::transaction(function () use ($user,$id,$d,$path) {
            [$b,$s,$k]=$this->chain($id,$user,'pemilik');
            $deposit=DB::table('deposit')->where('sewa_id',$s->id)->first();abort_unless($deposit,404);
            $refund=DB::table('pengembalian_deposit')->where('deposit_id',$deposit->id)->lockForUpdate()->first();
            if (!$refund || !$refund->nominal_kembali || !in_array($refund->status,['menunggu_transfer','diproses','gagal'])) BookingService::reject('Pengembalian tidak menunggu transfer atau sudah selesai.');
            if ($d['result']==='berhasil' && (!$path || !trim($d['reference']??''))) BookingService::reject('Keberhasilan transfer membutuhkan bukti dan nomor referensi nyata.');
            if ($d['result']==='gagal' && !trim($d['reason']??'')) BookingService::reject('Kegagalan transfer membutuhkan alasan.');
            DB::table('pengembalian_deposit')->where('id',$refund->id)->update(['status'=>$d['result'],'bukti_privat'=>json_encode(['path'=>$path,'reference'=>$d['reference']??null,'reason'=>$d['reason']??null]),'transferred_at'=>$d['result']==='berhasil'?now():null]);
            if($d['result']==='berhasil')app(MoneyLedger::class)->closeDeposit($s,$refund);
            $this->events->record($user->id,'hasil_transfer_deposit','pengembalian:'.$refund->id,$d['result']);
            $resultKey=$d['result']==='berhasil'?$d['reference']:hash('sha256',json_encode([(string)($d['reference']??''),(string)$d['reason']]));
            $message=$d['result']==='berhasil'?'Transfer deposit berhasil. Referensi: '.$d['reference'].'.':'Transfer deposit gagal: '.$d['reason'];
            $this->events->notify([$b->penyewa_id],'deposit:'.$deposit->id.':'.$d['result'].':'.$resultKey,'Hasil pengembalian deposit',$message,'tenant-bookings');
        },3);
    }

    public function warning(Pengguna $user,int $id,?array $termination=null): void
    {
        DB::transaction(function () use ($user,$id,$termination) {
            [$b,$s,$k]=$this->chain($id,$user,'pemilik');
            $due=DB::table('tagihan')->where('sewa_id',$s->id)->where('status','belum_lunas')->where('due_at','<',now())->orderBy('due_at')->first();
            if (!$due || $s->status!=='aktif') BookingService::reject('Tidak ada tunggakan pada sewa aktif ini.');
            if ($termination) {
                if (CarbonImmutable::parse($due->due_at)->addDays($s->ambang_tunggakan_hari)->isFuture()) BookingService::reject('Tunggakan belum mencapai ambang pemutusan yang disepakati.');
                DB::table('sewa')->where('id',$s->id)->update(['tanggal_akhir_disepakati'=>$termination['date'],'alasan_akhir'=>$termination['reason']]);
            }
            $this->events->record($user->id,$termination?'jadwal_pemutusan':'peringatan_tunggakan','sewa:'.$s->id,$termination['reason']??null);
            $event=$termination?'terminate:'.hash('sha256',json_encode([$termination['date'],$termination['reason']])):'warn';
            $this->events->notify([$b->penyewa_id],'arrears:'.$s->id.':'.now('Asia/Jakarta')->toDateString().':'.$event,
                $termination?'Jadwal akhir sewa':'Peringatan tunggakan',$termination?'Sewa dijadwalkan berakhir '.$termination['date'].'. Alasan: '.$termination['reason'].'. Kamar tetap dialokasikan sampai keluar fisik.':'Tagihan '.$due->periode.' melewati jatuh tempo. Silakan lunasi tagihan.','tenant-payments');
        },3);
    }
}
