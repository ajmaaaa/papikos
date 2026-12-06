<?php
namespace Tests\Feature;

use App\Models\Pengguna;
use App\Services\{BookingService,LeaseService,MaintenanceService,PaymentService};
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\{DB,Hash,Http,Storage};
use Illuminate\Support\Str;
use Tests\TestCase;

class FinancialControlsTest extends TestCase
{
    use RefreshDatabase;
    private function prepare(?string $startDate=null):array
    {
        $this->withCredentials();Storage::fake('local');Http::preventStrayRequests();config(['papikos.midtrans.server_key'=>'test','papikos.midtrans.client_key'=>'test']);
        $people=[];
        foreach(['admin','pemilik','penyewa']as$n=>$role){$id=DB::table('pengguna')->insertGetId(['nama'=>$role,'email'=>$role.'@example.test','hp'=>'081222333'.($n+111),'password_hash'=>Hash::make('password123'),'peran'=>$role,'status'=>'aktif','hp_verified_at'=>now(),'created_at'=>now()]);DB::table('verifikasi_identitas')->insert(['pengguna_id'=>$id,'mode'=>'uji','provider'=>'fixture','status'=>'sesuai','verified_at'=>now()]);$people[$role]=Pengguna::find($id);}
        $k=DB::table('kos')->insertGetId(['pemilik_id'=>$people['pemilik']->id,'nama'=>'Kos','alamat'=>'Kota Tanjungpinang','kecamatan'=>'Bukit Bestari','tipe'=>'campur','deskripsi'=>'Kos contoh','peraturan'=>'[]','kontak'=>'08111111111','lat'=>.9,'lng'=>104.4,'verifikasi'=>'terverifikasi','terlihat'=>true,'versi'=>1]);
        $r=DB::table('tipe_kamar')->insertGetId(['kos_id'=>$k,'nama'=>'Kamar','fasilitas_json'=>'[]','kapasitas'=>1,'harga_bulanan'=>1000000,'deposit'=>200000]);
        $b=app(BookingService::class)->create($people['penyewa'],['roomTypeId'=>$r,'startDate'=>$startDate??now('Asia/Jakarta')->toDateString(),'requestKey'=>(string)Str::uuid()]);app(BookingService::class)->respond($people['pemilik'],$b->id,'accept','',1);
        $bill=DB::table('tagihan')->first();$a=DB::table('percobaan_pembayaran')->insertGetId(['tagihan_id'=>$bill->id,'order_id'=>'PAYTEST','idempotency_key'=>(string)Str::uuid(),'nominal'=>1200000,'status'=>'pending','expires_at'=>now()->addHours(24),'needs_reconciliation'=>false]);
        app(PaymentService::class)->apply($a,['order_id'=>'PAYTEST','gross_amount'=>'1200000.00','transaction_status'=>'settlement','transaction_id'=>'TXTEST']);
        $this->postJson('/api/auth/login',['identifier'=>$people['admin']->email,'password'=>'password123'])->assertOk();$this->withCookie(config('session.cookie'),session()->getId());
        return [$people,$b,$a,$r];
    }
    public function test_manual_payout_requires_proof_excludes_deposit_and_cannot_exceed_remaining_entitlement():void
    {
        [$people,$b,$a]=$this->prepare();$this->postJson('/api/payouts',['attemptId'=>$a,'amount'=>950000,'reference'=>'BANKREF'])->assertUnprocessable();
        $this->post('/api/payouts',['attemptId'=>$a,'amount'=>1000000,'reference'=>'BANKREF','proof'=>UploadedFile::fake()->image('proof.jpg')],['Accept'=>'application/json'])->assertUnprocessable();
        $this->post('/api/payouts',['attemptId'=>$a,'amount'=>950000,'reference'=>'BANKREF','proof'=>UploadedFile::fake()->image('proof.jpg')],['Accept'=>'application/json'])->assertOk();
        $this->post('/api/payouts',['attemptId'=>$a,'amount'=>1,'reference'=>'SECOND','proof'=>UploadedFile::fake()->image('proof.jpg')],['Accept'=>'application/json'])->assertUnprocessable();
        $this->assertSame(950000,(int)DB::table('pencairan')->sum('nominal'));$this->assertSame((int)DB::table('buku_besar')->sum('debit'),(int)DB::table('buku_besar')->sum('kredit'));
    }
    public function test_scheduled_payment_becomes_payable_only_after_lease_activates():void
    {
        $beforeStart=now('Asia/Jakarta')->setTime(23,59);
        $start=$beforeStart->copy()->addMinute();
        $this->travelTo($beforeStart);
        [,, $attempt]=$this->prepare($start->toDateString());
        $submit=fn()=> $this->post('/api/payouts',['attemptId'=>$attempt,'amount'=>200000,'reference'=>'ACTIVE','proof'=>UploadedFile::fake()->image('proof.jpg')],['Accept'=>'application/json']);
        $this->getJson('/api/bootstrap')->assertJsonPath('transactions.0.payoutAvailable',0);
        $submit()->assertUnprocessable();
        $this->assertDatabaseCount('pencairan',0);

        $this->travelTo($start);
        app(MaintenanceService::class)->run();
        $this->getJson('/api/bootstrap')->assertJsonPath('transactions.0.payoutAvailable',950000);
        $submit()->assertOk();
        $this->getJson('/api/bootstrap')->assertJsonPath('transactions.0.payoutAvailable',750000);
    }
    public function test_gateway_refund_keeps_housing_and_records_immutable_balanced_corrections():void
    {
        [$people,$b,$a,$r]=$this->prepare();$initial=DB::table('buku_besar')->get()->keyBy('id');
        $refund=['order_id'=>'PAYTEST','gross_amount'=>'1200000.00','transaction_status'=>'refund','transaction_id'=>'TXTEST'];app(PaymentService::class)->apply($a,$refund);app(PaymentService::class)->apply($a,$refund);
        $this->assertDatabaseHas('sewa',['pemesanan_id'=>$b->id,'status'=>'aktif']);$this->assertSame(0,(int)app(BookingService::class)->availability($r)->tersedia);
        foreach($initial as$row)$this->assertDatabaseHas('buku_besar',(array)$row);
        $this->assertSame((int)DB::table('buku_besar')->sum('debit'),(int)DB::table('buku_besar')->sum('kredit'));
        $this->assertSame(1200000,(int)DB::table('buku_besar')->where('akun','refund_dibayar')->sum('debit'));$this->assertDatabaseHas('tagihan',['status'=>'dipersengketakan']);
        $this->post('/api/payouts',['attemptId'=>$a,'amount'=>100,'reference'=>'AFTERREFUND','proof'=>UploadedFile::fake()->image('proof.jpg')],['Accept'=>'application/json'])->assertUnprocessable();
    }
    public function test_deposit_completion_is_separate_from_decision_and_zero_refund_does_not_fabricate_transfer():void
    {
        [$people,$b,$a]=$this->prepare();$s=DB::table('sewa')->first();DB::table('sewa')->where('id',$s->id)->update(['status'=>'selesai','tanggal_keluar_aktual'=>now('Asia/Jakarta')->toDateString()]);
        app(LeaseService::class)->deposit($people['pemilik'],$b->id,['refund'=>0,'deduction'=>200000,'reason'=>'Seluruh deposit untuk kerusakan yang disepakati']);
        $this->assertDatabaseHas('pengembalian_deposit',['status'=>'selesai_tanpa_transfer','transferred_at'=>null]);
        $this->assertSame(200000,(int)DB::table('buku_besar')->where('akun','deposit_titipan')->sum('debit'));$this->assertSame((int)DB::table('buku_besar')->sum('debit'),(int)DB::table('buku_besar')->sum('kredit'));
    }
}
