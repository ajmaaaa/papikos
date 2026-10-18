<?php

namespace Tests\Unit;

use App\Services\ScheduledCancellationCalculator;
use Carbon\CarbonImmutable;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class ScheduledCancellationCalculatorTest extends TestCase
{
    private const POLICY = ['version'=>1,'cooling_off_hours'=>48,'tiers'=>[
        ['min_days'=>7,'fee_bps'=>0],['min_days'=>3,'fee_bps'=>1000],['min_days'=>1,'fee_bps'=>2500],
    ],'commission_on_fee'=>false];

    public static function noticeBoundaries():array
    {
        return [[30,0],[8,0],[7,0],[6,100000],[5,100000],[4,100000],[3,100000],[2,250000],[1,250000]];
    }
    #[DataProvider('noticeBoundaries')]
    public function test_each_calendar_day_tier(int $days,int $fee):void
    {
        $now=CarbonImmutable::parse('2026-10-13 12:00:00','Asia/Jakarta');
        $quote=ScheduledCancellationCalculator::calculate($now,$now->addDays($days)->toDateString(),$now->subDays(3),1000000,200000,self::POLICY);
        $this->assertSame($fee,$quote['fee']);$this->assertSame(200000,$quote['depositRefund']);
        $this->assertSame(1200000-$fee,$quote['totalRefund']);$this->assertSame($days,$quote['daysUntilStart']);
    }
    public static function coolingBoundaries():array
    {
        return [[172799,0,'cooling_off'],[172800,0,'cooling_off'],[172801,250000,'notice_1']];
    }
    #[DataProvider('coolingBoundaries')]
    public function test_cooling_off_includes_exactly_48_hours(int $seconds,int $fee,string $tier):void
    {
        $paid=CarbonImmutable::parse('2026-10-10 02:00:00','UTC');$now=$paid->addSeconds($seconds);
        $quote=ScheduledCancellationCalculator::calculate($now,'2026-10-13',$paid,1000000,200000,self::POLICY);
        $this->assertSame($fee,$quote['fee']);$this->assertSame($tier,$quote['tier']);
    }
    public static function roundingCases():array
    {
        return [[3,50004,5000],[3,50005,5001],[3,50006,5001],[1,100001,25000],[1,100002,25001],[1,100003,25001],[1,1,0]];
    }
    #[DataProvider('roundingCases')]
    public function test_fees_use_integer_half_up_rounding(int $days,int $rent,int $fee):void
    {
        $now=CarbonImmutable::parse('2026-10-13 12:00:00','Asia/Jakarta');
        $quote=ScheduledCancellationCalculator::calculate($now,$now->addDays($days)->toDateString(),$now->subDays(3),$rent,0,self::POLICY);
        $this->assertSame($fee,$quote['fee']);$this->assertSame($rent-$fee,$quote['totalRefund']);
    }
    public function test_jakarta_calendar_day_changes_the_tier_at_midnight():void
    {
        $paid=CarbonImmutable::parse('2026-10-01','UTC');
        $before=ScheduledCancellationCalculator::calculate(CarbonImmutable::parse('2026-10-13 16:59:59','UTC'),'2026-10-20',$paid,1000000,200000,self::POLICY);
        $after=ScheduledCancellationCalculator::calculate(CarbonImmutable::parse('2026-10-13 17:00:00','UTC'),'2026-10-20',$paid,1000000,200000,self::POLICY);
        $this->assertSame(0,$before['fee']);$this->assertSame(100000,$after['fee']);
    }
    public function test_last_second_of_h_minus_one_is_allowed_even_during_cooling_off():void
    {
        $paid=CarbonImmutable::parse('2026-10-13 15:00:00','UTC');
        $quote=ScheduledCancellationCalculator::calculate(CarbonImmutable::parse('2026-10-13 16:59:59','UTC'),'2026-10-14',$paid,1000000,200000,self::POLICY);
        $this->assertSame(0,$quote['fee']);$this->assertSame(1,$quote['daysUntilStart']);
    }
    public static function ineligibleDates():array
    {
        return [['2026-10-13 17:00:00'],['2026-10-14 12:00:00'],['2026-10-15 12:00:00']];
    }
    #[DataProvider('ineligibleDates')]
    public function test_on_or_after_start_is_rejected_even_with_cooling_off(string $utc):void
    {
        $this->expectException(InvalidArgumentException::class);
        ScheduledCancellationCalculator::calculate(CarbonImmutable::parse($utc,'UTC'),'2026-10-14',CarbonImmutable::parse('2026-10-13 16:00:00','UTC'),1000000,200000,self::POLICY);
    }
    public function test_result_uses_only_the_supplied_policy_and_does_not_mutate_inputs():void
    {
        $now=CarbonImmutable::parse('2026-10-13','Asia/Jakarta');$paid=$now->subDays(3);$policy=self::POLICY;
        $custom=$policy;$custom['tiers'][2]['fee_bps']=1500;
        $a=ScheduledCancellationCalculator::calculate($now,'2026-10-14',$paid,1000000,200000,$policy);
        $b=ScheduledCancellationCalculator::calculate($now->utc(),'2026-10-14',$paid->timezone('America/New_York'),1000000,200000,$custom);
        $this->assertSame(250000,$a['fee']);$this->assertSame(150000,$b['fee']);$this->assertSame(self::POLICY,$policy);
        $this->assertSame('2026-10-13 00:00:00',$now->format('Y-m-d H:i:s'));
    }
    public function test_future_paid_at_is_rejected():void
    {
        $now=CarbonImmutable::parse('2026-10-13','UTC');$this->expectException(InvalidArgumentException::class);
        ScheduledCancellationCalculator::calculate($now,'2026-10-20',$now->addSecond(),1000000,200000,self::POLICY);
    }
    public function test_invalid_policy_cannot_produce_a_refund():void
    {
        $now=CarbonImmutable::parse('2026-10-13','UTC');$policy=self::POLICY;$policy['tiers'][0]['fee_bps']=-1;
        $this->expectException(InvalidArgumentException::class);
        ScheduledCancellationCalculator::calculate($now,'2026-10-20',$now->subDays(3),1000000,200000,$policy);
    }
}
