<?php
// Run only against a disposable dedicated database named test_papikos_race.
require __DIR__.'/../vendor/autoload.php';$app=require __DIR__.'/../bootstrap/app.php';$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
use Illuminate\Support\Facades\{DB,Hash};use App\Models\Pengguna;use App\Services\BookingService;use Symfony\Component\Process\Process;
if(DB::getDatabaseName()!=='test_papikos_race')throw new RuntimeException('Dedicated race-test database required.');
if(($argv[1]??'')==='worker'){
 DB::listen(function($query)use($argv){if(DB::transactionLevel()>0 && str_contains($query->sql,'`pemesanan`') && !str_contains($query->sql,'for update') && !is_file($argv[4]))file_put_contents($argv[4],'ready');});
 try{app(BookingService::class)->respond(Pengguna::find((int)$argv[2]),(int)$argv[3],'accept','',1);echo 'accepted';}
 catch(Illuminate\Validation\ValidationException$e){echo 'capacity_rejected';}
 exit;
}
$owner=DB::table('pengguna')->insertGetId(['nama'=>'Race Owner','email'=>'owner@race.test','hp'=>'081999001111','password_hash'=>Hash::make('password123'),'peran'=>'pemilik','status'=>'aktif','created_at'=>now()]);
$k=DB::table('kos')->insertGetId(['pemilik_id'=>$owner,'nama'=>'Race Kos','alamat'=>'Tanjungpinang','kecamatan'=>'Bukit Bestari','tipe'=>'campur','deskripsi'=>'Concurrent capacity test','peraturan'=>'[]','kontak'=>'081999001111','lat'=>0.9,'lng'=>104.4,'verifikasi'=>'terverifikasi','terlihat'=>1,'versi'=>1]);
$r=DB::table('tipe_kamar')->insertGetId(['kos_id'=>$k,'nama'=>'Last Room','kapasitas'=>1,'harga_bulanan'=>1000000,'deposit'=>200000,'fasilitas_json'=>'[]']);$bookings=[];
for($i=1;$i<=2;$i++){$u=DB::table('pengguna')->insertGetId(['nama'=>'Race Tenant '.$i,'email'=>'tenant'.$i.'@race.test','hp'=>'08199900211'.$i,'password_hash'=>Hash::make('password123'),'peran'=>'penyewa','status'=>'aktif','hp_verified_at'=>now(),'created_at'=>now()]);DB::table('verifikasi_identitas')->insert(['pengguna_id'=>$u,'provider'=>'fixture','mode'=>'uji','status'=>'sesuai','verified_at'=>now()]);$bookings[]=app(BookingService::class)->create(Pengguna::find($u),['roomTypeId'=>$r,'startDate'=>now('Asia/Jakarta')->toDateString(),'requestKey'=>(string)Illuminate\Support\Str::uuid()]);}
DB::beginTransaction();DB::table('tipe_kamar')->where('id',$r)->lockForUpdate()->first();$workers=[];$flags=[];
try{
 foreach($bookings as$b){$flag=tempnam(sys_get_temp_dir(),'papikos-race-');unlink($flag);$flags[]=$flag;$p=new Process([PHP_BINARY,__FILE__,'worker',(string)$owner,(string)$b->id,$flag]);$p->setTimeout(15);$p->start();$workers[]=$p;}
 $limit=microtime(true)+5;while(count(array_filter($flags,'is_file'))!==2&&microtime(true)<$limit)usleep(20000);
 if(count(array_filter($flags,'is_file'))!==2)throw new RuntimeException('Workers did not reach shared snapshot barrier');DB::commit();
 $results=[];foreach($workers as$p){$p->wait();if(!$p->isSuccessful())throw new RuntimeException($p->getErrorOutput());$results[]=trim($p->getOutput());}sort($results);
 if($results!==['accepted','capacity_rejected']||DB::table('reservasi_kamar')->where('status','ditahan')->count()!==1)throw new RuntimeException('Capacity invariant failed: '.json_encode($results).' / holds '.DB::table('reservasi_kamar')->where('status','ditahan')->count());
 echo "PASS: two concurrent transactions with earlier snapshots yielded one acceptance and one capacity rejection.\n";
}finally{if(DB::transactionLevel())DB::rollBack();foreach($flags as$f)if(is_file($f))unlink($f);foreach($workers as$p)if($p->isRunning())$p->stop();}
