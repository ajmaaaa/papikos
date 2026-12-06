<?php

namespace Tests\Feature;

use App\Models\Pengguna;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\{Auth, DB, Hash, Storage};
use Tests\TestCase;

/**
 * Tes fitur Pengelolaan Kos (FR08–FR14).
 *
 * Cakupan: simpan kos, upload foto, validasi field, kepemilikan,
 * konflik versi, batas kapasitas, pengarsipan, dan verifikasi admin.
 *
 * Penulis: Adib Farhan Sihombing (2401020090)
 */
class KosManagementTest extends TestCase
{
    use RefreshDatabase;

    private int $serial = 0;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withCredentials();
        Storage::fake('local');
        config([
            'papikos.midtrans.server_key'  => 'test-server-key',
            'papikos.midtrans.client_key'  => 'test-client-key',
            'papikos.midtrans.production'  => false,
        ]);
    }

    // ─── Pembantu ────────────────────────────────────────────────────────────

    private function user(string $role = 'penyewa'): Pengguna
    {
        $n  = ++$this->serial;
        $id = DB::table('pengguna')->insertGetId([
            'nama'           => 'Pengguna ' . $n,
            'email'          => 'user' . $n . '@example.test',
            'hp'             => '0812345' . str_pad((string) $n, 5, '0', STR_PAD_LEFT),
            'password_hash'  => Hash::make('password123'),
            'peran'          => $role,
            'status'         => 'aktif',
            'hp_verified_at' => now(),
            'created_at'     => now(),
        ]);
        DB::table('verifikasi_identitas')->insert([
            'pengguna_id' => $id,
            'mode'        => 'uji',
            'provider'    => 'fixture',
            'status'      => 'sesuai',
            'verified_at' => now(),
        ]);
        return Pengguna::findOrFail($id);
    }

    private function signIn(Pengguna $u): void
    {
        Auth::logout();
        $this->postJson('/api/auth/login', [
            'identifier' => $u->email,
            'password'   => 'password123',
        ])->assertOk();
        $this->withCookie(config('session.cookie'), session()->getId());
    }

    /** Kembalikan URL foto yang sudah "tersimpan" di storage palsu milik $owner. */
    private function fakeStoredPhoto(Pengguna $owner): string
    {
        $path = 'kos/' . $owner->id . '/test-' . $this->serial . '.jpg';
        Storage::disk('local')->put($path, 'fake-content');
        return '/api/media/' . $path;
    }

    /** Payload default yang valid untuk POST /api/kos. */
    private function kosPayload(Pengguna $owner, array $overrides = []): array
    {
        // array_merge (bukan recursive) agar override seperti roomTypes:[] menimpa penuh
        return array_merge([
            'name'              => 'Kos Ujian',
            'address'           => 'Jl. Contoh No. 1, Tanjungpinang',
            'district'          => 'Bukit Bestari',
            'subdistrict'       => 'Tanjung Ayun Sakti',
            'type'              => 'Campur',
            'description'       => 'Deskripsi kos untuk pengujian fitur pengelolaan kos.',
            'contactPhone'      => '081234567890',
            'rules'             => ['Dilarang merokok', 'Tamu hingga pukul 21.00'],
            'lat'               => 0.89848,
            'lng'               => 104.46912,
            'images'            => $overrides['images'] ?? [$this->fakeStoredPhoto($owner)],
            'generalFacilities' => ['Parkir', 'CCTV'],
            'roomTypes'         => [[
                'id'            => null,
                'name'          => 'Standard',
                'totalRooms'    => 3,
                'pricePerMonth' => 1000000,
                'depositAmount' => 200000,
                'facilities'    => ['AC', 'WiFi'],
            ]],
        ], $overrides);
    }

    // ─── Tes 1: Pemilik dapat menyimpan kos baru ─────────────────────────────

    public function test_pemilik_dapat_menyimpan_kos_baru(): void
    {
        $owner = $this->user('pemilik');
        $this->signIn($owner);

        $r = $this->postJson('/api/kos', $this->kosPayload($owner))
            ->assertOk();

        $id = $r->json('id');
        // Kos harus langsung masuk status "menunggu" dan tidak terlihat publik
        $this->assertDatabaseHas('kos', [
            'id'         => $id,
            'pemilik_id' => $owner->id,
            'verifikasi' => 'menunggu',
            'terlihat'   => false,
            'versi'      => 1,
        ]);
        $this->assertDatabaseHas('tipe_kamar', ['kos_id' => $id, 'nama' => 'Standard']);
        $this->assertDatabaseHas('foto_kos',   ['kos_id' => $id]);
    }

    // ─── Tes 2: Foto kos dapat diupload dan URL dikembalikan ─────────────────

    public function test_foto_baru_disimpan_privat_dan_hanya_publik_setelah_disetujui(): void
    {
        $owner = $this->user('pemilik');
        $admin = $this->user('admin');
        $anotherOwner = $this->user('pemilik');
        $this->signIn($owner);

        $jpeg = UploadedFile::fake()->image('camera.jpg', 40, 30)->get();
        $metadata = 'Exif' . "\0\0" . 'fixture GPS metadata';
        $file = UploadedFile::fake()->createWithContent('camera.jpg', substr($jpeg, 0, 2) . "\xFF\xE1" . pack('n', strlen($metadata) + 2) . $metadata . substr($jpeg, 2));
        $url = $this->post('/api/media/photos', ['photos' => [$file]], ['Accept' => 'application/json'])->assertOk()->json('urls.0');
        $key = substr($url, strlen('/api/media/'));
        $this->assertStringStartsWith("/api/media/kos/{$owner->id}/", $url);
        Storage::disk('local')->assertExists($key);
        $this->assertStringNotContainsString($metadata, Storage::disk('local')->get($key));
        $this->assertFileDoesNotExist(public_path('storage/' . $key));
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/jpeg');

        $this->signIn($admin);
        $this->get($url)->assertNotFound(); // Unattached upload belongs to its owner only.
        $this->signIn($anotherOwner);
        $this->get($url)->assertNotFound();
        $this->postJson('/api/kos', $this->kosPayload($anotherOwner, ['images' => [$url]]))->assertUnprocessable();

        $this->signIn($owner);
        $id = $this->postJson('/api/kos', $this->kosPayload($owner, ['images' => [$url]]))->assertOk()->json('id');
        $this->postJson('/api/auth/logout')->assertOk();
        $this->get($url)->assertNotFound();
        $this->getJson('/api/bootstrap')->assertJsonPath('kostList', [])->assertJsonPath('users', []);

        $this->signIn($admin);
        $this->get($url)->assertOk();
        $this->postJson("/api/kos/$id/verification", ['status' => 'verified', 'version' => 1])->assertOk();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->get($url)->assertOk()->assertHeader('Cache-Control', 'no-store, private');
        $this->getJson('/api/bootstrap')->assertJsonPath('kostList.0.images', [$url])->assertJsonPath('users', [])
            ->assertJsonMissing(['email' => $owner->email])->assertJsonMissing(['phone' => $owner->hp]);

        $this->signIn($owner);
        $this->postJson("/api/kos/$id/status", ['action' => 'visibility'])->assertOk();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->get($url)->assertNotFound();

        $this->signIn($owner);
        $this->postJson("/api/kos/$id/status", ['action' => 'visibility'])->assertOk();
        $newUrl = $this->post('/api/media/photos', ['photos' => [UploadedFile::fake()->image('new.png')]], ['Accept' => 'application/json'])
            ->assertOk()->json('urls.0');
        $payload = $this->kosPayload($owner, ['images' => [$url, $newUrl], 'version' => 4]);
        $payload['roomTypes'][0]['id'] = (int) DB::table('tipe_kamar')->where('kos_id', $id)->value('id');
        $this->putJson("/api/kos/$id", $payload)->assertOk();
        $this->assertDatabaseHas('kos', ['id' => $id, 'verifikasi' => 'menunggu', 'terlihat' => false, 'versi' => 5]);
        $this->postJson('/api/auth/logout')->assertOk();
        $this->get($newUrl)->assertNotFound();
        $this->signIn($admin);
        $this->get($newUrl)->assertOk()->assertHeader('Content-Type', 'image/png');
    }

    public function test_galeri_menampilkan_foto_yang_disimpan_sesuai_urutan_tanpa_duplikat(): void
    {
        $owner = $this->user('pemilik');
        $admin = $this->user('admin');
        $this->signIn($owner);
        $photos = [];
        for ($i = 1; $i <= 10; $i++) {
            $path = "kos/{$owner->id}/galeri-$i.jpg";
            Storage::disk('local')->put($path, 'image');
            $photos[] = '/api/media/' . $path;
        }
        $this->postJson('/api/kos', $this->kosPayload($owner, ['images' => [...$photos, $photos[0] . '.jpg']]))
            ->assertUnprocessable()->assertJsonValidationErrors('images');
        $this->postJson('/api/kos', $this->kosPayload($owner, ['images' => [$photos[0], $photos[0]]]))
            ->assertUnprocessable()->assertJsonValidationErrors('images.1');

        $id = $this->postJson('/api/kos', $this->kosPayload($owner, ['images' => $photos]))->assertOk()->json('id');
        $this->signIn($admin);
        $this->postJson("/api/kos/$id/verification", ['status' => 'verified', 'version' => 1])->assertOk();
        // Historical records could contain duplicates or blank photo URLs.
        DB::table('foto_kos')->insert([
            ['kos_id' => $id, 'url' => $photos[3], 'urutan' => 10],
            ['kos_id' => $id, 'url' => ' ', 'urutan' => 11],
        ]);
        $this->getJson('/api/bootstrap')->assertOk()->assertJsonPath('kostList.0.images', $photos);
    }

    // ─── Tes 3: saveKos menolak field wajib yang kosong ──────────────────────

    public function test_saveKos_menolak_field_wajib_yang_kosong(): void
    {
        $owner = $this->user('pemilik');
        $this->signIn($owner);

        // name kosong
        $this->postJson('/api/kos', $this->kosPayload($owner, ['name' => '']))
            ->assertUnprocessable();

        // description kosong
        $this->postJson('/api/kos', $this->kosPayload($owner, ['description' => '']))
            ->assertUnprocessable();

        // roomTypes kosong → minimal 1 tipe kamar
        $this->postJson('/api/kos', $this->kosPayload($owner, ['roomTypes' => []]))
            ->assertUnprocessable();

        // images kosong → minimal 1 foto
        $this->postJson('/api/kos', $this->kosPayload($owner, ['images' => []]))
            ->assertUnprocessable();

        // district tidak valid
        $this->postJson('/api/kos', $this->kosPayload($owner, ['district' => 'Kecamatan Tidak Ada']))
            ->assertUnprocessable();
    }

    public function test_url_bebas_dan_berkas_rusak_ditolak(): void
    {
        $owner = $this->user('pemilik');
        $this->signIn($owner);
        $this->postJson('/api/kos', $this->kosPayload($owner, ['images' => ['https://example.test/image.jpg']]))->assertUnprocessable();
        $file = UploadedFile::fake()->createWithContent('broken.jpg', "\xFF\xD8\xFF\xE0" . str_repeat("\0", 16));
        $this->post('/api/media/photos', ['photos' => [$file]], ['Accept' => 'application/json'])->assertUnprocessable();
        $this->assertSame([], Storage::disk('local')->allFiles('kos'));
    }

    // ─── Tes 4: saveKos menolak nama tipe kamar duplikat ─────────────────────

    public function test_saveKos_menolak_nama_tipe_kamar_duplikat(): void
    {
        $owner = $this->user('pemilik');
        $this->signIn($owner);

        $payload = $this->kosPayload($owner, [
            'roomTypes' => [
                ['id' => null, 'name' => 'Standard', 'totalRooms' => 2, 'pricePerMonth' => 1000000, 'depositAmount' => 200000, 'facilities' => ['AC']],
                ['id' => null, 'name' => 'Standard', 'totalRooms' => 1, 'pricePerMonth' => 800000,  'depositAmount' => 150000, 'facilities' => []],
            ],
        ]);

        $this->postJson('/api/kos', $payload)->assertUnprocessable();
    }

    // ─── Tes 5: Pemilik tidak dapat mengedit kos milik pemilik lain ──────────

    public function test_pemilik_tidak_dapat_edit_kos_milik_pemilik_lain(): void
    {
        $owner1 = $this->user('pemilik');
        $owner2 = $this->user('pemilik');

        // Buat kos untuk owner1 langsung di DB
        $kosId = DB::table('kos')->insertGetId([
            'pemilik_id'          => $owner1->id,
            'nama'                => 'Kos owner1',
            'alamat'              => 'Tanjungpinang',
            'kecamatan'           => 'Bukit Bestari',
            'kelurahan'           => '',
            'tipe'                => 'campur',
            'deskripsi'           => 'Kos untuk tes kepemilikan',
            'peraturan'           => '["Jaga kebersihan"]',
            'kontak'              => '081234567890',
            'lat'                 => 0.89848,
            'lng'                 => 104.46912,
            'verifikasi'          => 'menunggu',
            'terlihat'            => false,
            'versi'               => 1,
            'fasilitas_umum_json' => '[]',
        ]);
        $photoUrl1 = $this->fakeStoredPhoto($owner1);
        DB::table('foto_kos')->insert(['kos_id' => $kosId, 'url' => $photoUrl1, 'urutan' => 0]);
        DB::table('tipe_kamar')->insert([
            'kos_id'          => $kosId,
            'nama'            => 'Standard',
            'kapasitas'       => 1,
            'harga_bulanan'   => 1000000,
            'deposit'         => 200000,
            'fasilitas_json'  => '[]',
        ]);

        // Login sebagai owner2 dan coba edit kos owner1
        $this->signIn($owner2);
        $this->putJson('/api/kos/' . $kosId, $this->kosPayload($owner2, ['version' => 1]))
            ->assertForbidden();
    }

    // ─── Tes 6: Konflik versi ditolak saat update ────────────────────────────

    public function test_konflik_versi_ditolak_saat_update(): void
    {
        $owner = $this->user('pemilik');
        $this->signIn($owner);

        // Buat kos baru (versi akan menjadi 1 di DB)
        $r = $this->postJson('/api/kos', $this->kosPayload($owner))->assertOk();
        $kosId = $r->json('id');

        // Kirim version=99 yang tidak cocok dengan versi di DB (1)
        $this->putJson('/api/kos/' . $kosId, $this->kosPayload($owner, ['version' => 99]))
            ->assertUnprocessable();
    }

    // ─── Tes 7: Kapasitas tidak boleh kurang dari kamar yang dialokasikan ────

    public function test_kapasitas_tidak_boleh_kurang_dari_kamar_yang_dialokasikan(): void
    {
        $owner  = $this->user('pemilik');
        $tenant = $this->user('penyewa');
        $this->signIn($owner);

        // Buat kos dengan 3 kamar via API
        $r = $this->postJson('/api/kos', $this->kosPayload($owner))->assertOk();
        $kosId    = $r->json('id');
        $roomType = DB::table('tipe_kamar')->where('kos_id', $kosId)->first();

        // Simulasikan 1 kamar terisi (sewa aktif) dengan insert langsung
        $pemesananId = DB::table('pemesanan')->insertGetId([
            'penyewa_id'        => $tenant->id,
            'tipe_kamar_id'     => $roomType->id,
            'kode'              => 'PKTEST001',
            'idempotency_key'   => $tenant->id . ':test-alloc-uuid-01',
            'tanggal_mulai'     => now()->toDateString(),
            'harga_snapshot'    => 1000000,
            'deposit_snapshot'  => 200000,
            'komisi_basis_poin' => 500,
            'status'            => 'dikonfirmasi',
            'tenggat_konfirmasi' => now()->addDay(),
            'alasan'            => '',
            'versi'             => 1,
        ]);
        DB::table('sewa')->insert([
            'pemesanan_id'         => $pemesananId,
            'status'               => 'aktif',
            'tanggal_mulai'        => now()->toDateString(),
            'ambang_tunggakan_hari' => 30,
        ]);

        // Coba kurangi kapasitas ke 0 (di bawah 1 yang sudah dialokasikan)
        $payload = $this->kosPayload($owner, [
            'version'   => 1,
            'roomTypes' => [[
                'id'            => $roomType->id,
                'name'          => 'Standard',
                'totalRooms'    => 0,    // < 1 dialokasikan → harus ditolak
                'pricePerMonth' => 1000000,
                'depositAmount' => 200000,
                'facilities'    => ['AC'],
            ]],
        ]);
        $this->putJson('/api/kos/' . $kosId, $payload)->assertUnprocessable();
    }

    // ─── Tes 8: Kos dapat diarsipkan jika tidak ada proses berjalan ──────────

    public function test_kos_dapat_diarsipkan_tanpa_pemesanan_berjalan(): void
    {
        $owner = $this->user('pemilik');
        $this->signIn($owner);

        $r = $this->postJson('/api/kos', $this->kosPayload($owner))->assertOk();
        $kosId = $r->json('id');

        $this->postJson('/api/kos/' . $kosId . '/status', ['action' => 'archive'])
            ->assertOk();

        // archived_at harus terisi (tidak null)
        $this->assertDatabaseMissing('kos', ['id' => $kosId, 'archived_at' => null]);
    }

    // ─── Tes 9: Admin dapat menyetujui kos ───────────────────────────────────

    public function test_admin_dapat_menyetujui_kos(): void
    {
        $owner = $this->user('pemilik');
        $admin = $this->user('admin');
        $this->signIn($owner);

        $r = $this->postJson('/api/kos', $this->kosPayload($owner))->assertOk();
        $kosId = $r->json('id');

        $this->signIn($admin);
        $this->postJson('/api/kos/' . $kosId . '/verification', [
            'status'  => 'verified',
            'note'    => null,
            'version' => 1,
        ])->assertOk();

        $this->assertDatabaseHas('kos', [
            'id'         => $kosId,
            'verifikasi' => 'terverifikasi',
            'terlihat'   => true,
        ]);
    }

    // ─── Tes 10: Admin wajib mengisi alasan saat menolak kos ─────────────────

    public function test_admin_wajib_mengisi_alasan_saat_menolak_kos(): void
    {
        $owner = $this->user('pemilik');
        $admin = $this->user('admin');
        $this->signIn($owner);

        $r = $this->postJson('/api/kos', $this->kosPayload($owner))->assertOk();
        $kosId = $r->json('id');

        $this->signIn($admin);

        // Penolakan tanpa alasan → wajib gagal (FR11)
        $this->postJson('/api/kos/' . $kosId . '/verification', [
            'status'  => 'rejected',
            'note'    => '',
            'version' => 1,
        ])->assertUnprocessable();

        // Penolakan dengan alasan → harus berhasil
        $this->postJson('/api/kos/' . $kosId . '/verification', [
            'status'  => 'rejected',
            'note'    => 'Foto tidak jelas, mohon upload ulang foto yang lebih terang.',
            'version' => 1,
        ])->assertOk();

        $this->assertDatabaseHas('kos', ['id' => $kosId, 'verifikasi' => 'ditolak']);
    }

    // ─── Tes 11: Edit non-material tidak mereset status kos ──────────────────

    public function test_edit_non_material_tidak_mereset_status_kos(): void
    {
        $owner = $this->user('pemilik');
        $admin = $this->user('admin');
        $this->signIn($owner);

        // Buat kos dan verifikasi oleh admin
        $r = $this->postJson('/api/kos', $this->kosPayload($owner))->assertOk();
        $kosId = $r->json('id');
        $this->signIn($admin);
        $this->postJson('/api/kos/' . $kosId . '/verification', [
            'status'  => 'verified',
            'note'    => null,
            'version' => 1,
        ])->assertOk();

        // Kos sekarang terverifikasi dan terlihat
        $this->assertDatabaseHas('kos', ['id' => $kosId, 'verifikasi' => 'terverifikasi', 'terlihat' => true]);

        // Pemilik edit hanya deskripsi dan kontak (non-material) — versi DB sekarang 2
        $this->signIn($owner);
        $this->putJson('/api/kos/' . $kosId, $this->kosPayload($owner, [
            'version'     => 2,
            'description' => 'Deskripsi diperbarui tanpa mengubah harga maupun lokasi.',
            'contactPhone'=> '08999999999',
            // nama, address, district, type, lat, lng, roomTypes (id+harga sama) tidak berubah
            'roomTypes'   => [[
                'id'            => DB::table('tipe_kamar')->where('kos_id', $kosId)->value('id'),
                'name'          => 'Standard',
                'totalRooms'    => 3,
                'pricePerMonth' => 1000000, // sama
                'depositAmount' => 200000,  // sama
                'facilities'    => ['AC', 'WiFi'],
            ]],
        ]))->assertOk();

        // Status TIDAK boleh berubah ke 'menunggu' (FR12: bukan perubahan material)
        $this->assertDatabaseHas('kos', [
            'id'         => $kosId,
            'verifikasi' => 'terverifikasi',
            'terlihat'   => true,
            'versi'      => 3,
        ]);
    }

    // ─── Tes 12: Edit material memicu verifikasi ulang ───────────────────────

    public function test_edit_material_memicu_verifikasi_ulang(): void
    {
        $owner = $this->user('pemilik');
        $admin = $this->user('admin');
        $this->signIn($owner);

        // Buat kos dan verifikasi oleh admin
        $r = $this->postJson('/api/kos', $this->kosPayload($owner))->assertOk();
        $kosId = $r->json('id');
        $this->signIn($admin);
        $this->postJson('/api/kos/' . $kosId . '/verification', [
            'status'  => 'verified',
            'note'    => null,
            'version' => 1,
        ])->assertOk();

        // Pemilik ubah harga (field material) — versi DB sekarang 2
        $this->signIn($owner);
        $this->putJson('/api/kos/' . $kosId, $this->kosPayload($owner, [
            'version'  => 2,
            'roomTypes'=> [[
                'id'            => DB::table('tipe_kamar')->where('kos_id', $kosId)->value('id'),
                'name'          => 'Standard',
                'totalRooms'    => 3,
                'pricePerMonth' => 1500000, // NAIK — material
                'depositAmount' => 200000,
                'facilities'    => ['AC', 'WiFi'],
            ]],
        ]))->assertOk();

        // Status HARUS kembali ke 'menunggu' dan kos tersembunyi (FR12)
        $this->assertDatabaseHas('kos', [
            'id'         => $kosId,
            'verifikasi' => 'menunggu',
            'terlihat'   => false,
            'versi'      => 3,
        ]);
    }
}
