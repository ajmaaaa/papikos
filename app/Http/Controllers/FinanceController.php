<?php
namespace App\Http\Controllers;

use App\Services\{BookingService,BusinessEvents,PayoutEligibility,StatePresenter};
use Dompdf\Dompdf;
use Dompdf\Options;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{DB,Storage};
use Illuminate\Validation\Rule;
use PhpOffice\PhpSpreadsheet\{Spreadsheet,Cell\DataType,Writer\Xlsx};

class FinanceController extends Controller
{
    public function report(Request $r,StatePresenter $presenter)
    {
        $d=$r->validate(['format'=>['required',Rule::in(['pdf','xlsx','csv'])],'from'=>'nullable|date_format:Y-m-d','to'=>'nullable|date_format:Y-m-d|after_or_equal:from']);
        $state=$presenter->bootstrap($r->user());$rows=collect($state['transactions'])->filter(fn($t)=>(!isset($d['from'])||substr($t['paidAt'],0,10)>=$d['from'])&&(!isset($d['to'])||substr($t['paidAt'],0,10)<=$d['to']))->values()->all();
        $columns=['Kuitansi','Periode','Sewa','Deposit titipan','Komisi','Hak pemilik','Pencairan nyata','Refund','Status'];
        $values=array_map(fn($t)=>[$t['invoiceNumber'],$t['monthPeriod'],$t['subtotalRent'],$t['depositAmount'],$t['platformFee'],$t['ownerNetEntitlement'],$t['paidOut'],$t['refunded'],$t['status']],$rows);
        $name='Laporan_PAPIKOS_'.now('Asia/Jakarta')->format('Ymd');
        if($d['format']==='pdf'){
            $options=new Options();$options->setIsRemoteEnabled(false);$options->setDefaultFont('Times');$pdf=new Dompdf($options);
            $pdf->loadHtml(view('report',['columns'=>$columns,'rows'=>$values,'user'=>$r->user(),'properties'=>$state['kostList'],'invoices'=>$state['invoices']])->render(),'UTF-8');$pdf->setPaper('A4','landscape');$pdf->render();
            return response($pdf->output(),200,['Content-Type'=>'application/pdf','Content-Disposition'=>'attachment; filename="'.$name.'.pdf"']);
        }
        if($d['format']==='csv')return response()->streamDownload(function()use($columns,$values){$f=fopen('php://output','w');fwrite($f,"\xEF\xBB\xBF");foreach(array_merge([$columns],$values)as$row){$safe=array_map(fn($v)=>is_string($v)&&preg_match('/^[=+@\-\t\r]/',$v)?"'".$v:$v,$row);fputcsv($f,$safe,',','"','');}fclose($f);},$name.'.csv',['Content-Type'=>'text/csv; charset=UTF-8']);
        return response()->streamDownload(function()use($columns,$values){
            $book=new Spreadsheet();$sheet=$book->getActiveSheet();$sheet->setTitle('Keuangan');
            foreach(array_merge([$columns],$values)as$i=>$row)foreach($row as$j=>$v)$sheet->setCellValueExplicit([$j+1,$i+1],$v,is_int($v)||is_float($v)?DataType::TYPE_NUMERIC:DataType::TYPE_STRING);
            $sheet->getStyle('A1:I1')->getFont()->setBold(true);$sheet->freezePane('A2');foreach(range('A','I')as$c)$sheet->getColumnDimension($c)->setAutoSize(true);
            (new Xlsx($book))->save('php://output');$book->disconnectWorksheets();
        },$name.'.xlsx',['Content-Type'=>'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
    }

    public function payout(Request $r,BookingService $bookings,BusinessEvents $events)
    {
        $bookings->role($r->user(),'admin');$d=$r->validate(['attemptId'=>'required|integer','amount'=>'required|integer|min:1','reference'=>'required|string|max:100','proof'=>'required|file|mimes:jpg,jpeg,png,pdf|max:5120']);
        $path=$r->file('proof')->store('pencairan','local');
        try{DB::transaction(function()use($r,$d,$path,$events){
            $a=DB::table('percobaan_pembayaran')->where('id',$d['attemptId'])->lockForUpdate()->firstOrFail();$bill=DB::table('tagihan')->find($a->tagihan_id);
            $lease=DB::table('sewa')->where('pemesanan_id',$bill->pemesanan_id)->first();
            $cancellation=$lease?->status==='dibatalkan'?DB::table('pemesanan')->where('id',$bill->pemesanan_id)->value('hasil_pembatalan_snapshot'):null;
            $cases=DB::table('kasus_refund')->where('percobaan_id',$a->id)->get(['id','status']);
            if(!PayoutEligibility::allows($bill,$a,$lease,$cancellation,$cases))BookingService::reject('Pencairan belum tersedia untuk status sewa, pembayaran, atau refund ini.');
            $net=(int)DB::table('buku_besar')->where('percobaan_id',$a->id)->where('akun','utang_pemilik')->sum('kredit')-(int)DB::table('buku_besar')->where('percobaan_id',$a->id)->where('akun','utang_pemilik')->sum('debit');
            if($d['amount']>$net)BookingService::reject('Pencairan melebihi hak sewa yang belum dicairkan. Deposit tidak termasuk hak pemilik.');
            $owner=DB::table('pemesanan')->join('tipe_kamar','tipe_kamar.id','=','pemesanan.tipe_kamar_id')->join('kos','kos.id','=','tipe_kamar.kos_id')->where('pemesanan.id',$bill->pemesanan_id)->value('kos.pemilik_id');
            $id=DB::table('pencairan')->insertGetId(['pemilik_id'=>$owner,'percobaan_id'=>$a->id,'nominal'=>$d['amount'],'reference'=>$d['reference'],'status'=>'berhasil','paid_at'=>now(),'bukti_privat'=>$path]);
            DB::table('buku_besar')->insert([['percobaan_id'=>$a->id,'event_key'=>'payout:'.$id,'akun'=>'utang_pemilik','debit'=>$d['amount'],'kredit'=>0],['percobaan_id'=>$a->id,'event_key'=>'payout:'.$id,'akun'=>'kas_gateway','debit'=>0,'kredit'=>$d['amount']]]);
            $events->record($r->user()->id,'catat_pencairan','pencairan:'.$id,$d['reference']);$events->notify([$owner],'payout:'.$id,'Pencairan tercatat','Pencairan Rp '.number_format($d['amount'],0,',','.').' dicatat berdasarkan bukti transfer.','owner-transactions');
        },3);}catch(\Throwable$e){Storage::disk('local')->delete($path);throw$e;}
        return response()->json(['message'=>'Pencairan faktual tersimpan beserta bukti.']);
    }

    public function refundDecision(Request $r,int $id,BookingService $bookings,BusinessEvents $events)
    {
        $bookings->role($r->user(),'admin');$d=$r->validate(['status'=>['required',Rule::in(['disetujui','diproses','berhasil','gagal','ditolak'])],'reason'=>'required|string|min:3|max:1000','reference'=>'nullable|string|max:100','proof'=>'nullable|file|mimes:jpg,jpeg,png,pdf|max:5120']);
        if($d['status']==='berhasil'&&(!$r->file('proof')||empty($d['reference'])))BookingService::reject('Refund berhasil membutuhkan bukti dan referensi dana nyata.');
        $path=$r->file('proof')?->store('refund','local');
        try{DB::transaction(function()use($r,$id,$d,$path,$events){
            $case=DB::table('kasus_refund')->where('id',$id)->lockForUpdate()->firstOrFail();if(in_array($case->status,['berhasil','ditolak']))BookingService::reject('Kasus telah ditutup.');
            $transitions=['ditinjau'=>['disetujui','ditolak'],'disetujui'=>['diproses','ditolak'],'diproses'=>['berhasil','gagal'],'gagal'=>['diproses','ditolak']];
            if(!in_array($d['status'],$transitions[$case->status]??[]))BookingService::reject('Urutan status refund tidak sah.');
            $a=DB::table('percobaan_pembayaran')->where('id',$case->percobaan_id)->lockForUpdate()->firstOrFail();
            if($d['status']==='berhasil'){
                $paid=(int)DB::table('buku_besar')->where('percobaan_id',$a->id)->where('akun','refund_dibayar')->sum('debit');$delta=max(0,(int)$case->nominal-$paid);
                if($delta)DB::table('buku_besar')->insert([['percobaan_id'=>$a->id,'event_key'=>'refund:'.$case->id,'akun'=>'refund_dibayar','debit'=>$delta,'kredit'=>0],['percobaan_id'=>$a->id,'event_key'=>'refund:'.$case->id,'akun'=>'kas_gateway','debit'=>0,'kredit'=>$delta]]);
                if((int)$case->nominal===(int)$a->nominal)app(\App\Services\MoneyLedger::class)->allocateFullRefund($a->id,'refund-allocation:'.$a->order_id,(int)$a->nominal);
            }
            DB::table('kasus_refund')->where('id',$id)->update(['status'=>$d['status'],'alasan'=>$case->alasan."\n".$d['reason'],'bukti_privat'=>$path?json_encode(['path'=>$path,'reference'=>$d['reference']??null]):$case->bukti_privat]);
            $events->record($r->user()->id,'keputusan_refund','kasus_refund:'.$id,$d['reason']);
        },3);}catch(\Throwable$e){if($path)Storage::disk('local')->delete($path);throw$e;}
        return response()->json(['message'=>'Tindak lanjut refund dicatat. Status ini tidak melakukan transfer otomatis.']);
    }

    public function depositEvidence(Request $r,int $id,MarketplaceController $market)
    {
        $refund=DB::table('pengembalian_deposit')->find($id);abort_unless($refund,404);$deposit=DB::table('deposit')->find($refund->deposit_id);$lease=DB::table('sewa')->find($deposit->sewa_id);$market->complaintParty($r,$lease->pemesanan_id);
        $path=json_decode($refund->bukti_privat??'{}',true)['path']??null;abort_unless($path&&Storage::disk('local')->exists($path),404);return Storage::disk('local')->download($path);
    }
    public function payoutEvidence(Request $r,int $id)
    {
        $p=DB::table('pencairan')->find($id);abort_unless($p,404);abort_unless($r->user()->peran==='admin'||(int)$p->pemilik_id===$r->user()->id,403);abort_unless($p->bukti_privat&&Storage::disk('local')->exists($p->bukti_privat),404);return Storage::disk('local')->download($p->bukti_privat);
    }
}
