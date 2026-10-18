<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use InvalidArgumentException;

final class ScheduledCancellationCalculator
{
    /** @return array{fee:int,rentRefund:int,depositRefund:int,totalRefund:int,tier:string,feeBps:int,daysUntilStart:int} */
    public static function calculate(CarbonImmutable $now,string $startDate,CarbonImmutable $paidAt,int $rent,int $deposit,array $policy):array
    {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/',$startDate)) throw new InvalidArgumentException('Tanggal mulai tidak sah.');
        $start=CarbonImmutable::createFromFormat('!Y-m-d',$startDate,'Asia/Jakarta');
        if (!$start || $start->toDateString()!==$startDate) throw new InvalidArgumentException('Tanggal mulai tidak sah.');
        if ($now->timezone('Asia/Jakarta')->greaterThanOrEqualTo($start)) throw new InvalidArgumentException('Pembatalan hanya sebelum tanggal mulai. Gunakan pengajuan keluar untuk sewa aktif.');
        if ($paidAt->greaterThan($now)) throw new InvalidArgumentException('Waktu pembayaran tidak sah.');
        if ($rent<=0 || $deposit<0 || $rent>intdiv(PHP_INT_MAX-5000,10000) || $deposit>PHP_INT_MAX-$rent) throw new InvalidArgumentException('Nominal sewa atau deposit tidak sah.');
        $hours=$policy['cooling_off_hours']??null;$tiers=$policy['tiers']??null;
        if (!is_int($hours)||$hours<0||$hours>876000||!is_array($tiers)||!$tiers) throw new InvalidArgumentException('Kebijakan pembatalan tidak sah.');
        $seen=[];
        foreach($tiers as$tier){
            $min=$tier['min_days']??null;$bps=$tier['fee_bps']??null;
            if(!is_int($min)||$min<1||!is_int($bps)||$bps<0||$bps>10000||isset($seen[$min]))throw new InvalidArgumentException('Tingkat biaya batal tidak sah.');
            $seen[$min]=true;
        }
        if(!isset($seen[1]))throw new InvalidArgumentException('Kebijakan harus mencakup H-1.');
        usort($tiers,fn($a,$b)=>$b['min_days']<=>$a['min_days']);
        $days=(int)$now->timezone('Asia/Jakarta')->startOfDay()->diffInDays($start,false);
        $bps=0;$reason='cooling_off';
        if($now->greaterThan($paidAt->addHours($hours))){
            foreach($tiers as$tier){if($days>=$tier['min_days']){$bps=$tier['fee_bps'];$reason='notice_'.$tier['min_days'];break;}}
        }
        $fee=intdiv($rent*$bps+5000,10000);
        return ['fee'=>$fee,'rentRefund'=>$rent-$fee,'depositRefund'=>$deposit,'totalRefund'=>$rent-$fee+$deposit,'tier'=>$reason,'feeBps'=>$bps,'daysUntilStart'=>$days];
    }
}
