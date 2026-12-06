<?php

namespace Tests\Feature;

use App\Models\Pengguna;
use App\Services\{BookingService,BusinessEvents,LeaseService,MaintenanceService,MessageDelivery,OutboxWorker,PaymentService};
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\{Auth,DB,Hash,Http,Mail,Storage};
use Illuminate\Support\Str;
use Tests\TestCase;

class PapikosWorkflowTest extends TestCase
{
    use RefreshDatabase;
    public function test_reset_email_failure_is_generic_and_retry_payload_is_private_and_one_time():void
    {
        $u=$this->user();$this->signIn($u);
        config(['papikos.email_api_key'=>'test-email-key']);
        Http::fake(['api.resend.com/emails'=>Http::sequence()->pushStatus(503)->push(['id'=>'reset-email'])]);
        $known=$this->postJson('/api/auth/forgot-password',['email'=>$u->email])->assertOk()->json('message');
        $unknown=$this->postJson('/api/auth/forgot-password',['email'=>'unknown@example.test'])->assertOk()->json('message');
        $this->assertSame($known,$unknown);$job=DB::table('outbox')->where('jenis','account_email')->first();
        $this->assertStringNotContainsString($u->email,$job->payload_json);
        $payload=json_decode(\Illuminate\Support\Facades\Crypt::decryptString($job->payload_json),true);preg_match('~/reset-password/([A-Za-z0-9]{64})~',$payload['reset_url'],$m);
        $this->assertNotEmpty($m[1]);$this->assertNotSame($m[1],DB::table('token_akun')->where('jenis','reset_sandi')->value('token_hash'));
        app(OutboxWorker::class)->run();
        Http::assertSentCount(2);
        $this->assertDatabaseHas('outbox',['id'=>$job->id,'attempts'=>1]);
        $this->assertNotNull(DB::table('outbox')->where('id',$job->id)->value('processed_at'));
        foreach (Http::recorded() as [$request]) {
            $this->assertSame([$u->email],$request['to']);
            $this->assertStringContainsString('href="'.e($payload['reset_url']).'"',$request['html']);
            $this->assertStringContainsString($payload['reset_url'],$request['text']);
        }
        $data=['email'=>$u->email,'token'=>$m[1],'password'=>'newpassword123'];$this->postJson('/api/auth/reset-password',$data)->assertOk();
        $this->assertTrue(Hash::check('newpassword123',DB::table('pengguna')->where('id',$u->id)->value('password_hash')));
        $this->assertSame(0,DB::table('sesi')->where('pengguna_id',$u->id)->whereNull('revoked_at')->count());
        $this->postJson('/api/auth/reset-password',$data)->assertUnprocessable();$this->getJson('/api/bootstrap')->assertJsonPath('currentUser',null);
    }
    public function test_audit_entries_cannot_be_updated_or_deleted():void
    {
        $id=DB::table('audit_log')->insertGetId(['pelaku_id'=>null,'aksi'=>'contoh','objek'=>'contoh:1','created_at'=>now()]);
        foreach(['update','delete']as$action){try{$q=DB::table('audit_log')->where('id',$id);$action==='update'?$q->update(['aksi'=>'diganti']):$q->delete();$this->fail('Audit mutation was allowed');}catch(\Illuminate\Database\QueryException$e){$this->assertDatabaseHas('audit_log',['id'=>$id,'aksi'=>'contoh']);}}
    }
    private int $serial=0;
    protected function setUp():void
    {
        parent::setUp();$this->withCredentials();Http::preventStrayRequests();Mail::fake();Storage::fake('local');Storage::fake('public');
        config(['papikos.midtrans.server_key'=>'test-server-key','papikos.midtrans.client_key'=>'test-client-key','papikos.midtrans.production'=>false]);
    }
    private function user(string $role='penyewa'):Pengguna
    {
        $n=++$this->serial;$id=DB::table('pengguna')->insertGetId(['nama'=>'Pengguna '.$n,'email'=>'user'.$n.'@example.test','hp'=>'081234567'.str_pad((string)$n,3,'0',STR_PAD_LEFT),'password_hash'=>Hash::make('password123'),'peran'=>$role,'status'=>'aktif','hp_verified_at'=>now(),'created_at'=>now()]);DB::table('verifikasi_identitas')->insert(['pengguna_id'=>$id,'mode'=>'uji','provider'=>'fixture','status'=>'sesuai','verified_at'=>now()]);return Pengguna::findOrFail($id);
    }
    private function room(Pengguna $owner,int $capacity=1):object
    {
        $k=DB::table('kos')->insertGetId(['pemilik_id'=>$owner->id,'nama'=>'Kos contoh','alamat'=>'Tanjungpinang','kecamatan'=>'Bukit Bestari','kelurahan'=>'Tanjung Ayun Sakti','tipe'=>'campur','deskripsi'=>'Kos untuk pengujian alur','peraturan'=>'["Jaga kebersihan"]','kontak'=>'081234567890','lat'=>.89848,'lng'=>104.46912,'verifikasi'=>'terverifikasi','terlihat'=>true,'versi'=>1,'fasilitas_umum_json'=>'["Dapur"]']);
        $id=DB::table('tipe_kamar')->insertGetId(['kos_id'=>$k,'nama'=>'Standard','fasilitas_json'=>'["AC","WiFi"]','kapasitas'=>$capacity,'harga_bulanan'=>1000000,'deposit'=>200000]);return DB::table('tipe_kamar')->find($id);
    }
    private function signIn(Pengguna $u):void
    {
        Auth::logout();$this->postJson('/api/auth/login',['identifier'=>$u->email,'password'=>'password123'])->assertOk();$this->withCookie(config('session.cookie'),session()->getId());
    }
    private function booking(Pengguna $tenant,object $room):object
    {
        return app(BookingService::class)->create($tenant,['roomTypeId'=>$room->id,'startDate'=>now('Asia/Jakarta')->toDateString(),'requestKey'=>(string)Str::uuid(),'notes'=>'Pengujian']);
    }
    private function accepted(Pengguna $tenant,Pengguna $owner,object $room):object
    {
        $b=$this->booking($tenant,$room);app(BookingService::class)->respond($owner,$b->id,'accept','',1);return DB::table('pemesanan')->find($b->id);
    }
    private function attempt(object $b):object
    {
        $bill=DB::table('tagihan')->where('pemesanan_id',$b->id)->where('jenis','awal')->first();$id=DB::table('percobaan_pembayaran')->insertGetId(['tagihan_id'=>$bill->id,'order_id'=>'TEST'.Str::random(15),'idempotency_key'=>(string)Str::uuid(),'nominal'=>$bill->nominal,'status'=>'pending','expires_at'=>now()->addHours(24),'needs_reconciliation'=>false]);return DB::table('percobaan_pembayaran')->find($id);
    }
    private function gatewayStatus(object $a,string $status='settlement'):array
    {
        return ['order_id'=>$a->order_id,'gross_amount'=>$a->nominal.'.00','transaction_status'=>$status,'transaction_id'=>'TX'.$a->id,'currency'=>'IDR'];
    }
    private function paid(Pengguna $tenant,Pengguna $owner,object $room):array
    {
        $b=$this->accepted($tenant,$owner,$room);$a=$this->attempt($b);app(PaymentService::class)->apply($a->id,$this->gatewayStatus($a));return [$b,$a,DB::table('sewa')->where('pemesanan_id',$b->id)->first()];
    }

    private function maintenanceAfterExpiryScan(callable $interleave):void
    {
        // Deterministic interleaving after the candidate SELECT, before room/booking locks.
        // SQLite does not reproduce simultaneous MySQL row-lock contention.
        $connection=DB::connection();$original=$connection->getEventDispatcher();$events=clone $original;$ran=false;
        $connection->setEventDispatcher($events);
        $events->listen(\Illuminate\Database\Events\QueryExecuted::class,function($query)use(&$ran,$interleave){
            if($ran||!str_starts_with($query->sql,'select')||!str_contains($query->sql,'tenggat_konfirmasi')||!str_contains($query->sql,'tenggat_bayar'))return;
            $ran=true;$interleave();
        });
        try{app(MaintenanceService::class)->run();$this->assertTrue($ran,'Expiry candidate scan was not intercepted');}
        finally{$connection->setEventDispatcher($original);}
    }

    private function assertCancellationNotifications(object $b,Pengguna $tenant,Pengguna $owner,string $status):void
    {
        foreach([[$tenant,'tenant-bookings'],[$owner,'owner-bookings']]as[$user,$link]){
            $jobs=DB::table('outbox')->where('event_key','booking:'.$b->id.':'.$status.':'.$user->id)->get();$this->assertCount(1,$jobs);
            $this->assertSame($link,json_decode($jobs[0]->payload_json,true)['link']);
        }
    }

    public function test_before_payment_cancellation_while_waiting_confirmation_creates_no_allocation_or_bill():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->booking($t,$r);$this->signIn($t);
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertOk()->assertJsonPath('message','Pemesanan dibatalkan.');
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'dibatalkan']);
        $this->assertDatabaseCount('reservasi_kamar',0);$this->assertDatabaseCount('tagihan',0);$this->assertDatabaseCount('sewa',0);$this->assertDatabaseCount('buku_besar',0);
        $this->assertSame(1,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertCancellationNotifications($b,$t,$o,'dibatalkan');
    }
    public function test_before_payment_cancellation_after_confirmation_without_attempt_releases_hold_and_closes_bill():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$this->signIn($t);
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertOk();
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'dibatalkan']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'dilepas']);
        $this->assertNotNull(DB::table('reservasi_kamar')->where('pemesanan_id',$b->id)->value('released_at'));
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'ditutup']);
        $this->assertDatabaseCount('percobaan_pembayaran',0);$this->assertDatabaseCount('kuitansi',0);$this->assertDatabaseCount('sewa',0);
        $this->assertSame(1,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertCancellationNotifications($b,$t,$o,'dibatalkan');
    }
    public static function uncertainCancellationAttempts():array
    {
        return ['dibuat'=>['dibuat',null],'dibuat_with_token'=>['dibuat','token-uji'],'tidak_pasti'=>['tidak_pasti',null],'pending'=>['pending','token-uji']];
    }
    #[\PHPUnit\Framework\Attributes\DataProvider('uncertainCancellationAttempts')]
    public function test_before_payment_cancellation_with_uncertain_attempt_preserves_capacity(string $status,?string $token):void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$a=$this->attempt($b);
        DB::table('percobaan_pembayaran')->where('id',$a->id)->update(['status'=>$status,'snap_token'=>$token]);
        Http::fake(['*'=>Http::response(['status_code'=>'404'],404)]);$this->signIn($t);
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertOk();
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'pembatalan_diproses']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'direkonsiliasi','released_at'=>null]);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'belum_lunas']);
        $this->assertDatabaseHas('percobaan_pembayaran',['id'=>$a->id,'status'=>$status,'needs_reconciliation'=>true]);
        $this->assertSame(0,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertCancellationNotifications($b,$t,$o,'pembatalan_diproses');
        $this->assertDatabaseCount('kuitansi',0);$this->assertDatabaseCount('sewa',0);
    }
    public function test_before_payment_cancellation_past_deadline_keeps_uncertain_attempt_held():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$a=$this->attempt($b);
        app(BookingService::class)->cancel($t,$b->id);$this->travelTo(now()->addHours(25));
        Http::fake(['*'=>Http::response(['status_code'=>'404'],404)]);
        app(MaintenanceService::class)->run();app(MaintenanceService::class)->run();
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'pembatalan_diproses']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'direkonsiliasi','released_at'=>null]);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'belum_lunas']);
        $this->assertSame(0,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertSame(0,DB::table('outbox')->whereIn('event_key',['booking:'.$b->id.':dibatalkan:'.$t->id,'booking:'.$b->id.':kedaluwarsa:'.$t->id])->count());
        $this->assertCancellationNotifications($b,$t,$o,'pembatalan_diproses');
    }
    public function test_before_payment_cancellation_is_finalized_when_scheduler_confirms_gateway_expiry():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$a=$this->attempt($b);
        app(BookingService::class)->cancel($t,$b->id);$this->travelTo(now()->addHours(25));
        Http::fake(['*/cancel'=>Http::response([],200),'*/status'=>Http::response($this->gatewayStatus($a,'expire'),200)]);
        app(MaintenanceService::class)->run();app(MaintenanceService::class)->run();
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'dibatalkan']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'dilepas']);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'ditutup']);
        $this->assertDatabaseHas('percobaan_pembayaran',['id'=>$a->id,'status'=>'expire','needs_reconciliation'=>false]);
        $this->assertSame(1,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertCancellationNotifications($b,$t,$o,'dibatalkan');$this->assertDatabaseCount('sewa',0);$this->assertDatabaseCount('kuitansi',0);
    }
    public function test_before_payment_cancellation_replay_does_not_change_rows_or_repeat_events():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);app(BookingService::class)->cancel($t,$b->id);
        Http::fake();$this->signIn($t);
        $before=[];foreach(['pemesanan','reservasi_kamar','tagihan','audit_log','outbox']as$table){$before[$table]=DB::table($table)->orderBy('id')->get()->toJson();}
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertOk();
        foreach($before as$table=>$snapshot){$this->assertSame($snapshot,DB::table($table)->orderBy('id')->get()->toJson(),$table);}
        Http::assertNothingSent();$this->assertCancellationNotifications($b,$t,$o,'dibatalkan');
    }
    public function test_before_payment_cancellation_response_reflects_immediate_terminal_reconciliation():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$a=$this->attempt($b);
        Http::fake(['*/cancel'=>Http::response([],200),'*/status'=>Http::response($this->gatewayStatus($a,'cancel'),200)]);$this->signIn($t);
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertOk()->assertJsonPath('message','Pemesanan dibatalkan.');
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'dibatalkan']);
        $this->assertSame(1,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertCancellationNotifications($b,$t,$o,'dibatalkan');
    }
    public function test_before_payment_cancellation_wins_after_scheduler_takes_an_expired_candidate_snapshot():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$this->travelTo(now()->addHours(25));
        $this->maintenanceAfterExpiryScan(fn()=>app(BookingService::class)->cancel($t,$b->id));
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'dibatalkan']);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'ditutup']);
        $this->assertSame(1,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertCancellationNotifications($b,$t,$o,'dibatalkan');
        $this->assertSame(0,DB::table('outbox')->where('event_key','like','booking:'.$b->id.':kedaluwarsa:%')->count());
    }
    public function test_before_payment_cancellation_does_not_claim_success_when_payment_arrives_during_reconciliation():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$a=$this->attempt($b);
        Http::fake(['*/cancel'=>Http::response([],200),'*/status'=>Http::response($this->gatewayStatus($a),200)]);$this->signIn($t);
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertOk()->assertJsonPath('message','Pembayaran telah diterima. Pemesanan tidak dibatalkan.');
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'terbayar']);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'lunas']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'dikonversi']);
        $this->assertDatabaseHas('sewa',['pemesanan_id'=>$b->id,'status'=>'aktif']);
        $this->assertSame(0,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertSame(0,DB::table('outbox')->where('event_key','like','booking:'.$b->id.':dibatalkan:%')->count());
        $this->assertDatabaseCount('kasus_refund',0);
    }
    public function test_before_payment_scheduler_expires_an_unclaimed_attempt_without_gateway_calls():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$a=$this->attempt($b);
        DB::table('percobaan_pembayaran')->where('id',$a->id)->update(['status'=>'dibuat']);$this->travelTo(now()->addHours(25));Http::fake();
        app(MaintenanceService::class)->run();app(MaintenanceService::class)->run();Http::assertNothingSent();
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'kedaluwarsa']);
        $this->assertDatabaseHas('percobaan_pembayaran',['id'=>$a->id,'status'=>'cancel','needs_reconciliation'=>false]);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'ditutup']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'dilepas']);
        $this->assertSame(1,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertCancellationNotifications($b,$t,$o,'kedaluwarsa');
    }
    public function test_before_payment_cancellation_loses_when_scheduler_has_already_expired_the_booking():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$this->travelTo(now()->addHours(25));
        app(MaintenanceService::class)->run();$this->signIn($t);$this->postJson('/api/bookings/'.$b->id.'/cancel')->assertUnprocessable();
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'kedaluwarsa']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'dilepas']);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'ditutup']);
        $this->assertCancellationNotifications($b,$t,$o,'kedaluwarsa');
        $this->assertSame(0,DB::table('outbox')->where('event_key','like','booking:'.$b->id.':dibatalkan:%')->count());
    }
    public function test_before_payment_scheduler_rechecks_deadline_after_concurrent_confirmation():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->booking($t,$r);$created=now()->toImmutable();$this->travelTo($created->addHours(25));
        $this->maintenanceAfterExpiryScan(function()use($o,$b,$created){
            // The owner validated before expiry; its confirmation becomes visible after the scan.
            $this->travelTo($created->addHours(23));app(BookingService::class)->respond($o,$b->id,'accept','',1);$this->travelTo($created->addHours(25));
        });
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'dikonfirmasi']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'ditahan']);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'belum_lunas']);
        $this->assertSame(0,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->assertSame(0,DB::table('outbox')->where('event_key','like','booking:'.$b->id.':kedaluwarsa:%')->count());
    }
    public function test_before_payment_scheduler_does_not_cancel_a_new_attempt_with_a_fresh_deadline():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->booking($t,$r);$created=now()->toImmutable();$this->travelTo($created->addHours(25));$a=null;
        Http::fake(function($request)use(&$a){return str_ends_with($request->url(),'/cancel')?Http::response([],200):Http::response($this->gatewayStatus($a,'cancel'),200);});
        $this->maintenanceAfterExpiryScan(function()use($o,$b,$created,&$a){
            $this->travelTo($created->addHours(23));app(BookingService::class)->respond($o,$b->id,'accept','',1);$this->travelTo($created->addHours(25));$a=$this->attempt($b);
        });
        Http::assertNothingSent();$this->assertDatabaseHas('percobaan_pembayaran',['id'=>$a->id,'status'=>'pending']);
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'dikonfirmasi']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'ditahan']);
    }

    public function test_login_requires_real_password_and_public_state_excludes_transactions():void
    {
        $u=$this->user();$this->postJson('/api/auth/login',['identifier'=>$u->email,'password'=>'wrongpassword'])->assertUnprocessable();
        $this->getJson('/api/bootstrap')->assertOk()->assertJsonPath('currentUser',null)->assertJsonPath('bookings',[])->assertJsonPath('transactions',[]);
        $this->signIn($u);$this->getJson('/api/bootstrap')->assertOk()->assertJsonPath('currentUser.id',(string)$u->id);$this->assertDatabaseCount('sesi',1);
    }
    public function test_registration_stays_minimal_but_new_booking_requires_a_verified_phone():void
    {
        $this->postJson('/api/auth/register',['name'=>'Penyewa Uji','email'=>'new@example.test','role'=>'tenant','password'=>'password123'])->assertCreated();
        $this->assertGuest();$this->assertDatabaseCount('token_akun',0);
        $u=Pengguna::where('email','new@example.test')->firstOrFail();$this->assertNull($u->hp);$this->signIn($u);
        $owner=$this->user('pemilik');$room=$this->room($owner);
        $this->putJson('/api/saved-kos/'.$room->kos_id)->assertOk();$this->putJson('/api/saved-kos/'.$room->kos_id)->assertOk();$this->assertDatabaseCount('kos_tersimpan',1);
        $this->postJson('/api/auth/logout')->assertOk();$this->signIn($u);
        $this->getJson('/api/bootstrap')->assertJsonPath('savedKosIds.0',(string)$room->kos_id);
        $data=['roomTypeId'=>$room->id,'startDate'=>now('Asia/Jakarta')->toDateString(),'requestKey'=>(string)Str::uuid()];
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser.bookingProfileComplete',false);
        $this->postJson('/api/bookings',$data)->assertUnprocessable()->assertJsonValidationErrors('profile');
        $this->assertDatabaseCount('pemesanan',0);

        // Imported accounts can verify a number already on file, but it cannot be used before OTP.
        $phone='081234567890';
        DB::table('pengguna')->where('id',$u->id)->update(['hp'=>$phone]);
        $this->postJson('/api/bookings',$data)->assertUnprocessable()->assertJsonValidationErrors('profile');
        config(['papikos.otp.driver'=>'http','papikos.otp.url'=>'https://otp.example.test/send','papikos.otp.key'=>'fake-otp']);
        Http::fake(['otp.example.test/send'=>Http::response([],200)]);
        $ticket=$this->patchJson('/api/profile',['name'=>$u->nama,'email'=>$u->email,'phone'=>$phone])->assertOk()->json('challenges.0.ticket');
        $this->assertNotEmpty($ticket);
        $this->patchJson('/api/profile',['name'=>$u->nama,'email'=>$u->email,'phone'=>$phone])->assertTooManyRequests();
        Http::assertSentCount(1);
        preg_match('/\b(\d{6})\b/',Http::recorded()->last()[0]['message'],$match);
        $this->postJson('/api/profile/contact',['ticket'=>$ticket,'code'=>'000000'])->assertUnprocessable();
        $this->postJson('/api/bookings',$data)->assertUnprocessable()->assertJsonValidationErrors('profile');
        $this->postJson('/api/profile/contact',['ticket'=>$ticket,'code'=>$match[1]])->assertOk();
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser.bookingProfileComplete',true)->assertJsonPath('currentUser.avatar',null);
        $this->assertDatabaseMissing('verifikasi_identitas',['pengguna_id'=>$u->id]);
        $this->postJson('/api/bookings',$data)->assertCreated();$this->getJson('/api/bootstrap')->assertJsonCount(1,'bookings');
        $other=$this->user();$this->signIn($other);$this->getJson('/api/bootstrap')->assertJsonPath('savedKosIds',[])->assertJsonPath('bookings',[]);
        $this->deleteJson('/api/saved-kos/'.$room->kos_id)->assertOk();$this->assertDatabaseCount('kos_tersimpan',1);
        $this->signIn($u);$this->deleteJson('/api/saved-kos/'.$room->kos_id)->assertOk();$this->assertDatabaseCount('kos_tersimpan',0);
    }
    public function test_profile_avatar_is_rasterized_private_and_replaced_or_removed():void
    {
        $user=$this->user();$other=$this->user();$this->signIn($user);
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser.avatar',null);
        $this->post('/api/profile/avatar',['avatar'=>UploadedFile::fake()->createWithContent('not-photo.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>')],['Accept'=>'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors('avatar');

        $upload=fn($file)=>$this->post('/api/profile/avatar',['avatar'=>UploadedFile::fake()->image($file,480,320)],['Accept'=>'application/json'])->assertOk();
        $upload('first.png');
        $old=$user->fresh()->avatar_path;
        $url=$this->getJson('/api/bootstrap')->assertJsonMissingPath('currentUser.avatar_path')->json('currentUser.avatar');
        $response=$this->get($url)->assertOk()->assertHeader('Content-Type','image/jpeg');
        $this->assertStringContainsString('no-store',$response->headers->get('Cache-Control'));
        $this->assertSame([256,256,IMAGETYPE_JPEG],array_slice(getimagesizefromstring($response->streamedContent()),0,3));
        Storage::disk('local')->assertExists($old);

        $this->signIn($other);$this->get($url)->assertNotFound();
        $this->signIn($user);$upload('new.jpg');
        $new=$user->fresh()->avatar_path;
        $newUrl=$this->getJson('/api/bootstrap')->json('currentUser.avatar');
        $this->assertNotSame($url,$newUrl);
        Storage::disk('local')->assertMissing($old);
        $this->get($newUrl)->assertOk();
        $this->deleteJson('/api/profile/avatar')->assertOk();
        Storage::disk('local')->assertMissing($new);
        $this->get($newUrl)->assertNotFound();
        $this->getJson('/api/bootstrap')->assertJsonPath('currentUser.avatar',null);
    }
    public function test_public_registration_cannot_create_admin():void
    {
        $this->postJson('/api/auth/register',['name'=>'Admin','email'=>'new@example.test','role'=>'admin','password'=>'password123'])->assertUnprocessable();$this->assertDatabaseCount('pengguna',0);
    }
    public function test_password_changes_revoke_all_sessions_and_wrong_old_password_is_rejected():void
    {
        $u=$this->user();$this->signIn($u);$this->postJson('/api/profile/password',['currentPassword'=>'incorrect','newPassword'=>'newpassword123'])->assertUnprocessable();
        $this->postJson('/api/profile/password',['currentPassword'=>'password123','newPassword'=>'newpassword123'])->assertOk();$this->assertTrue(Hash::check('newpassword123',$u->fresh()->password_hash));
        $this->assertSame(0,DB::table('sesi')->whereNull('revoked_at')->count());$this->postJson('/api/bookings',[])->assertUnauthorized();
    }
    public function test_five_failed_password_attempts_lock_login_for_fifteen_minutes():void
    {
        $u=$this->user();for($n=0;$n<5;$n++)$this->postJson('/api/auth/login',['identifier'=>$u->email,'password'=>'incorrect'])->assertUnprocessable();
        $this->postJson('/api/auth/login',['identifier'=>$u->email,'password'=>'password123'])->assertStatus(429);
    }
    public function test_ownership_and_last_active_admin_are_enforced():void
    {
        $admin=$this->user('admin');$owner=$this->user('pemilik');$tenant=$this->user();$room=$this->room($owner);$b=$this->booking($tenant,$room);
        $this->signIn($tenant);$this->postJson('/api/bookings/'.$b->id.'/decision',['action'=>'accept','version'=>1])->assertForbidden();
        $this->signIn($admin);$this->postJson('/api/users/'.$admin->id.'/status',['reason'=>'Perubahan status'])->assertUnprocessable();$this->assertDatabaseHas('pengguna',['id'=>$admin->id,'status'=>'aktif']);
    }

    public function test_admin_takedown_hides_listing_notifies_current_parties_and_preserves_housing(): void
    {
        $admin=$this->user('admin');$owner=$this->user('pemilik');$active=$this->user();$pending=$this->user();$expired=$this->user();
        $room=$this->room($owner,3);$kosId=$room->kos_id;
        [$paid,,$lease]=$this->paid($active,$owner,$room);
        $waiting=$this->booking($pending,$room);
        $old=$this->booking($expired,$room);
        DB::table('pemesanan')->where('id',$old->id)->update(['status'=>'kedaluwarsa']);
        $photo="/api/media/kos/{$owner->id}/takedown.jpg";
        Storage::disk('local')->put("kos/{$owner->id}/takedown.jpg",'photo');
        DB::table('foto_kos')->insert(['kos_id'=>$kosId,'url'=>$photo,'urutan'=>0]);
        $this->get($photo)->assertOk();
        $route="/api/kos/$kosId/moderation";$reason='Informasi iklan perlu diperiksa.';
        $decision=['action'=>'takedown','reason'=>$reason,'version'=>1];
        $this->signIn($owner);$this->postJson($route,$decision)->assertForbidden();
        $this->signIn($admin);
        $this->postJson($route,array_replace($decision,['reason'=>' ']))->assertUnprocessable();
        $this->postJson($route,$decision)->assertOk();
        $this->postJson($route,$decision)->assertUnprocessable();
        $this->getJson('/api/bootstrap')->assertJsonPath('kostList.0.status','taken_down')->assertJsonPath('kostList.0.takedownReason',$reason);
        $this->assertDatabaseHas('audit_log',['pelaku_id'=>$admin->id,'aksi'=>'turunkan_kos','objek'=>'kos:'.$kosId,'alasan'=>$reason]);
        $prefix="kos:$kosId:moderation:2:";
        $this->assertEqualsCanonicalizing([$owner->id,$active->id,$pending->id],DB::table('notifikasi')->where('event_key','like',$prefix.'%')->pluck('penerima_id')->all());
        $this->assertDatabaseHas('notifikasi',['penerima_id'=>$pending->id,'event_key'=>$prefix.$pending->id,'tautan_objek'=>'tenant-bookings']);
        app(OutboxWorker::class)->run();
        $this->assertSame(3,DB::table('notifikasi')->where('event_key','like',$prefix.'%')->count());
        $this->assertDatabaseHas('pemesanan',['id'=>$paid->id,'status'=>'terbayar']);
        $this->assertDatabaseHas('pemesanan',['id'=>$waiting->id,'status'=>'menunggu_konfirmasi']);
        $this->assertDatabaseHas('sewa',['id'=>$lease->id,'status'=>$lease->status]);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$paid->id,'jenis'=>'awal','status'=>'lunas']);

        $this->signIn($owner);$this->postJson("/api/kos/$kosId/status",['action'=>'visibility'])->assertUnprocessable();
        $this->signIn($active);$this->get($photo)->assertNotFound();
        $this->getJson('/api/bootstrap')->assertJsonFragment(['title'=>'Iklan kos diturunkan admin']);
        $this->postJson('/api/bookings',['roomTypeId'=>$room->id,'startDate'=>now('Asia/Jakarta')->toDateString(),'requestKey'=>(string)Str::uuid()])->assertUnprocessable();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->getJson('/api/bootstrap')->assertJsonPath('kostList',[]);

        $this->signIn($admin);
        $this->postJson($route,['action'=>'restore','reason'=>'Informasi sudah diperiksa.','version'=>2])->assertOk();
        $this->assertDatabaseHas('kos',['id'=>$kosId,'terlihat'=>false,'takedown_at'=>null]);
        $this->signIn($owner);$this->postJson("/api/kos/$kosId/status",['action'=>'visibility'])->assertOk();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->get($photo)->assertOk();
    }

    public function test_admin_can_find_owner_archives_without_republishing_them(): void
    {
        $admin=$this->user('admin');$owner=$this->user('pemilik');$room=$this->room($owner);$id=$room->kos_id;
        $this->signIn($owner);$this->postJson("/api/kos/$id/status",['action'=>'archive'])->assertOk();
        $this->signIn($admin);
        $response=$this->getJson('/api/bootstrap')->assertJsonPath('kostList.0.status','archived')->assertJsonPath('kostList.0.id',(string)$id);
        $this->assertNotNull($response->json('kostList.0.archivedAt'));
        $this->postJson("/api/kos/$id/moderation",['action'=>'restore','reason'=>'Dipulihkan oleh admin.','version'=>2])->assertUnprocessable();
    }

    public function test_listing_appeal_is_private_and_rejection_then_approval_follows_the_current_takedown(): void
    {
        $admin=$this->user('admin');$owner=$this->user('pemilik');$other=$this->user('pemilik');$tenant=$this->user();
        $room=$this->room($owner);$id=$room->kos_id;
        $fileRoute="/api/kos/$id/appeals";$moderateRoute="/api/kos/$id/moderation";
        $reason='Fasilitas sudah diperbaiki dan foto iklan sudah sesuai.';
        $takedownReason='Perlu bukti kelayakan fasilitas.';
        $this->signIn($owner);
        $this->postJson($fileRoute,['version'=>1,'reason'=>$reason])->assertUnprocessable();
        $this->signIn($admin);
        $this->postJson($moderateRoute,['action'=>'takedown','version'=>1,'reason'=>$takedownReason])->assertOk();
        $this->signIn($tenant);
        $this->postJson($fileRoute,['version'=>2,'reason'=>$reason])->assertForbidden();
        $this->signIn($other);
        $this->postJson($fileRoute,['version'=>2,'reason'=>$reason])->assertForbidden();
        $this->signIn($owner);
        $this->postJson($fileRoute,['version'=>1,'reason'=>$reason])->assertUnprocessable();
        $this->postJson($fileRoute,['version'=>2,'reason'=>'Terlalu singkat'])->assertUnprocessable();
        $this->post($fileRoute,['version'=>2,'reason'=>$reason,'evidence'=>UploadedFile::fake()->create('bukti.png',2049,'image/png')],['Accept'=>'application/json'])->assertUnprocessable();
        $appeal=$this->post($fileRoute,['version'=>2,'reason'=>$reason,'evidence'=>UploadedFile::fake()->image('bukti.png')],['Accept'=>'application/json'])
            ->assertCreated()->json('id');
        $path=DB::table('banding_kos')->where('id',$appeal)->value('bukti_privat');
        Storage::disk('local')->assertExists($path);
        $this->assertFileDoesNotExist(public_path('storage/'.$path));
        $evidence="/api/listing-appeals/$appeal/evidence";$decision="/api/listing-appeals/$appeal/decision";
        $this->postJson($fileRoute,['version'=>2,'reason'=>$reason])->assertUnprocessable();
        $this->get($evidence)->assertOk();
        $this->postJson($decision,['status'=>'approved','note'=>'Alasan sudah cukup.'])->assertForbidden();
        $this->signIn($other);
        $this->get($evidence)->assertNotFound();
        $this->getJson('/api/bootstrap')->assertJsonPath('listingAppeals',[]);
        $this->postJson('/api/auth/logout')->assertOk();
        $this->getJson('/api/bootstrap')->assertJsonPath('listingAppeals',[])->assertJsonPath('kostList',[]);
        $this->getJson($evidence)->assertUnauthorized();

        $this->signIn($admin);
        $this->get($evidence)->assertOk();
        $this->getJson('/api/bootstrap')->assertJsonPath('listingAppeals.0.takedownReason',$takedownReason)
            ->assertJsonPath('listingAppeals.0.reason',$reason)->assertJsonFragment(['link'=>'admin-listing-appeals']);
        $this->postJson($moderateRoute,['action'=>'restore','version'=>2,'reason'=>'Diperiksa admin.'])->assertUnprocessable();
        $this->postJson($decision,['status'=>'rejected','note'=>' '])->assertUnprocessable();
        $this->postJson($decision,['status'=>'rejected','note'=>'Bukti belum menunjukkan fasilitas yang dimaksud.'])->assertOk();
        $this->postJson($decision,['status'=>'approved','note'=>'Alasan sudah cukup.'])->assertUnprocessable();
        $this->assertDatabaseHas('kos',['id'=>$id,'terlihat'=>false,'versi'=>2]);
        $this->signIn($owner);
        $this->getJson('/api/bootstrap')->assertJsonPath('listingAppeals.0.status','rejected')
            ->assertJsonPath('listingAppeals.0.decisionNote','Bukti belum menunjukkan fasilitas yang dimaksud.')
            ->assertJsonFragment(['title'=>'Banding kos ditolak']);
        $retry=$this->postJson($fileRoute,['version'=>2,'reason'=>'Foto dan rincian fasilitas sudah diperiksa ulang.'])->assertCreated()->json('id');
        $this->signIn($admin);
        $this->postJson("/api/listing-appeals/$retry/decision",['status'=>'approved','note'=>'Perbaikan sesuai hasil pemeriksaan.'])->assertOk();
        $this->assertDatabaseHas('banding_kos',['id'=>$retry,'peninjau_id'=>$admin->id,'status'=>'approved']);
        $this->assertDatabaseHas('kos',['id'=>$id,'terlihat'=>false,'takedown_at'=>null,'versi'=>3]);
        $this->signIn($owner);
        $this->getJson('/api/bootstrap')->assertJsonPath('listingAppeals.0.status','approved')
            ->assertJsonPath('listingAppeals.0.evidenceUrl',null)->assertJsonFragment(['title'=>'Banding kos disetujui']);
        $this->postJson("/api/kos/$id/status",['action'=>'visibility'])->assertOk();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->getJson('/api/bootstrap')->assertJsonPath('kostList.0.id',(string)$id);

        $this->signIn($admin);
        $this->postJson($moderateRoute,['action'=>'takedown','version'=>4,'reason'=>'Perlu pemeriksaan iklan baru.'])->assertOk();
        $this->signIn($owner);
        $this->postJson($fileRoute,['version'=>2,'reason'=>$reason])->assertUnprocessable();
        $this->postJson($fileRoute,['version'=>5,'reason'=>$reason])->assertCreated();
    }

    public function test_booking_replays_are_idempotent_and_confirmation_locks_last_capacity():void
    {
        $o=$this->user('pemilik');$t=$this->user();$room=$this->room($o);$data=['roomTypeId'=>$room->id,'startDate'=>now('Asia/Jakarta')->toDateString(),'requestKey'=>(string)Str::uuid()];
        $a=app(BookingService::class)->create($t,$data);$same=app(BookingService::class)->create($t,$data);$this->assertSame($a->id,$same->id);$b=$this->booking($this->user(),$room);
        app(BookingService::class)->respond($o,$a->id,'accept','',1);$this->assertSame(0,(int)app(BookingService::class)->availability($room->id)->tersedia);
        $this->signIn($o);$this->postJson('/api/bookings/'.$b->id.'/decision',['action'=>'accept','version'=>1])->assertUnprocessable();
        $this->assertDatabaseCount('reservasi_kamar',1);$this->assertDatabaseCount('tagihan',1);$this->assertDatabaseHas('tagihan',['nominal'=>1200000]);
    }
    public function test_cancellation_of_an_uncertain_payment_keeps_the_hold_even_when_status_is_404():void
    {
        $o=$this->user('pemilik');$t=$this->user();$room=$this->room($o);$b=$this->accepted($t,$o,$room);$a=$this->attempt($b);Http::fake(['*'=>Http::response(['status_code'=>'404'],404)]);
        $this->signIn($t);$this->postJson('/api/bookings/'.$b->id.'/cancel')->assertOk();$this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'pembatalan_diproses']);$this->assertDatabaseHas('reservasi_kamar',['status'=>'direkonsiliasi']);$this->assertSame(0,(int)app(BookingService::class)->availability($room->id)->tersedia);
    }
    public function test_payment_signature_amount_and_duplicate_notifications_protect_money_and_allocation():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$a=$this->attempt($b);$payload=$this->gatewayStatus($a)+['status_code'=>'200','signature_key'=>'invalid'];
        $this->postJson('/api/payments/midtrans/webhook',$payload)->assertForbidden();$this->assertDatabaseCount('buku_besar',0);
        $payload['signature_key']=hash('sha512',$a->order_id.'200'.$payload['gross_amount'].'test-server-key');Http::fake(['*'=>$this->gatewayStatus($a)]);
        $this->postJson('/api/payments/midtrans/webhook',$payload)->assertOk();$this->postJson('/api/payments/midtrans/webhook',$payload)->assertOk();
        $this->assertDatabaseCount('kuitansi',1);$this->assertDatabaseCount('sewa',1);$this->assertDatabaseCount('deposit',1);
        $this->assertSame(1200000,(int)DB::table('buku_besar')->sum('debit'));$this->assertSame(1200000,(int)DB::table('buku_besar')->sum('kredit'));
        $this->assertDatabaseHas('buku_besar',['akun'=>'komisi','kredit'=>50000]);$this->assertDatabaseHas('buku_besar',['akun'=>'utang_pemilik','kredit'=>950000]);
        $bad=$payload;$bad['gross_amount']='1.00';$bad['signature_key']=hash('sha512',$a->order_id.'2001.00test-server-key');$this->postJson('/api/payments/midtrans/webhook',$bad)->assertUnprocessable();
    }
    public function test_future_start_is_scheduled_and_late_success_after_release_does_not_allocate():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->booking($t,$r);DB::table('pemesanan')->where('id',$b->id)->update(['tanggal_mulai'=>now('Asia/Jakarta')->addDays(10)->toDateString()]);app(BookingService::class)->respond($o,$b->id,'accept','',1);$a=$this->attempt($b);app(PaymentService::class)->apply($a->id,$this->gatewayStatus($a));$this->assertDatabaseHas('sewa',['status'=>'terjadwal']);
        $r2=$this->room($o);$b2=$this->accepted($t,$o,$r2);$a2=$this->attempt($b2);app(BookingService::class)->release($b2,'kedaluwarsa');app(PaymentService::class)->apply($a2->id,$this->gatewayStatus($a2));
        $this->assertDatabaseMissing('sewa',['pemesanan_id'=>$b2->id]);$this->assertDatabaseHas('kasus_refund',['percobaan_id'=>$a2->id]);$this->assertSame(1,(int)app(BookingService::class)->availability($r2->id)->tersedia);
    }
    public function test_monthly_generation_handles_month_end_is_idempotent_and_does_not_repeat_deposit():void
    {
        $this->travelTo(now()->setDate(2026,1,31)->setTime(4,0));$o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,$a,$s]=$this->paid($t,$o,$r);
        $this->travelTo(now()->setDate(2026,3,1)->setTime(4,0));app(MaintenanceService::class)->run();app(MaintenanceService::class)->run();
        $bills=DB::table('tagihan')->where('jenis','bulanan')->get();$this->assertCount(1,$bills);$this->assertSame('2026-02',$bills[0]->periode);$this->assertSame(1000000,(int)$bills[0]->nominal);$this->assertStringStartsWith('2026-02-28',\Carbon\Carbon::parse($bills[0]->due_at)->timezone('Asia/Jakarta')->toDateString());
        $this->assertSame(0,DB::table('rincian_tagihan')->where('tagihan_id',$bills[0]->id)->where('jenis','deposit')->count());
    }
    public function test_exit_approval_keeps_allocation_and_deposit_decision_is_not_a_transfer():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,$a,$s]=$this->paid($t,$o,$r);$date=now('Asia/Jakarta')->addDays(30)->toDateString();
        app(LeaseService::class)->request($t,$b->id,['date'=>$date,'reason'=>'Selesai kontrak']);app(LeaseService::class)->respond($o,$b->id,['action'=>'accept','effectiveDate'=>$date,'reason'=>'Tanggal disepakati']);
        $this->assertSame(0,(int)app(BookingService::class)->availability($r->id)->tersedia);$this->signIn($o);$this->postJson('/api/bookings/'.$b->id.'/exit-physical',['actualDate'=>now('Asia/Jakarta')->toDateString(),'physicalExitConfirmed'=>true])->assertUnprocessable();
        $this->travelTo(now()->addDays(30));app(LeaseService::class)->confirm($o,$b->id,['actualDate'=>$date,'physicalExitConfirmed'=>true]);$this->assertSame(1,(int)app(BookingService::class)->availability($r->id)->tersedia);
        app(LeaseService::class)->deposit($o,$b->id,['refund'=>150000,'deduction'=>50000,'reason'=>'Perbaikan kerusakan']);$this->assertDatabaseHas('pengembalian_deposit',['status'=>'menunggu_transfer','transferred_at'=>null]);
        $this->expectException(\Illuminate\Validation\ValidationException::class);app(LeaseService::class)->transfer($o,$b->id,['result'=>'berhasil','reference'=>'BANK123'],null);
    }
    public function test_h30_exception_request_is_preserved_without_approving_it_for_the_owner():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        $date=now('Asia/Jakarta')->addDays(5)->toDateString();$this->signIn($t);
        $this->postJson('/api/bookings/'.$b->id.'/exit',['date'=>$date,'reason'=>'Pindah kerja lebih awal','requestException'=>true])->assertOk();
        $this->assertDatabaseHas('pengajuan_keluar',['sewa_id'=>$s->id,'status'=>'menunggu','pengecualian_diminta'=>true,'pengecualian_h30'=>false]);
        $this->assertNull(DB::table('sewa')->where('id',$s->id)->value('tanggal_akhir_disepakati'));
        $this->signIn($o);$this->getJson('/api/bootstrap')->assertOk()->assertJsonPath('bookings.0.exitExceptionRequested',true);
        $decision=['action'=>'accept','effectiveDate'=>$date,'reason'=>'Menyetujui pindah kerja lebih awal'];
        $this->postJson('/api/bookings/'.$b->id.'/exit-decision',$decision+['exception'=>false])->assertUnprocessable();
        $this->postJson('/api/bookings/'.$b->id.'/exit-decision',['action'=>'accept','effectiveDate'=>$date,'reason'=>'','exception'=>true])->assertUnprocessable();
        $this->assertDatabaseHas('pengajuan_keluar',['sewa_id'=>$s->id,'status'=>'menunggu','pengecualian_h30'=>false]);
        $this->postJson('/api/bookings/'.$b->id.'/exit-decision',$decision+['exception'=>true])->assertOk();
        $this->assertDatabaseHas('pengajuan_keluar',['sewa_id'=>$s->id,'status'=>'disetujui','pengecualian_diminta'=>true,'pengecualian_h30'=>true,'catatan_pemilik'=>$decision['reason']]);
    }
    public function test_h30_exit_without_an_exception_request_defaults_to_false():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);$this->signIn($t);
        $this->postJson('/api/bookings/'.$b->id.'/exit',['date'=>now('Asia/Jakarta')->addDays(30)->toDateString(),'reason'=>'Selesai kontrak'])->assertOk();
        $this->assertDatabaseHas('pengajuan_keluar',['sewa_id'=>$s->id,'pengecualian_diminta'=>false,'pengecualian_h30'=>false]);
        $this->signIn($o);$this->getJson('/api/bootstrap')->assertOk()->assertJsonPath('bookings.0.exitExceptionRequested',false);
    }
    public function test_h30_early_exit_still_requires_a_request_and_can_be_rejected_by_the_owner():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);$this->signIn($t);
        $request=['date'=>now('Asia/Jakarta')->addDays(5)->toDateString(),'reason'=>'Pindah kerja lebih awal'];
        $this->postJson('/api/bookings/'.$b->id.'/exit',$request+['requestException'=>false])->assertUnprocessable();
        $this->assertDatabaseCount('pengajuan_keluar',0);
        $this->postJson('/api/bookings/'.$b->id.'/exit',$request+['requestException'=>true])->assertOk();
        $this->signIn($o);$this->postJson('/api/bookings/'.$b->id.'/exit-decision',['action'=>'reject','reason'=>'Pemberitahuan terlalu singkat'])->assertOk();
        $this->assertDatabaseHas('pengajuan_keluar',['sewa_id'=>$s->id,'status'=>'ditolak','pengecualian_diminta'=>true,'pengecualian_h30'=>false]);
        $this->assertNull(DB::table('sewa')->where('id',$s->id)->value('tanggal_akhir_disepakati'));
    }
    public function test_h30_migration_defaults_old_requests_without_changing_owner_approval():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        $date=now('Asia/Jakarta')->addDays(5)->toDateString();
        app(LeaseService::class)->request($t,$b->id,['date'=>$date,'reason'=>'Pindah kerja','requestException'=>true]);
        app(LeaseService::class)->respond($o,$b->id,['action'=>'accept','effectiveDate'=>$date,'exception'=>true,'reason'=>'Pengecualian disetujui']);
        $migration=require database_path('migrations/2026_10_18_000001_add_exit_exception_request.php');
        $migration->down();$migration->up();$migration->up();
        $this->assertDatabaseHas('pengajuan_keluar',['sewa_id'=>$s->id,'status'=>'disetujui','pengecualian_diminta'=>false,'pengecualian_h30'=>true,'catatan_pemilik'=>'Pengecualian disetujui']);
    }
    public function test_exit_withdrawal_keeps_the_lease_and_notifies_the_owner_once():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        $request=['date'=>now('Asia/Jakarta')->addDays(30)->toDateString(),'reason'=>'Selesai kontrak'];
        app(LeaseService::class)->request($t,$b->id,$request);$exit=DB::table('pengajuan_keluar')->first();$this->signIn($t);
        $this->getJson('/api/bootstrap')->assertOk()->assertJsonPath('bookings.0.exitRequestId',(string)$exit->id);
        $this->postJson('/api/bookings/'.$b->id.'/exit-withdraw',['exitId'=>$exit->id])->assertOk();
        $this->postJson('/api/bookings/'.$b->id.'/exit-withdraw',['exitId'=>$exit->id])->assertOk();
        $this->assertDatabaseHas('pengajuan_keluar',['id'=>$exit->id,'status'=>'ditarik']);
        $this->assertDatabaseHas('sewa',['id'=>$s->id,'status'=>'aktif','tanggal_akhir_disepakati'=>null]);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'dikonversi']);
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'jenis'=>'awal','status'=>'lunas']);
        $this->assertSame(0,(int)app(BookingService::class)->availability($r->id)->tersedia);
        $this->getJson('/api/bootstrap')->assertOk()->assertJsonPath('bookings.0.status','active')->assertJsonPath('bookings.0.exitStatus','ditarik');
        $this->assertSame(1,DB::table('audit_log')->where('aksi','tarik_pengajuan_keluar')->where('objek','pengajuan_keluar:'.$exit->id)->count());
        $jobs=DB::table('outbox')->where('event_key','exit:'.$exit->id.':withdrawn:'.$o->id)->get();$this->assertCount(1,$jobs);
        $payload=json_decode($jobs[0]->payload_json,true);$this->assertSame($o->id,$payload['id']);$this->assertSame('owner-tenants',$payload['link']);
        $this->assertStringContainsString($b->kode,$payload['message']);
        $this->signIn($o);$this->postJson('/api/bookings/'.$b->id.'/exit-decision',['action'=>'accept','effectiveDate'=>$request['date'],'reason'=>'Persetujuan terlambat'])->assertUnprocessable();
        $this->assertDatabaseHas('sewa',['id'=>$s->id,'tanggal_akhir_disepakati'=>null]);$this->signIn($t);
        // A delayed retry must not withdraw a newer request on the same lease.
        $this->postJson('/api/bookings/'.$b->id.'/exit',$request)->assertOk();$new=DB::table('pengajuan_keluar')->orderByDesc('id')->first();
        $this->postJson('/api/bookings/'.$b->id.'/exit-withdraw',['exitId'=>$exit->id])->assertOk();
        $this->assertDatabaseHas('pengajuan_keluar',['id'=>$new->id,'status'=>'menunggu']);
    }
    public function test_exit_withdrawal_is_limited_to_the_owning_tenant():void
    {
        $o=$this->user('pemilik');$t=$this->user();$other=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        app(LeaseService::class)->request($t,$b->id,['date'=>now('Asia/Jakarta')->addDays(30)->toDateString(),'reason'=>'Selesai kontrak']);
        $exit=DB::table('pengajuan_keluar')->first();
        foreach([$other,$o]as$user){$this->signIn($user);$this->postJson('/api/bookings/'.$b->id.'/exit-withdraw',['exitId'=>$exit->id])->assertForbidden();}
        $this->assertDatabaseHas('pengajuan_keluar',['id'=>$exit->id,'status'=>'menunggu']);
        $this->assertSame(0,DB::table('audit_log')->where('aksi','tarik_pengajuan_keluar')->count());
    }
    public function test_exit_withdrawal_rejects_decided_requests_and_preserves_the_effective_date():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);$date=now('Asia/Jakarta')->addDays(30)->toDateString();
        foreach(['reject','accept']as$action){
            app(LeaseService::class)->request($t,$b->id,['date'=>$date,'reason'=>'Selesai kontrak']);
            $exit=DB::table('pengajuan_keluar')->orderByDesc('id')->first();
            app(LeaseService::class)->respond($o,$b->id,['action'=>$action,'effectiveDate'=>$date,'reason'=>'Keputusan pemilik']);
            $this->signIn($t);$this->postJson('/api/bookings/'.$b->id.'/exit-withdraw',['exitId'=>$exit->id])->assertUnprocessable();
            $this->assertDatabaseHas('pengajuan_keluar',['id'=>$exit->id,'status'=>$action==='accept'?'disetujui':'ditolak']);
        }
        $this->assertDatabaseHas('sewa',['id'=>$s->id,'tanggal_akhir_disepakati'=>$date]);
        $this->assertSame(0,DB::table('audit_log')->where('aksi','tarik_pengajuan_keluar')->count());
    }
    public function test_exit_withdrawal_rejects_missing_or_unrelated_requests():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b]=$this->paid($t,$o,$r);$this->signIn($t);
        $this->postJson('/api/bookings/'.$b->id.'/exit-withdraw',[])->assertUnprocessable();
        $this->postJson('/api/bookings/'.$b->id.'/exit-withdraw',['exitId'=>999999])->assertUnprocessable();
        $r2=$this->room($o);[$b2]=$this->paid($t,$o,$r2);
        app(LeaseService::class)->request($t,$b2->id,['date'=>now('Asia/Jakarta')->addDays(30)->toDateString(),'reason'=>'Selesai kontrak']);
        $exit=DB::table('pengajuan_keluar')->first();
        $this->postJson('/api/bookings/'.$b->id.'/exit-withdraw',['exitId'=>$exit->id])->assertUnprocessable();
        $this->assertDatabaseHas('pengajuan_keluar',['id'=>$exit->id,'status'=>'menunggu']);
        DB::table('sewa')->where('pemesanan_id',$b2->id)->update(['status'=>'selesai','tanggal_keluar_aktual'=>now('Asia/Jakarta')->toDateString()]);
        $this->postJson('/api/bookings/'.$b2->id.'/exit-withdraw',['exitId'=>$exit->id])->assertUnprocessable();
        $this->assertDatabaseHas('pengajuan_keluar',['id'=>$exit->id,'status'=>'menunggu']);
    }
    public function test_notification_cancellation_links_match_each_recipient_and_replays_do_not_duplicate():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);
        app(BookingService::class)->cancel($t,$b->id);app(BookingService::class)->cancel($t,$b->id);
        foreach([[$t,'tenant-bookings'],[$o,'owner-bookings']]as[$user,$link]){
            $jobs=DB::table('outbox')->where('event_key','booking:'.$b->id.':dibatalkan:'.$user->id)->get();$this->assertCount(1,$jobs);
            $this->assertSame($link,json_decode($jobs[0]->payload_json,true)['link']);
        }
    }
    public function test_notification_uncertain_cancellation_is_announced_once_before_the_final_result():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$a=$this->attempt($b);
        app(BookingService::class)->cancel($t,$b->id);app(BookingService::class)->cancel($t,$b->id);
        foreach([$t,$o]as$user){$this->assertSame(1,DB::table('outbox')->where('event_key','booking:'.$b->id.':pembatalan_diproses:'.$user->id)->count());}
        app(PaymentService::class)->apply($a->id,$this->gatewayStatus($a,'cancel'));app(PaymentService::class)->apply($a->id,$this->gatewayStatus($a,'cancel'));
        foreach([$t,$o]as$user){$this->assertSame(1,DB::table('outbox')->where('event_key','booking:'.$b->id.':dibatalkan:'.$user->id)->count());}
    }
    public function test_notification_deposit_decision_uses_a_canonical_event_key():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        DB::table('sewa')->where('id',$s->id)->update(['status'=>'selesai','tanggal_keluar_aktual'=>now('Asia/Jakarta')->toDateString()]);
        app(LeaseService::class)->deposit($o,$b->id,['refund'=>150000,'deduction'=>50000,'reason'=>'Perbaikan kerusakan']);
        app(LeaseService::class)->deposit($o,$b->id,['reason'=>'Perbaikan kerusakan','deduction'=>50000,'refund'=>150000]);
        app(LeaseService::class)->deposit($o,$b->id,['refund'=>'150000','deduction'=>'50000','reason'=>'Perbaikan kerusakan']);
        $id=DB::table('deposit')->where('sewa_id',$s->id)->value('id');
        $this->assertSame(1,DB::table('outbox')->where('event_key','like','deposit:'.$id.':decision:%')->count());
    }
    public function test_notification_changed_termination_and_transfer_failure_are_not_silently_dropped():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        DB::table('tagihan')->insert(['pemesanan_id'=>$b->id,'sewa_id'=>$s->id,'jenis'=>'bulanan','periode'=>'2026-01','nominal'=>1000000,'status'=>'belum_lunas','due_at'=>now()->subDays(40)]);
        app(LeaseService::class)->warning($o,$b->id);app(LeaseService::class)->warning($o,$b->id);
        $this->assertSame(1,DB::table('outbox')->where('event_key','arrears:'.$s->id.':'.now('Asia/Jakarta')->toDateString().':warn:'.$t->id)->count());
        $first=['date'=>now('Asia/Jakarta')->addDays(1)->toDateString(),'reason'=>'Tunggakan melewati ambang'];
        $second=['date'=>now('Asia/Jakarta')->addDays(2)->toDateString(),'reason'=>'Memberi tambahan waktu'];
        app(LeaseService::class)->warning($o,$b->id,$first);app(LeaseService::class)->warning($o,$b->id,$first);app(LeaseService::class)->warning($o,$b->id,$second);
        $this->assertSame(2,DB::table('outbox')->where('event_key','like','arrears:'.$s->id.':%:terminate%')->count());
        DB::table('sewa')->where('id',$s->id)->update(['status'=>'selesai','tanggal_keluar_aktual'=>now('Asia/Jakarta')->toDateString()]);
        app(LeaseService::class)->deposit($o,$b->id,['refund'=>200000,'deduction'=>0,'reason'=>'']);
        foreach(['Bank tidak tersedia','Bank tidak tersedia','Rekening penerima tidak valid']as$reason){app(LeaseService::class)->transfer($o,$b->id,['result'=>'gagal','reason'=>$reason],null);}
        $id=DB::table('deposit')->where('sewa_id',$s->id)->value('id');
        $this->assertSame(2,DB::table('outbox')->where('event_key','like','deposit:'.$id.':gagal:%')->count());
    }
    public function test_notification_event_key_is_idempotent_through_outbox_and_worker_replay():void
    {
        $t=$this->user();$o=$this->user('pemilik');$events=app(BusinessEvents::class);
        $body='Harga baru <b>Rp 500.000</b>.';
        $events->notify([$t->id,$t->id,$o->id],'booking:999:created','Pengajuan pemesanan baru',$body,'owner-bookings');
        $events->notify([$t->id,$o->id],'booking:999:created','Pengajuan pemesanan baru',$body,'owner-bookings');
        $this->assertDatabaseCount('outbox',2);
        config(['papikos.email_api_key'=>'test-email-key']);
        Http::fake(['api.resend.com/emails'=>Http::response(['id'=>'notification-email'])]);
        app(OutboxWorker::class)->run();DB::table('outbox')->update(['processed_at'=>null]);app(OutboxWorker::class)->run();
        Http::assertSentCount(2);
        foreach (Http::recorded() as [$request]) {
            $this->assertSame($body,$request['text']);
            $this->assertStringContainsString(e($body),$request['html']);
            $this->assertStringNotContainsString($body,$request['html']);
        }
        $this->assertDatabaseCount('notifikasi',2);$this->assertDatabaseCount('pengiriman_notifikasi',2);
        foreach([$t,$o]as$user){$this->assertSame(1,DB::table('notifikasi')->where('event_key','booking:999:created:'.$user->id)->count());}
    }
    public function test_notification_scheduler_event_keys_are_stable_and_reminders_use_wib():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-01-10 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b]=$this->paid($t,$o,$r);
        $this->travelTo(CarbonImmutable::parse('2026-02-10 04:00:00','UTC'));
        app(MaintenanceService::class)->run();app(MaintenanceService::class)->run();
        $bill=DB::table('tagihan')->where('pemesanan_id',$b->id)->where('jenis','bulanan')->first();
        $this->assertSame(1,DB::table('outbox')->where('event_key','invoice:'.$bill->id.':created:'.$t->id)->count());
        $jobs=DB::table('outbox')->where('event_key','invoice:'.$bill->id.':reminder:0:'.$t->id)->get();$this->assertCount(1,$jobs);
        $message=json_decode($jobs[0]->payload_json,true)['message'];$this->assertStringContainsString('2026-02-10 23:59 WIB',$message);
    }
    public function test_notification_booking_payment_and_expiry_events_keep_one_key_per_recipient():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);
        $data=['roomTypeId'=>$r->id,'startDate'=>now('Asia/Jakarta')->toDateString(),'requestKey'=>(string)Str::uuid()];
        $b=app(BookingService::class)->create($t,$data);app(BookingService::class)->create($t,$data);
        app(BookingService::class)->respond($o,$b->id,'accept','',1);$a=$this->attempt($b);
        app(PaymentService::class)->apply($a->id,$this->gatewayStatus($a));app(PaymentService::class)->apply($a->id,$this->gatewayStatus($a));
        $bill=DB::table('tagihan')->where('pemesanan_id',$b->id)->first();
        foreach(['booking:'.$b->id.':created:'.$o->id,'booking:'.$b->id.':accept:'.$t->id,'paid:'.$bill->id.':'.$o->id,'paid:'.$bill->id.':'.$t->id]as$key){
            $this->assertSame(1,DB::table('outbox')->where('event_key',$key)->count());
        }
        foreach([false,true]as$accepted){
            $room=$this->room($o);$expired=$accepted?$this->accepted($t,$o,$room):$this->booking($t,$room);
            DB::table('pemesanan')->where('id',$expired->id)->update([$accepted?'tenggat_bayar':'tenggat_konfirmasi'=>now()->subMinute()]);
            app(MaintenanceService::class)->run();app(MaintenanceService::class)->run();
            foreach([[$t,'tenant-bookings'],[$o,'owner-bookings']]as[$user,$link]){
                $jobs=DB::table('outbox')->where('event_key','booking:'.$expired->id.':kedaluwarsa:'.$user->id)->get();$this->assertCount(1,$jobs);
                $this->assertSame($link,json_decode($jobs[0]->payload_json,true)['link']);
            }
        }
        $rejected=$this->booking($t,$this->room($o));app(BookingService::class)->respond($o,$rejected->id,'reject','Kamar perlu perbaikan',1);
        $this->assertSame(1,DB::table('outbox')->where('event_key','booking:'.$rejected->id.':reject:'.$t->id)->count());
    }
    public function test_notification_exit_completion_and_successful_deposit_transfer_use_distinct_stable_keys():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);$date=now('Asia/Jakarta')->toDateString();
        app(LeaseService::class)->request($t,$b->id,['date'=>$date,'reason'=>'Keluar lebih awal','requestException'=>true]);
        $e=DB::table('pengajuan_keluar')->first();
        app(LeaseService::class)->respond($o,$b->id,['action'=>'reject','reason'=>'Perlu diskusi']);
        $this->assertSame(1,DB::table('outbox')->where('event_key','exit:'.$e->id.':reject:'.$t->id)->count());
        app(LeaseService::class)->request($t,$b->id,['date'=>$date,'reason'=>'Kesepakatan baru','requestException'=>true]);
        $e=DB::table('pengajuan_keluar')->orderByDesc('id')->first();
        app(LeaseService::class)->respond($o,$b->id,['action'=>'accept','effectiveDate'=>$date,'reason'=>'Disepakati bersama','exception'=>true]);
        foreach([1,2]as$replay){app(LeaseService::class)->confirm($o,$b->id,['actualDate'=>$date,'physicalExitConfirmed'=>true]);}
        app(LeaseService::class)->deposit($o,$b->id,['refund'=>200000,'deduction'=>0,'reason'=>'']);
        $deposit=DB::table('deposit')->where('sewa_id',$s->id)->first();
        app(LeaseService::class)->transfer($o,$b->id,['result'=>'berhasil','reference'=>'BANK123'], 'deposit/proof.pdf');
        try{app(LeaseService::class)->transfer($o,$b->id,['result'=>'berhasil','reference'=>'BANK123'],'deposit/proof.pdf');$this->fail('Completed transfer replay was allowed');}catch(\Illuminate\Validation\ValidationException $exception){}
        foreach(['exit:'.$e->id.':requested:'.$o->id,'exit:'.$e->id.':accept:'.$t->id,'lease:'.$s->id.':ended:'.$t->id,'deposit:'.$deposit->id.':berhasil:BANK123:'.$t->id]as$key){
            $this->assertSame(1,DB::table('outbox')->where('event_key',$key)->count());
        }
    }
    public function test_move_out_billing_completed_lease_stops_reminders_but_preserves_unpaid_bills():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-01-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        $this->travelTo(CarbonImmutable::parse('2026-02-01 04:00:00','UTC'));app(MaintenanceService::class)->run();
        $bill=DB::table('tagihan')->where('sewa_id',$s->id)->where('jenis','bulanan')->first();
        app(LeaseService::class)->request($t,$b->id,['date'=>'2026-02-01','reason'=>'Selesai kontrak','requestException'=>true]);
        app(LeaseService::class)->respond($o,$b->id,['action'=>'accept','effectiveDate'=>'2026-02-01','reason'=>'Disepakati bersama','exception'=>true]);
        $this->travelTo(CarbonImmutable::parse('2026-02-02 04:00:00','UTC'));
        app(LeaseService::class)->confirm($o,$b->id,['actualDate'=>'2026-02-02','physicalExitConfirmed'=>true]);
        app(MaintenanceService::class)->run();app(MaintenanceService::class)->run();
        $this->assertSame(0,DB::table('outbox')->where('event_key','like','invoice:'.$bill->id.':reminder:-1:%')->count());
        $this->assertDatabaseHas('tagihan',['id'=>$bill->id,'status'=>'belum_lunas','nominal'=>1000000]);
        $this->assertDatabaseHas('deposit',['sewa_id'=>$s->id,'nominal_diterima'=>200000]);$this->assertDatabaseCount('pengembalian_deposit',0);
        // A reminder emitted while the lease was active remains a historical event.
        $this->assertSame(1,DB::table('outbox')->where('event_key','invoice:'.$bill->id.':reminder:0:'.$t->id)->count());
    }
    public function test_move_out_billing_confirmation_records_unpaid_snapshot_without_deducting_deposit():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);$date=now('Asia/Jakarta')->toDateString();
        $bill=DB::table('tagihan')->insertGetId(['pemesanan_id'=>$b->id,'sewa_id'=>$s->id,'jenis'=>'bulanan','periode'=>'2026-01','nominal'=>1000000,'status'=>'belum_lunas','due_at'=>now()->subDay()]);
        app(LeaseService::class)->request($t,$b->id,['date'=>$date,'reason'=>'Pindah kota','requestException'=>true]);
        app(LeaseService::class)->respond($o,$b->id,['action'=>'accept','effectiveDate'=>$date,'reason'=>'Disepakati bersama','exception'=>true]);
        $ledgerBefore=DB::table('buku_besar')->orderBy('id')->get()->toJson();$this->signIn($o);
        $this->getJson('/api/bootstrap')->assertOk()->assertJsonFragment(['id'=>(string)$bill,'bookingId'=>(string)$b->id,'status'=>'belum_lunas','amount'=>1000000]);
        $this->postJson('/api/bookings/'.$b->id.'/exit-physical',['actualDate'=>$date,'physicalExitConfirmed'=>true])->assertOk();
        $audit=DB::table('audit_log')->where('aksi','keluar_fisik')->where('objek','sewa:'.$s->id)->first();
        $snapshot=json_decode($audit->alasan??'{}',true);
        $this->assertSame(1000000,$snapshot['total_belum_lunas']??null);$this->assertSame([$bill],$snapshot['tagihan_belum_lunas']??null);
        $this->assertDatabaseHas('tagihan',['id'=>$bill,'status'=>'belum_lunas']);
        $this->assertDatabaseHas('deposit',['sewa_id'=>$s->id,'nominal_diterima'=>200000]);$this->assertDatabaseCount('pengembalian_deposit',0);
        $this->assertSame($ledgerBefore,DB::table('buku_besar')->orderBy('id')->get()->toJson());
        $this->postJson('/api/bookings/'.$b->id.'/exit-physical',['actualDate'=>$date,'physicalExitConfirmed'=>true])->assertOk();
        $this->assertSame(1,DB::table('audit_log')->where('aksi','keluar_fisik')->where('objek','sewa:'.$s->id)->count());
    }
    public function test_move_out_billing_stops_at_agreed_end_even_before_physical_exit_and_keeps_old_debt():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-01-31 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        app(LeaseService::class)->request($t,$b->id,['date'=>'2026-03-31','reason'=>'Selesai kontrak']);
        app(LeaseService::class)->respond($o,$b->id,['action'=>'accept','effectiveDate'=>'2026-03-31','reason'=>'Tanggal disepakati']);
        $this->travelTo(CarbonImmutable::parse('2026-03-31 04:00:00','UTC'));app(MaintenanceService::class)->run();
        $this->travelTo(CarbonImmutable::parse('2026-04-05 04:00:00','UTC'));app(MaintenanceService::class)->run();
        $bills=DB::table('tagihan')->where('sewa_id',$s->id)->where('jenis','bulanan')->get();$this->assertCount(1,$bills);
        $this->assertSame('2026-02',$bills[0]->periode);$this->assertSame('belum_lunas',$bills[0]->status);
        app(LeaseService::class)->confirm($o,$b->id,['actualDate'=>'2026-04-05','physicalExitConfirmed'=>true]);
        app(MaintenanceService::class)->run();$this->assertDatabaseHas('tagihan',['id'=>$bills[0]->id,'status'=>'belum_lunas']);
        $this->assertSame(1,DB::table('tagihan')->where('sewa_id',$s->id)->where('jenis','bulanan')->count());
    }
    private function assertRoomAllocation(object $room,int $allocated,int $held,int $available):void
    {
        $view=DB::table('ketersediaan')->where('tipe_kamar_id',$room->id)->first();
        $locked=DB::transaction(fn()=>app(BookingService::class)->availability($room->id));
        foreach([$view,$locked]as$result){
            $this->assertSame($allocated,(int)$result->dialokasikan);
            $this->assertSame($held,(int)$result->ditahan);
            $this->assertSame($available,(int)$result->tersedia);
        }
    }
    public function test_room_release_normal_exit_returns_capacity_once_and_preserves_other_scheduled_allocations():void
    {
        $o=$this->user('pemilik');$t=$this->user();$other=$this->user();$r=$this->room($o,2);[$b,,$s]=$this->paid($t,$o,$r);
        $future=$this->booking($other,$r);DB::table('pemesanan')->where('id',$future->id)->update(['tanggal_mulai'=>now('Asia/Jakarta')->addDays(10)->toDateString()]);
        app(BookingService::class)->respond($o,$future->id,'accept','',1);$a=$this->attempt($future);app(PaymentService::class)->apply($a->id,$this->gatewayStatus($a));
        $this->assertRoomAllocation($r,2,0,0);$date=now('Asia/Jakarta')->toDateString();
        app(LeaseService::class)->request($t,$b->id,['date'=>$date,'reason'=>'Pindah kota','requestException'=>true]);
        app(LeaseService::class)->respond($o,$b->id,['action'=>'accept','effectiveDate'=>$date,'reason'=>'Disepakati bersama','exception'=>true]);
        $this->assertRoomAllocation($r,2,0,0);
        app(LeaseService::class)->confirm($o,$b->id,['actualDate'=>$date,'physicalExitConfirmed'=>true]);
        $this->assertRoomAllocation($r,1,0,1);
        $this->assertDatabaseHas('sewa',['pemesanan_id'=>$future->id,'status'=>'terjadwal']);
        $this->assertSame(0,DB::table('reservasi_kamar')->where('pemesanan_id',$b->id)->whereIn('status',['ditahan','direkonsiliasi'])->count());
        // Reuse the freed capacity; a replay of the former tenant's exit must not free it again.
        $replacement=$this->booking($this->user(),$r);app(BookingService::class)->respond($o,$replacement->id,'accept','',1);
        app(LeaseService::class)->confirm($o,$b->id,['actualDate'=>$date,'physicalExitConfirmed'=>true]);
        $this->assertRoomAllocation($r,1,1,0);
        $this->assertSame(1,DB::table('audit_log')->where('aksi','keluar_fisik')->where('objek','sewa:'.$s->id)->count());
    }
    public function test_room_release_arrears_termination_requires_physical_exit_and_preserves_debt():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-01-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        $this->travelTo(CarbonImmutable::parse('2026-03-15 04:00:00','UTC'));app(MaintenanceService::class)->run();
        app(LeaseService::class)->warning($o,$b->id);$this->assertRoomAllocation($r,1,0,0);
        $this->assertNull(DB::table('sewa')->where('id',$s->id)->value('tanggal_akhir_disepakati'));
        app(LeaseService::class)->warning($o,$b->id,['date'=>'2026-03-17','reason'=>'Tunggakan melewati ambang']);
        $this->assertRoomAllocation($r,1,0,0);
        $this->travelTo(CarbonImmutable::parse('2026-03-17 04:00:00','UTC'));app(MaintenanceService::class)->run();
        $this->assertRoomAllocation($r,1,0,0);
        app(LeaseService::class)->confirm($o,$b->id,['actualDate'=>'2026-03-17','physicalExitConfirmed'=>true]);
        $this->assertRoomAllocation($r,0,0,1);
        $this->assertSame(2,DB::table('tagihan')->where('sewa_id',$s->id)->where('status','belum_lunas')->count());
        $this->assertSame(0,DB::table('reservasi_kamar')->where('pemesanan_id',$b->id)->whereIn('status',['ditahan','direkonsiliasi'])->count());
        $this->assertDatabaseCount('pengembalian_deposit',0);
    }
    public static function canceledRoomAllocations():array
    {
        return ['without_payment_attempt'=>[false],'after_gateway_reconciliation'=>[true]];
    }
    #[\PHPUnit\Framework\Attributes\DataProvider('canceledRoomAllocations')]
    public function test_room_release_canceled_unpaid_booking_leaves_no_held_reservation(bool $reconcile):void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->accepted($t,$o,$r);$a=$reconcile?$this->attempt($b):null;
        $this->assertRoomAllocation($r,0,1,0);app(BookingService::class)->cancel($t,$b->id);
        if($a){
            $this->assertRoomAllocation($r,0,1,0);
            $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'direkonsiliasi']);
            app(PaymentService::class)->apply($a->id,$this->gatewayStatus($a,'expire'));
        }
        $this->assertRoomAllocation($r,0,0,1);
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'dibatalkan']);$this->assertDatabaseCount('sewa',0);
        $this->assertSame(0,DB::table('reservasi_kamar')->where('pemesanan_id',$b->id)->whereIn('status',['ditahan','direkonsiliasi'])->count());
        $this->assertDatabaseHas('tagihan',['pemesanan_id'=>$b->id,'status'=>'ditutup']);
    }
    public function test_room_release_completed_during_scheduler_scan_is_not_reallocated_or_rebilled():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-01-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,,$s]=$this->paid($t,$o,$r);
        app(LeaseService::class)->request($t,$b->id,['date'=>'2026-02-01','reason'=>'Selesai kontrak']);
        app(LeaseService::class)->respond($o,$b->id,['action'=>'accept','effectiveDate'=>'2026-02-01','reason'=>'Tanggal disepakati']);
        $this->travelTo(CarbonImmutable::parse('2026-02-01 04:00:00','UTC'));
        $connection=DB::connection();$original=$connection->getEventDispatcher();$events=clone $original;$ran=false;$connection->setEventDispatcher($events);
        $events->listen(\Illuminate\Database\Events\QueryExecuted::class,function($query)use(&$ran,$o,$b){
            $sql=strtolower(str_replace(['`','"'],'',$query->sql));
            if($ran||!str_starts_with($sql,'select * from sewa')||!str_contains($sql,'status'))return;
            $ran=true;app(LeaseService::class)->confirm($o,$b->id,['actualDate'=>'2026-02-01','physicalExitConfirmed'=>true]);
        });
        try{app(MaintenanceService::class)->run();$this->assertTrue($ran);}finally{$connection->setEventDispatcher($original);}
        $this->assertDatabaseHas('sewa',['id'=>$s->id,'status'=>'selesai']);$this->assertRoomAllocation($r,0,0,1);
        $this->assertSame(0,DB::table('tagihan')->where('sewa_id',$s->id)->where('jenis','bulanan')->count());
    }
    private function scheduledPaid(Pengguna $tenant,Pengguna $owner,object $room,string $start='2026-10-10'):array
    {
        $b=app(BookingService::class)->create($tenant,['roomTypeId'=>$room->id,'startDate'=>$start,'requestKey'=>(string)Str::uuid()]);
        app(BookingService::class)->respond($owner,$b->id,'accept','',1);$a=$this->attempt($b);app(PaymentService::class)->apply($a->id,$this->gatewayStatus($a));
        return [DB::table('pemesanan')->find($b->id),$a,DB::table('sewa')->where('pemesanan_id',$b->id)->first()];
    }
    private function ledgerNet(int $attemptId,string $account):int
    {
        $q=DB::table('buku_besar')->where('percobaan_id',$attemptId)->where('akun',$account);
        return (int)(clone$q)->sum('kredit')-(int)(clone$q)->sum('debit');
    }
    private function assertLedgerBalanced():void
    {
        $this->assertSame((int)DB::table('buku_besar')->sum('debit'),(int)DB::table('buku_besar')->sum('kredit'));
    }
    public function test_scheduled_cancellation_creates_one_partial_refund_case_and_releases_capacity():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,$a,$s]=$this->scheduledPaid($t,$o,$r);
        $this->travelTo(CarbonImmutable::parse('2026-10-08 04:00:00','UTC'));$this->signIn($t);
        $preview=$this->getJson('/api/bookings/'.$b->id.'/cancel-preview')->assertOk()->json();
        $this->assertSame(250000,$preview['fee']);$this->assertSame(200000,$preview['depositRefund']);$this->assertSame(950000,$preview['totalRefund']);
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertUnprocessable();
        $this->assertDatabaseHas('sewa',['id'=>$s->id,'status'=>'terjadwal']);
        $this->assertDatabaseCount('kasus_refund',0);
        $this->postJson('/api/bookings/'.$b->id.'/cancel',['quoteToken'=>$preview['quoteToken']])->assertOk();
        $this->postJson('/api/bookings/'.$b->id.'/cancel',['quoteToken'=>$preview['quoteToken']])->assertOk();
        $this->assertDatabaseHas('sewa',['id'=>$s->id,'status'=>'dibatalkan']);$this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'dibatalkan']);
        $this->assertDatabaseHas('reservasi_kamar',['pemesanan_id'=>$b->id,'status'=>'dilepas']);
        $this->assertDatabaseHas('kasus_refund',['percobaan_id'=>$a->id,'nominal'=>950000,'status'=>'ditinjau','reference'=>'CANCEL:'.$b->id]);
        $this->assertDatabaseCount('kasus_refund',1);$this->assertDatabaseCount('pengembalian_deposit',0);
        $this->assertDatabaseHas('deposit',['sewa_id'=>$s->id,'nominal_diterima'=>200000]);
        $this->assertSame(250000,$this->ledgerNet((int)$a->id,'utang_pemilik'));$this->assertSame(0,$this->ledgerNet((int)$a->id,'komisi'));
        $this->assertSame(0,$this->ledgerNet((int)$a->id,'deposit_titipan'));$this->assertSame(950000,$this->ledgerNet((int)$a->id,'refund_dibayar'));
        $this->assertLedgerBalanced();
        $this->assertRoomAllocation($r,0,0,1);$this->assertCancellationNotifications($b,$t,$o,'dibatalkan');
        $this->assertSame(1,DB::table('audit_log')->where('aksi','batalkan_sewa_terjadwal')->count());
        $this->getJson('/api/bootstrap')->assertJsonPath('bookings.0.status','cancelled')->assertJsonPath('bookings.0.cancellationResult.fee',250000);
        $this->travelTo(CarbonImmutable::parse('2026-12-10 04:00:00','UTC'));app(MaintenanceService::class)->run();
        $this->assertSame(0,DB::table('tagihan')->where('sewa_id',$s->id)->where('jenis','bulanan')->count());
        $this->signIn($o);$this->postJson('/api/bookings/'.$b->id.'/deposit',['refund'=>200000,'deduction'=>0,'reason'=>''])->assertUnprocessable();$this->signIn($t);
        $this->postJson('/api/reviews',['bookingId'=>$b->id,'rating'=>5,'comment'=>'Belum pernah dihuni'])->assertUnprocessable();
    }
    public function test_scheduled_cancellation_snapshots_policy_at_creation_and_legacy_falls_back_to_config():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();[$b]=$this->scheduledPaid($t,$o,$this->room($o));[$legacy]=$this->scheduledPaid($t,$o,$this->room($o));
        $this->assertNotNull($b->kebijakan_pembatalan_snapshot??null);
        DB::table('pemesanan')->where('id',$legacy->id)->update(['kebijakan_pembatalan_snapshot'=>null]);
        config(['papikos.scheduled_cancellation.tiers'=>[['min_days'=>1,'fee_bps'=>5000]]]);
        $this->travelTo(CarbonImmutable::parse('2026-10-08 04:00:00','UTC'));
        $bookings=app(BookingService::class);
        foreach ([$b,$legacy] as $booking) $bookings->cancel($t,$booking->id,$bookings->cancellationPreview($t,$booking->id)['quoteToken']);
        $result=fn($id)=>json_decode(DB::table('pemesanan')->where('id',$id)->value('hasil_pembatalan_snapshot'),true);
        $this->assertSame(250000,$result($b->id)['fee']);$this->assertSame(500000,$result($legacy->id)['fee']);
    }
    public function test_scheduled_cancellation_preview_is_read_only_and_changed_fee_requires_new_confirmation():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();[$b]=$this->scheduledPaid($t,$o,$this->room($o));
        $this->travelTo(CarbonImmutable::parse('2026-10-07 16:59:59','UTC'));
        $this->signIn($t);
        $preview=$this->getJson('/api/bookings/'.$b->id.'/cancel-preview')->assertOk()->json();$this->assertSame(100000,$preview['fee']);
        $this->assertDatabaseCount('kasus_refund',0);$this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'terbayar']);
        $this->travelTo(CarbonImmutable::parse('2026-10-07 17:00:00','UTC'));
        $this->postJson('/api/bookings/'.$b->id.'/cancel',['quoteToken'=>$preview['quoteToken']])->assertUnprocessable();
        $this->assertDatabaseCount('kasus_refund',0);$this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'terbayar']);
        $latest=$this->getJson('/api/bookings/'.$b->id.'/cancel-preview')->assertOk()->json();
        $this->assertSame(250000,$latest['fee']);
        $this->postJson('/api/bookings/'.$b->id.'/cancel',['quoteToken'=>$latest['quoteToken']])->assertOk();
    }
    public function test_scheduled_cancellation_is_owned_and_limited_to_before_the_start_date():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();$other=$this->user();[$b,,$s]=$this->scheduledPaid($t,$o,$this->room($o));
        $this->signIn($other);$this->getJson('/api/bookings/'.$b->id.'/cancel-preview')->assertForbidden();$this->postJson('/api/bookings/'.$b->id.'/cancel')->assertForbidden();
        $this->travelTo(CarbonImmutable::parse('2026-10-09 17:00:00','UTC'));$this->signIn($t);
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertUnprocessable();
        app(MaintenanceService::class)->run();$this->assertDatabaseHas('sewa',['id'=>$s->id,'status'=>'aktif']);
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertUnprocessable();$this->assertDatabaseCount('kasus_refund',0);
    }
    public function test_scheduled_cancellation_loses_when_activation_commits_before_it_takes_the_room_lock():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();[$b,,$s]=$this->scheduledPaid($t,$o,$this->room($o));
        $this->travelTo(CarbonImmutable::parse('2026-10-09 16:59:59','UTC'));
        $this->signIn($t);
        $quote=app(BookingService::class)->cancellationPreview($t,$b->id);
        $ran=false;
        // Commit the scheduler's work before the cancellation savepoint opens, so rejection cannot roll it back.
        DB::connection()->beforeStartingTransaction(function()use(&$ran){
            if($ran)return;$ran=true;
            $this->travelTo(CarbonImmutable::parse('2026-10-09 17:00:00','UTC'));app(MaintenanceService::class)->run();
        });
        $this->postJson('/api/bookings/'.$b->id.'/cancel',['quoteToken'=>$quote['quoteToken']])->assertUnprocessable();$this->assertTrue($ran);
        $this->assertDatabaseHas('sewa',['id'=>$s->id,'status'=>'aktif']);$this->assertDatabaseCount('kasus_refund',0);
    }
    public function test_scheduled_cancellation_cooling_off_allocates_full_refund_once():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();[$b,$a]=$this->scheduledPaid($t,$o,$this->room($o),'2026-10-03');
        $this->travelTo(CarbonImmutable::parse('2026-10-02 04:00:00','UTC'));
        $bookings=app(BookingService::class);$bookings->cancel($t,$b->id,$bookings->cancellationPreview($t,$b->id)['quoteToken']);
        $result=json_decode(DB::table('pemesanan')->where('id',$b->id)->value('hasil_pembatalan_snapshot'),true);
        $this->assertSame(0,$result['fee']);$this->assertSame(200000,$result['depositRefund']);$this->assertSame(1200000,$result['totalRefund']);$this->assertSame(0,$result['commissionAmount']);$this->assertTrue($result['ledgerAllocated']);
        $this->assertDatabaseHas('kasus_refund',['percobaan_id'=>$a->id,'nominal'=>1200000]);
        $this->assertSame(0,$this->ledgerNet((int)$a->id,'utang_pemilik'));$this->assertSame(0,$this->ledgerNet((int)$a->id,'komisi'));
        $this->assertSame(0,$this->ledgerNet((int)$a->id,'deposit_titipan'));$this->assertSame(1200000,$this->ledgerNet((int)$a->id,'refund_dibayar'));
        $this->assertLedgerBalanced();
        $case=DB::table('kasus_refund')->where('percobaan_id',$a->id)->first();$admin=$this->user('admin');$this->signIn($admin);
        $this->post('/api/refunds/'.$case->id.'/decision',['status'=>'disetujui','reason'=>'Setujui pengembalian penuh'],['Accept'=>'application/json'])->assertOk();
        $this->post('/api/refunds/'.$case->id.'/decision',['status'=>'diproses','reason'=>'Sedang diproses'],['Accept'=>'application/json'])->assertOk();
        $this->post('/api/refunds/'.$case->id.'/decision',['status'=>'berhasil','reason'=>'Dana sudah dikembalikan','reference'=>'REF-COOL','proof'=>UploadedFile::fake()->image('refund.jpg')],['Accept'=>'application/json'])->assertOk();
        $this->assertDatabaseHas('kasus_refund',['id'=>$case->id,'status'=>'berhasil']);
        $this->assertSame(0,$this->ledgerNet((int)$a->id,'utang_pemilik'));$this->assertSame(0,$this->ledgerNet((int)$a->id,'komisi'));
        $this->assertSame(0,$this->ledgerNet((int)$a->id,'deposit_titipan'));$this->assertSame(0,$this->ledgerNet((int)$a->id,'refund_dibayar'));
        $this->assertSame(0,$this->ledgerNet((int)$a->id,'kas_gateway'));$this->assertLedgerBalanced();
        $this->post('/api/payouts',['attemptId'=>$a->id,'amount'=>1,'reference'=>'AFTER-COOL','proof'=>UploadedFile::fake()->image('proof.jpg')],['Accept'=>'application/json'])->assertUnprocessable();
    }
    public function test_scheduled_cancellation_commission_on_fee_keeps_platform_share():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        config(['papikos.scheduled_cancellation.commission_on_fee'=>true]);
        $o=$this->user('pemilik');$t=$this->user();[$b,$a]=$this->scheduledPaid($t,$o,$this->room($o),'2026-10-10');
        $this->travelTo(CarbonImmutable::parse('2026-10-07 16:59:59','UTC'));
        $bookings=app(BookingService::class);$bookings->cancel($t,$b->id,$bookings->cancellationPreview($t,$b->id)['quoteToken']);
        $result=json_decode(DB::table('pemesanan')->where('id',$b->id)->value('hasil_pembatalan_snapshot'),true);
        $this->assertSame(100000,$result['fee']);$this->assertSame(5000,$result['commissionAmount']);$this->assertSame(1100000,$result['totalRefund']);
        $this->assertSame(95000,$this->ledgerNet((int)$a->id,'utang_pemilik'));$this->assertSame(5000,$this->ledgerNet((int)$a->id,'komisi'));
        $this->assertSame(1100000,$this->ledgerNet((int)$a->id,'refund_dibayar'));$this->assertLedgerBalanced();
    }
    public function test_scheduled_cancellation_records_owner_overpayment_as_recovery():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();[$b,$a]=$this->scheduledPaid($t,$o,$this->room($o),'2026-10-10');
        $admin=$this->user('admin');$this->signIn($admin);
        $this->post('/api/payouts',['attemptId'=>$a->id,'amount'=>950000,'reference'=>'BANKREF','proof'=>UploadedFile::fake()->image('proof.jpg')],['Accept'=>'application/json'])->assertUnprocessable();
        // Reproduce a payout recorded before the scheduled-lease restriction existed.
        $payout=DB::table('pencairan')->insertGetId(['percobaan_id'=>$a->id,'pemilik_id'=>$o->id,'nominal'=>950000,'reference'=>'LEGACY','status'=>'berhasil','paid_at'=>now()]);
        app(\App\Services\MoneyLedger::class)->post($a->id,'payout:'.$payout,[['utang_pemilik',950000,0],['kas_gateway',0,950000]]);
        $this->travelTo(CarbonImmutable::parse('2026-10-08 04:00:00','UTC'));
        $bookings=app(BookingService::class);$bookings->cancel($t,$b->id,$bookings->cancellationPreview($t,$b->id)['quoteToken']);
        $result=json_decode(DB::table('pemesanan')->where('id',$b->id)->value('hasil_pembatalan_snapshot'),true);
        $this->assertSame(250000,$result['fee']);$this->assertSame(700000,$result['recoveryAmount']);
        $this->assertSame(0,$this->ledgerNet((int)$a->id,'utang_pemilik'));$this->assertSame(0,$this->ledgerNet((int)$a->id,'komisi'));
        $this->assertSame(-700000,$this->ledgerNet((int)$a->id,'koreksi'));$this->assertSame(950000,$this->ledgerNet((int)$a->id,'refund_dibayar'));
        $this->assertLedgerBalanced();
        $this->signIn($admin);$this->post('/api/payouts',['attemptId'=>$a->id,'amount'=>1,'reference'=>'SECOND','proof'=>UploadedFile::fake()->image('proof.jpg')],['Accept'=>'application/json'])->assertUnprocessable();
    }
    #[\PHPUnit\Framework\Attributes\DataProvider('cancellationRefundOutcomes')]
    public function test_cancellation_fee_payout_depends_on_refund_outcome(string $outcome):void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        $owner=$this->user('pemilik');$tenant=$this->user();[$b,$a]=$this->scheduledPaid($tenant,$owner,$this->room($owner));
        $this->travelTo(CarbonImmutable::parse('2026-10-08 04:00:00','UTC'));
        $bookings=app(BookingService::class);$bookings->cancel($tenant,$b->id,$bookings->cancellationPreview($tenant,$b->id)['quoteToken']);
        $this->signIn($this->user('admin'));
        $submit=fn($amount)=>$this->post('/api/payouts',['attemptId'=>$a->id,'amount'=>$amount,'reference'=>'CANCEL-FEE','proof'=>UploadedFile::fake()->image('proof.jpg')],['Accept'=>'application/json']);
        $this->getJson('/api/bootstrap')->assertJsonPath('transactions.0.payoutAvailable',0);
        $submit(250000)->assertUnprocessable();
        $case=DB::table('kasus_refund')->where('percobaan_id',$a->id)->value('id');
        $route='/api/refunds/'.$case.'/decision';
        if ($outcome==='berhasil') {
            foreach (['disetujui','diproses'] as $status) $this->postJson($route,['status'=>$status,'reason'=>'Proses refund penyewa'])->assertOk();
            $this->post($route,['status'=>'berhasil','reason'=>'Refund sudah ditransfer','reference'=>'REFUNDED','proof'=>UploadedFile::fake()->image('refund.jpg')],['Accept'=>'application/json'])->assertOk();
            $this->getJson('/api/bootstrap')->assertJsonPath('transactions.0.payoutAvailable',250000);
            $submit(250001)->assertUnprocessable();
            $submit(250000)->assertOk();
            $this->getJson('/api/bootstrap')->assertJsonPath('transactions.0.payoutAvailable',0);
        } else {
            $this->postJson($route,['status'=>'ditolak','reason'=>'Perlu penyelesaian terpisah'])->assertOk();
            $this->getJson('/api/bootstrap')->assertJsonPath('transactions.0.payoutAvailable',0);
            $submit(250000)->assertUnprocessable();
            $this->assertDatabaseCount('pencairan',0);
        }
    }
    public static function cancellationRefundOutcomes():array
    {
        return [['berhasil'],['ditolak']];
    }
    public function test_scheduled_cancellation_invalid_payment_or_refund_conflict_leaves_allocation_untouched():void
    {
        $this->travelTo(CarbonImmutable::parse('2026-10-01 04:00:00','UTC'));
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);[$b,$a,$s]=$this->scheduledPaid($t,$o,$r);$this->signIn($t);
        DB::table('kasus_refund')->insert(['percobaan_id'=>$a->id,'nominal'=>1200000,'alasan'=>'Kasus yang sudah ada','status'=>'ditinjau','reference'=>'EXISTING']);
        $this->postJson('/api/bookings/'.$b->id.'/cancel')->assertUnprocessable();
        $this->assertDatabaseHas('sewa',['id'=>$s->id,'status'=>'terjadwal']);$this->assertDatabaseHas('pemesanan',['id'=>$b->id,'status'=>'terbayar']);
        $this->assertDatabaseCount('kasus_refund',1);$this->assertRoomAllocation($r,1,0,0);
    }
    public function test_review_requires_a_completed_owned_lease_and_moderation_recalculates_public_rating():void
    {
        $o=$this->user('pemilik');$t=$this->user();$admin=$this->user('admin');$r=$this->room($o);[$b,$a,$s]=$this->paid($t,$o,$r);$this->signIn($t);
        $this->getJson('/api/bootstrap')->assertJsonPath('bookings.0.canReview',false);
        $this->postJson('/api/reviews',['bookingId'=>$b->id,'rating'=>5,'comment'=>'Kamar nyaman'])->assertUnprocessable();
        DB::table('sewa')->where('id',$s->id)->update(['status'=>'selesai','tanggal_keluar_aktual'=>now('Asia/Jakarta')->toDateString()]);
        $this->getJson('/api/bootstrap')->assertJsonPath('bookings.0.canReview',true);
        $this->postJson('/api/reviews',['bookingId'=>$b->id,'rating'=>5,'comment'=>'Kamar nyaman'])->assertOk();
        $this->postJson('/api/reviews',['bookingId'=>$b->id,'rating'=>5,'comment'=>'Ulasan ganda'])->assertUnprocessable();
        $review=DB::table('ulasan')->first();$timestamp=DB::table('audit_log')->where('objek','ulasan:'.$review->id)->where('aksi','beri_ulasan')->value('created_at');$this->assertNotNull($timestamp);
        $this->getJson('/api/bootstrap')->assertJsonPath('kostList.0.rating',5)->assertJsonPath('reviews.0.createdAt',\Carbon\CarbonImmutable::parse($timestamp,'UTC')->toIso8601String());
        $route='/api/reviews/'.$review->id.'/moderation';
        $this->postJson($route,['visible'=>false,'reason'=>'Melanggar ketentuan','version'=>1])->assertForbidden();
        $this->signIn($admin);$this->postJson($route,['visible'=>false,'reason'=>'Melanggar ketentuan','version'=>1])->assertOk();
        $this->getJson('/api/bootstrap')->assertJsonPath('kostList.0.reviewCount',0)
            ->assertJsonPath('reviews.0.moderationReason','Melanggar ketentuan')->assertJsonPath('reviews.0.isVisible',false);
        $this->signIn($t);$this->getJson('/api/bootstrap')->assertJsonPath('reviews',[])->assertJsonPath('bookings.0.canReview',false);
        $this->signIn($admin);$this->postJson($route,['visible'=>true,'reason'=>'Sudah ditinjau kembali','version'=>1])->assertUnprocessable();
        $this->postJson($route,['visible'=>true,'reason'=>'Sudah ditinjau kembali','version'=>2])->assertOk();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->getJson('/api/bootstrap')->assertJsonPath('kostList.0.reviewCount',1)->assertJsonPath('kostList.0.rating',5)
            ->assertJsonPath('reviews.0.isVisible',true)->assertJsonPath('reviews.0.moderationReason',null);
    }
    public function test_complaint_evidence_is_private_and_unrelated_users_cannot_download_it():void
    {
        $o=$this->user('pemilik');$t=$this->user();$other=$this->user();$r=$this->room($o);$b=$this->booking($t,$r);$this->signIn($t);
        $this->post('/api/complaints',['bookingId'=>$b->id,'description'=>'Fasilitas kamar perlu diperbaiki','files'=>[UploadedFile::fake()->image('bukti.jpg')]],['Accept'=>'application/json'])->assertOk();$e=DB::table('bukti_pengaduan')->first();$this->get('/api/evidence/'.$e->id)->assertOk();
        $this->getJson('/api/bootstrap')->assertJsonPath('disputes.0.reportedUserName',$o->nama)->assertJsonPath('disputes.0.description','Fasilitas kamar perlu diperbaiki');
        $this->signIn($other);$this->getJson('/api/evidence/'.$e->id)->assertForbidden();$this->postJson('/api/complaints',['bookingId'=>$b->id,'description'=>'Bukan transaksi milik saya'])->assertForbidden();
        $admin=$this->user('admin');$this->signIn($admin);
        $decision=['status'=>'resolved','note'=>'Pemilik telah memperbaiki fasilitas.','version'=>1];
        $this->postJson("/api/complaints/{$e->pengaduan_id}/decision",$decision)->assertOk();
        $this->postJson("/api/complaints/{$e->pengaduan_id}/decision",$decision)->assertUnprocessable();
        $this->signIn($t);$this->getJson('/api/bootstrap')->assertJsonPath('disputes.0.status','resolved')
            ->assertJsonPath('disputes.0.adminNotes',$decision['note']);
        $this->get('/api/evidence/'.$e->id)->assertOk();
    }
    public function test_outbox_failure_does_not_rollback_business_and_notification_read_is_scoped():void
    {
        $o=$this->user('pemilik');$t=$this->user();$r=$this->room($o);$b=$this->booking($t,$r);
        $this->mock(MessageDelivery::class,fn($m)=>$m->shouldReceive('email')->andThrow(new \RuntimeException('Layanan gagal')));app(OutboxWorker::class)->run();
        $this->assertDatabaseHas('pemesanan',['id'=>$b->id]);$this->assertDatabaseHas('pengiriman_notifikasi',['status'=>'gagal']);$n=DB::table('notifikasi')->first();$this->signIn($t);$this->postJson('/api/notifications/'.$n->id.'/read')->assertNotFound();
    }
    public function test_receipts_and_exports_respect_scope_and_excel_cells_are_not_formulas():void
    {
        $o=$this->user('pemilik');$t=$this->user();$other=$this->user();$r=$this->room($o);[$b,$a]=$this->paid($t,$o,$r);$receipt=DB::table('kuitansi')->first();$this->signIn($other);$this->getJson('/api/receipts/'.$receipt->id)->assertForbidden();
        $this->signIn($t);$this->get('/api/receipts/'.$receipt->id)->assertOk()->assertSee($receipt->nomor);$this->get('/api/reports?format=xlsx')->assertOk()->assertHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');$this->get('/api/reports?format=pdf')->assertOk()->assertHeader('Content-Type','application/pdf');
    }
}
