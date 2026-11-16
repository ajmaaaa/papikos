<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\{DB,Schema};
use Tests\TestCase;

class ScheduledCancellationMigrationTest extends TestCase
{
    use DatabaseMigrations;

    public function test_upgrade_and_safe_rollback_preserve_lease_relations_and_availability_view():void
    {
        // The rollback rebuilds SQLite's enum CHECK via PRAGMA; MySQL alters the enum in place.
        if (DB::getDriverName() !== 'sqlite') $this->markTestSkipped('SQLite-specific enum rebuild and foreign_key_check.');
        $owner=DB::table('pengguna')->insertGetId(['nama'=>'Pemilik','email'=>'owner@test.test','password_hash'=>'test','peran'=>'pemilik','status'=>'aktif','created_at'=>now()]);
        $tenant=DB::table('pengguna')->insertGetId(['nama'=>'Penyewa','email'=>'tenant@test.test','password_hash'=>'test','peran'=>'penyewa','status'=>'aktif','created_at'=>now()]);
        $kos=DB::table('kos')->insertGetId(['pemilik_id'=>$owner,'nama'=>'Kos uji','alamat'=>'Tanjungpinang','kecamatan'=>'Bukit Bestari','kelurahan'=>'','tipe'=>'campur','deskripsi'=>'Uji migrasi','peraturan'=>'[]','kontak'=>'081234567890','lat'=>0,'lng'=>0,'verifikasi'=>'terverifikasi','terlihat'=>true]);
        $room=DB::table('tipe_kamar')->insertGetId(['kos_id'=>$kos,'nama'=>'Kamar','fasilitas_json'=>'[]','kapasitas'=>1,'harga_bulanan'=>1000000,'deposit'=>200000]);
        $booking=DB::table('pemesanan')->insertGetId(['penyewa_id'=>$tenant,'tipe_kamar_id'=>$room,'kode'=>'PKMIGRATION','idempotency_key'=>'migration','tanggal_mulai'=>'2026-12-01','harga_snapshot'=>1000000,'deposit_snapshot'=>200000,'komisi_basis_poin'=>500,'status'=>'terbayar','tenggat_konfirmasi'=>now()]);
        $lease=DB::table('sewa')->insertGetId(['pemesanan_id'=>$booking,'status'=>'terjadwal','tanggal_mulai'=>'2026-12-01','ambang_tunggakan_hari'=>30]);
        DB::table('deposit')->insert(['sewa_id'=>$lease,'nominal_diterima'=>200000]);
        DB::table('tagihan')->insert(['pemesanan_id'=>$booking,'sewa_id'=>$lease,'jenis'=>'awal','periode'=>'2026-12','nominal'=>1200000,'status'=>'lunas','due_at'=>now()]);
        $migration=require database_path('migrations/2026_10_18_000002_add_scheduled_cancellation.php');
        $migration->down();$this->assertFalse(Schema::hasColumn('pemesanan','kebijakan_pembatalan_snapshot'));
        $migration->up();$migration->up();
        $this->assertTrue(Schema::hasColumn('pemesanan','hasil_pembatalan_snapshot'));
        $this->assertDatabaseHas('sewa',['id'=>$lease,'status'=>'terjadwal']);$this->assertDatabaseHas('deposit',['sewa_id'=>$lease,'nominal_diterima'=>200000]);
        $this->assertDatabaseHas('tagihan',['sewa_id'=>$lease,'status'=>'lunas']);
        $this->assertSame(0,(int)DB::table('ketersediaan')->where('tipe_kamar_id',$room)->value('tersedia'));
        $this->assertSame([],DB::select('PRAGMA foreign_key_check'));$this->assertSame(1,(int)DB::scalar('PRAGMA foreign_keys'));
        try{
            DB::table('sewa')->where('id',$lease)->update(['status'=>'dibatalkan']);
            $this->assertSame(1,(int)DB::table('ketersediaan')->where('tipe_kamar_id',$room)->value('tersedia'));
            try{$migration->down();$this->fail('Rollback would discard a canceled status');}catch(\RuntimeException $e){$this->assertStringContainsString('Rollback ditolak',$e->getMessage());}
            try{DB::table('sewa')->where('id',$lease)->update(['status'=>'unknown']);$this->fail('Invalid status accepted');}catch(\Illuminate\Database\QueryException $e){$this->assertDatabaseHas('sewa',['id'=>$lease,'status'=>'dibatalkan']);}
        }finally{DB::table('sewa')->where('id',$lease)->update(['status'=>'terjadwal']);}
    }
}
