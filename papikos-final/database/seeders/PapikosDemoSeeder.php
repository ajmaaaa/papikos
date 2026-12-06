<?php
namespace Database\Seeders;

use App\Models\Pengguna;
use App\Services\{BusinessEvents,PaymentService,MaintenanceService,OutboxWorker};
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\{Crypt,DB,Hash};
use Illuminate\Support\Str;

class PapikosDemoSeeder extends Seeder
{
    public function run():void
    {
        if(app()->environment('production'))throw new \RuntimeException('Seeder akun uji tidak dijalankan pada produksi.');
        if(DB::table('pengguna')->exists()){$this->command?->info('Data sudah ada; seeder tidak menimpa akun atau transaksi.');return;}
        $data=json_decode(file_get_contents(database_path('reference/demo-listings.json')),true);$users=[];$properties=[];
        $hash=Hash::make('password123');
        DB::transaction(function()use($data,$hash,&$users,&$properties){
            foreach($data['users']as$u){
                $id=DB::table('pengguna')->insertGetId(['nama'=>$u['name'],'email'=>mb_strtolower($u['email']),'hp'=>$u['phone'],'password_hash'=>$hash,'peran'=>['tenant'=>'penyewa','owner'=>'pemilik','admin'=>'admin'][$u['role']],
                    'status'=>'aktif','hp_verified_at'=>now(),'nik_ciphertext'=>Crypt::encryptString($u['nik']),'nik_lookup_hash'=>hash_hmac('sha256',$u['nik'],config('app.key')),'created_at'=>now()]);$users[$u['id']]=$id;
                DB::table('verifikasi_identitas')->insert(['pengguna_id'=>$id,'provider'=>'data_uji','mode'=>'uji','status'=>'sesuai','reference'=>'SEED'.$id,'verified_at'=>now()]);
            }
            foreach($data['kos']as$k){
                $id=DB::table('kos')->insertGetId(['pemilik_id'=>$users[$k['ownerId']],'nama'=>$k['name'],'alamat'=>$k['address'],'kecamatan'=>$k['district'],'kelurahan'=>$k['subdistrict']??'','tipe'=>strtolower($k['type']),
                    'deskripsi'=>$k['description'],'peraturan'=>json_encode($k['rules'],JSON_UNESCAPED_UNICODE),'kontak'=>$k['contactPhone'],'lat'=>$k['lat'],'lng'=>$k['lng'],
                    'verifikasi'=>$k['status']==='verified'?'terverifikasi':($k['status']==='rejected'?'ditolak':'menunggu'),'terlihat'=>$k['status']==='verified','alasan_verifikasi'=>$k['verificationNote']?:null,'versi'=>1,'fasilitas_umum_json'=>json_encode($k['generalFacilities'],JSON_UNESCAPED_UNICODE)]);
                foreach($k['roomTypes']as$rt)DB::table('tipe_kamar')->insert(['kos_id'=>$id,'nama'=>$rt['name'],'fasilitas_json'=>json_encode($rt['facilities'],JSON_UNESCAPED_UNICODE),'kapasitas'=>$rt['totalRooms'],'harga_bulanan'=>$rt['pricePerMonth'],'deposit'=>$rt['depositAmount']]);
                foreach($k['images']as$i=>$url)DB::table('foto_kos')->insert(['kos_id'=>$id,'url'=>$url,'urutan'=>$i]);$properties[]=$id;
            }
        });
        // Histories are relational fixtures. No provider credentials or browser success are used.
        $rentStart=now('Asia/Jakarta')->subMonths(2)->toDateString();
        $room=DB::table('tipe_kamar')->where('kos_id',$properties[0])->first();
        $active=$this->historical($users['user-tenant-1'],$room,$rentStart);
        $completedRoom=DB::table('tipe_kamar')->where('kos_id',$properties[2]??$properties[0])->first();
        if($completedRoom){
            $tenantDone=$this->historical($users['user-tenant-1'],$completedRoom,now('Asia/Jakarta')->subMonths(5)->toDateString());
            DB::table('sewa')->where('pemesanan_id',$tenantDone)->update(['status'=>'selesai','tanggal_akhir_disepakati'=>now('Asia/Jakarta')->subMonths(4)->toDateString(),'tanggal_keluar_aktual'=>now('Asia/Jakarta')->subMonths(4)->toDateString()]);
        }
        $finished=$this->historical($users['user-tenant-2'],$room,now('Asia/Jakarta')->subMonths(4)->toDateString());
        DB::table('sewa')->where('pemesanan_id',$finished)->update(['status'=>'selesai','tanggal_akhir_disepakati'=>now('Asia/Jakarta')->subMonths(3)->toDateString(),'tanggal_keluar_aktual'=>now('Asia/Jakarta')->subMonths(3)->toDateString()]);
        $lease=DB::table('sewa')->where('pemesanan_id',$finished)->value('id');$dep=DB::table('deposit')->where('sewa_id',$lease)->first();
        if($dep)DB::table('pengembalian_deposit')->insert(['deposit_id'=>$dep->id,'nominal_kembali'=>$dep->nominal_diterima,'nominal_potongan'=>0,'status'=>'menunggu_transfer','bukti_privat'=>null,'transferred_at'=>null]);
        $review=DB::table('ulasan')->insertGetId(['sewa_id'=>$lease,'rating'=>5,'teks'=>'Kamar bersih dan pemilik responsif. Ulasan ini bagian dari data uji lokal.','status'=>'terlihat','versi'=>1]);
        app(BusinessEvents::class)->record($users['user-tenant-2'],'beri_ulasan','ulasan:'.$review);
        app(MaintenanceService::class)->run();app(OutboxWorker::class)->run();
        $this->command?->info('Data kos dan akun uji tersimpan. Sandi akun lokal: password123.');
    }

    private function historical(int $tenant,object $room,string $start):int
    {
        return DB::transaction(function()use($tenant,$room,$start){
            $id=DB::table('pemesanan')->insertGetId(['penyewa_id'=>$tenant,'tipe_kamar_id'=>$room->id,'kode'=>'PKSEED'.strtoupper(Str::random(10)),'idempotency_key'=>'seed:'.Str::uuid(),'tanggal_mulai'=>$start,
                'harga_snapshot'=>$room->harga_bulanan,'deposit_snapshot'=>$room->deposit,'komisi_basis_poin'=>config('papikos.commission_bps'),'status'=>'dikonfirmasi','tenggat_konfirmasi'=>now()->addHours(24),'tenggat_bayar'=>now()->addHours(24),'versi'=>1]);
            app(BusinessEvents::class)->record($tenant,'ajukan_pemesanan','pemesanan:'.$id);
            DB::table('reservasi_kamar')->insert(['pemesanan_id'=>$id,'status'=>'ditahan','expires_at'=>now()->addHours(24)]);
            $bill=DB::table('tagihan')->insertGetId(['pemesanan_id'=>$id,'jenis'=>'awal','periode'=>substr($start,0,7),'nominal'=>$room->harga_bulanan+$room->deposit,'status'=>'belum_lunas','due_at'=>now()]);
            DB::table('rincian_tagihan')->insert([['tagihan_id'=>$bill,'jenis'=>'sewa','nominal'=>$room->harga_bulanan],['tagihan_id'=>$bill,'jenis'=>'deposit','nominal'=>$room->deposit]]);
            $order='PKSEEDPAY'.strtoupper(Str::random(16));$a=DB::table('percobaan_pembayaran')->insertGetId(['tagihan_id'=>$bill,'order_id'=>$order,'idempotency_key'=>'seed:'.Str::uuid(),'nominal'=>$room->harga_bulanan+$room->deposit,'status'=>'pending','expires_at'=>now()->addHours(24),'needs_reconciliation'=>false]);
            app(PaymentService::class)->apply($a,['order_id'=>$order,'gross_amount'=>(string)($room->harga_bulanan+$room->deposit),'transaction_status'=>'settlement','transaction_id'=>'SEEDTX'.$id]);
            return $id;
        });
    }
}
