<?php
namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class MaintenanceService
{
    public function __construct(private BookingService $bookings, private PaymentService $payments, private BusinessEvents $events) {}
    public function run(): array
    {
        $expired=0;$created=0;
        $rows=DB::table('pemesanan')->where(fn($q)=>$q->where('status','menunggu_konfirmasi')->where('tenggat_konfirmasi','<',now()))->orWhere(fn($q)=>$q->whereIn('status',['dikonfirmasi','pembatalan_diproses'])->where('tenggat_bayar','<',now()))->get();
        foreach($rows as $candidate){
            $attemptId=DB::transaction(function()use($candidate,&$expired):?int{
                DB::table('tipe_kamar')->where('id',$candidate->tipe_kamar_id)->lockForUpdate()->firstOrFail();$b=DB::table('pemesanan')->where('id',$candidate->id)->lockForUpdate()->firstOrFail();
                if(!in_array($b->status,['menunggu_konfirmasi','dikonfirmasi','pembatalan_diproses']))return null;
                // The candidate snapshot may predate a confirmation committed while waiting for locks.
                $deadline=$b->status==='menunggu_konfirmasi'?$b->tenggat_konfirmasi:$b->tenggat_bayar;
                if(!$deadline||!CarbonImmutable::parse($deadline,'UTC')->isPast())return null;
                $ids=DB::table('tagihan')->where('pemesanan_id',$b->id)->lockForUpdate()->pluck('id');if(DB::table('kuitansi')->whereIn('tagihan_id',$ids)->exists())return null;
                $active=DB::table('percobaan_pembayaran')->whereIn('tagihan_id',$ids)->whereIn('status',['dibuat','tidak_pasti','pending'])->lockForUpdate()->get();
                $uncertain=$active->first(fn($p)=>$p->needs_reconciliation||$p->snap_token||$p->status!=='dibuat');
                if($uncertain)return (int)$uncertain->id;
                foreach($active as $p)DB::table('percobaan_pembayaran')->where('id',$p->id)->update(['status'=>'cancel','needs_reconciliation'=>false]);
                $this->bookings->release($b,$b->status==='pembatalan_diproses'?'dibatalkan':'kedaluwarsa');$expired++;
                return null;
            },3);
            // Gateway calls stay outside the transaction, after checking the current locked state.
            if($attemptId!==null)$this->payments->reconcile($attemptId,true);
        }
        foreach(DB::table('percobaan_pembayaran')->where('needs_reconciliation',true)->pluck('id')as$id)$this->payments->reconcile($id);
        $today=CarbonImmutable::now('Asia/Jakarta')->startOfDay();
        foreach(DB::table('sewa')->whereIn('status',['terjadwal','aktif'])->get()as$lease){
            DB::transaction(function()use($lease,$today,&$created){
                $b=DB::table('pemesanan')->find($lease->pemesanan_id);DB::table('tipe_kamar')->where('id',$b->tipe_kamar_id)->lockForUpdate()->firstOrFail();
                DB::table('pemesanan')->where('id',$b->id)->lockForUpdate()->firstOrFail();$s=DB::table('sewa')->where('id',$lease->id)->lockForUpdate()->firstOrFail();
                if(!in_array($s->status,['terjadwal','aktif']))return;$start=CarbonImmutable::parse($s->tanggal_mulai,'Asia/Jakarta');if($start->greaterThan($today))return;
                if($s->status==='terjadwal')DB::table('sewa')->where('id',$s->id)->update(['status'=>'aktif']);
                for($cycle=1;$cycle<1200;$cycle++){
                    $date=$start->addMonthsNoOverflow($cycle);if($date->greaterThan($today)||($s->tanggal_akhir_disepakati&&$date->toDateString()>=$s->tanggal_akhir_disepakati))break;
                    $period=$date->format('Y-m');if(DB::table('tagihan')->where('pemesanan_id',$b->id)->where('jenis','bulanan')->where('periode',$period)->exists())continue;
                    $id=DB::table('tagihan')->insertGetId(['pemesanan_id'=>$b->id,'sewa_id'=>$s->id,'jenis'=>'bulanan','periode'=>$period,'nominal'=>$b->harga_snapshot,'status'=>'belum_lunas','due_at'=>$date->endOfDay()->utc()]);
                    DB::table('rincian_tagihan')->insert(['tagihan_id'=>$id,'jenis'=>'sewa','nominal'=>$b->harga_snapshot]);$this->events->notify([$b->penyewa_id],'invoice:'.$id.':created','Tagihan sewa bulanan','Tagihan '.$period.' tersedia tanpa deposit berulang.','tenant-payments');$created++;
                }
            },3);
        }
        foreach(DB::table('tagihan')->where('status','belum_lunas')->get()as$bill){
            $days=(int)$today->diffInDays(CarbonImmutable::parse($bill->due_at)->timezone('Asia/Jakarta')->startOfDay(),false);if(!in_array($days,[3,1,0,-1,-7,-30]))continue;
            $candidate=DB::table('pemesanan')->find($bill->pemesanan_id);
            DB::transaction(function()use($candidate,$bill,$today){
                DB::table('tipe_kamar')->where('id',$candidate->tipe_kamar_id)->lockForUpdate()->firstOrFail();
                $b=DB::table('pemesanan')->where('id',$candidate->id)->lockForUpdate()->firstOrFail();
                if(!in_array($b->status,['dikonfirmasi','pembatalan_diproses','terbayar']))return;
                if($bill->sewa_id){
                    $lease=DB::table('sewa')->where('id',$bill->sewa_id)->lockForUpdate()->first();
                    if(!$lease||!in_array($lease->status,['terjadwal','aktif']))return;
                }
                $current=DB::table('tagihan')->where('id',$bill->id)->lockForUpdate()->firstOrFail();
                if($current->status!=='belum_lunas')return;
                $due=CarbonImmutable::parse($current->due_at,'UTC')->timezone('Asia/Jakarta');
                $days=(int)$today->diffInDays($due->startOfDay(),false);if(!in_array($days,[3,1,0,-1,-7,-30]))return;
                $deadline=$due->format('Y-m-d H:i').' WIB';
                $this->events->notify([$b->penyewa_id],'invoice:'.$current->id.':reminder:'.$days,$days<0?'Tagihan terlambat':'Pengingat pembayaran','Tagihan '.$current->periode.' jatuh tempo '.$deadline.'.','tenant-payments');
            },3);
        }
        return compact('expired','created');
    }
}
