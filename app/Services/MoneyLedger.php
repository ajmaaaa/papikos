<?php
namespace App\Services;

use Illuminate\Support\Facades\DB;

class MoneyLedger
{
    public function post(int $attempt,string $key,array $rows):void
    {
        if(DB::table('buku_besar')->where('event_key',$key)->exists())return;
        $combined=[];
        foreach($rows as[$account,$debit,$credit]){$combined[$account]??=[0,0];$combined[$account][0]+=(int)$debit;$combined[$account][1]+=(int)$credit;}
        $rows=[];
        foreach($combined as$account=>[$debit,$credit]){if($debit>$credit)$rows[]=[$account,$debit-$credit,0];elseif($credit>$debit)$rows[]=[$account,0,$credit-$debit];}
        abort_unless(array_sum(array_column($rows,1))===array_sum(array_column($rows,2)),500,'Ledger tidak seimbang.');
        foreach($rows as[$account,$debit,$credit]){
            abort_unless($debit>=0&&$credit>=0&&(($debit>0&&$credit===0)||($credit>0&&$debit===0)),500,'Entri ledger tidak sah.');
            DB::table('buku_besar')->insert(['percobaan_id'=>$attempt,'event_key'=>$key,'akun'=>$account,'debit'=>$debit,'kredit'=>$credit]);
        }
    }
    public function closeDeposit(object $lease,object $refund):void
    {
        $a=DB::table('kuitansi')->join('tagihan','tagihan.id','=','kuitansi.tagihan_id')->where('tagihan.sewa_id',$lease->id)->where('tagihan.jenis','awal')->value('kuitansi.percobaan_id');
        abort_unless($a,422,'Bukti penerimaan deposit tidak ditemukan.');
        $this->post((int)$a,'deposit-return:'.$refund->id,[['deposit_titipan',(int)$refund->nominal_kembali+(int)$refund->nominal_potongan,0],['kas_gateway',0,(int)$refund->nominal_kembali],['koreksi',0,(int)$refund->nominal_potongan]]);
    }
    public function allocateFullRefund(int $attempt,string $key,int $amount):void
    {
        $rows=[];$remaining=$amount;
        foreach(['utang_pemilik','deposit_titipan','komisi','koreksi']as$account){
            $q=DB::table('buku_besar')->where('percobaan_id',$attempt)->where('akun',$account);
            $balance=(int)(clone$q)->sum('kredit')-(int)(clone$q)->sum('debit');$take=min($remaining,max(0,$balance));
            if($take){$rows[]=[$account,$take,0];$remaining-=$take;}
        }
        // Amounts already disbursed require a separate follow-up, not fabricated recovery.
        if($remaining)$rows[]=['koreksi',$remaining,0];
        $rows[]=['refund_dibayar',0,$amount];$this->post($attempt,$key,$rows);
    }
}
