<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $enums = [
        'pengguna.peran' => ['penyewa', 'pemilik', 'admin'],
        'pengguna.status' => ['tertunda', 'aktif', 'nonaktif'],
        'verifikasi_identitas.mode' => ['uji', 'produksi'],
        'verifikasi_identitas.status' => ['menunggu', 'sesuai', 'tidak_sesuai', 'gagal_layanan'],
        'token_akun.jenis' => ['otp', 'reset_sandi', 'email_baru', 'hp_baru'],
        'kos.tipe' => ['putra', 'putri', 'campur'],
        'kos.verifikasi' => ['draft', 'menunggu', 'terverifikasi', 'ditolak'],
        'pemesanan.status' => ['menunggu_konfirmasi', 'dikonfirmasi', 'pembatalan_diproses', 'ditolak', 'dibatalkan', 'kedaluwarsa', 'terbayar'],
        'reservasi_kamar.status' => ['ditahan', 'direkonsiliasi', 'dikonversi', 'dilepas'],
        'sewa.status' => ['terjadwal', 'aktif', 'selesai'],
        'pengajuan_keluar.status' => ['menunggu', 'disetujui', 'ditolak', 'ditarik'],
        'tagihan.jenis' => ['awal', 'bulanan'],
        'tagihan.status' => ['belum_lunas', 'lunas', 'ditutup', 'dipersengketakan'],
        'rincian_tagihan.jenis' => ['sewa', 'deposit'],
        'percobaan_pembayaran.status' => ['dibuat', 'tidak_pasti', 'pending', 'settlement', 'capture', 'deny', 'cancel', 'expire', 'failure', 'refund', 'partial_refund', 'chargeback', 'partial_chargeback'],
        'buku_besar.akun' => ['kas_gateway', 'utang_pemilik', 'deposit_titipan', 'komisi', 'refund_dibayar', 'koreksi'],
        'pencairan.status' => ['menunggu', 'diproses', 'berhasil', 'gagal'],
        'kasus_refund.status' => ['ditinjau', 'disetujui', 'diproses', 'berhasil', 'gagal', 'ditolak'],
        'pengembalian_deposit.status' => ['menunggu_transfer', 'diproses', 'berhasil', 'gagal', 'selesai_tanpa_transfer'],
        'ulasan.status' => ['terlihat', 'disembunyikan', 'dihapus'],
        'pengaduan.status' => ['diproses', 'selesai', 'ditolak'],
        'pengiriman_notifikasi.kanal' => ['email', 'whatsapp'],
        'pengiriman_notifikasi.status' => ['menunggu', 'terkirim', 'gagal'],
    ];

    public function up(): void
    {
        $tables = json_decode(file_get_contents(database_path('reference/relational-model.json')), true);
        $done = [];
        while (count($done) < count($tables)) {
            foreach ($tables as $table) {
                if (in_array($table['table'], $done)) continue;
                $parents = array_column($table['fks'], 'target');
                if (array_diff($parents, $done)) continue;
                Schema::create($table['table'], function (Blueprint $b) use ($table) {
                    $b->engine = 'InnoDB';
                    $b->charset = 'utf8mb4';
                    $b->collation = 'utf8mb4_unicode_ci';
                    $fks = array_column($table['fks'], null, 'column');
                    $indexed = [];
                    foreach ($table['unique'] as $u) if (!$u['partial']) $indexed = array_merge($indexed, $u['columns']);
                    foreach ($table['columns'] as $column) {
                        $name = $column['name'];
                        $enum = $this->enums[$table['table'].'.'.$name] ?? null;
                        if ($column['pk']) { $b->id($name); continue; }
                        if (isset($fks[$name])) $c = $b->unsignedBigInteger($name);
                        elseif ($enum) $c = $b->enum($name, $enum);
                        elseif (in_array($name, ['tanggal_mulai', 'tanggal_usulan', 'tanggal_akhir_disepakati', 'tanggal_keluar_aktual', 'tanggal_efektif'])) $c = $b->date($name);
                        elseif (str_ends_with($name, '_at') || $name === 'tanggal_pengajuan' || str_starts_with($name, 'tenggat_')) $c = $b->dateTime($name);
                        elseif (in_array($name, ['terlihat', 'pengecualian_h30', 'needs_reconciliation', 'valid_signature'])) $c = $b->boolean($name);
                        elseif ($column['type'] === 'INTEGER') $c = $b->unsignedBigInteger($name);
                        elseif ($column['type'] === 'REAL') $c = $b->decimal($name, 10, 7);
                        elseif (in_array($name, $indexed)) $c = $b->string($name, 191);
                        else $c = $b->text($name);
                        if (!$column['required']) $c->nullable();
                        if ($column['default'] !== null) $c->default($column['default']);
                    }
                    foreach ($table['fks'] as $f) $b->foreign($f['column'])->references($f['target_column'])->on($f['target'])->restrictOnDelete();
                    foreach ($table['unique'] as $u) if (!$u['partial']) $b->unique($u['columns']);
                    if ($table['table'] === 'kos') {
                        $b->string('kelurahan', 100)->default('');
                        $b->text('fasilitas_umum_json')->nullable();
                    }
                    if ($table['table'] === 'pencairan') $b->text('bukti_privat')->nullable();
                    if ($table['table'] === 'pengajuan_keluar') {
                        $b->unsignedBigInteger('sewa_berjalan_id')->nullable()->virtualAs("CASE WHEN status IN ('menunggu','disetujui') THEN sewa_id ELSE NULL END");
                        $b->unique('sewa_berjalan_id');
                    }
                    if ($table['table'] === 'percobaan_pembayaran') {
                        $b->unsignedBigInteger('tagihan_berjalan_id')->nullable()->virtualAs("CASE WHEN status IN ('dibuat','tidak_pasti','pending') THEN tagihan_id ELSE NULL END");
                        $b->unique('tagihan_berjalan_id');
                    }
                    foreach (['status', 'due_at', 'expires_at', 'created_at'] as $name) {
                        if (in_array($name, array_column($table['columns'], 'name'))) $b->index($name, $table['table'].'_'.$name.'_idx');
                    }
                });
                $done[] = $table['table'];
            }
        }
        if (DB::getDriverName() === 'mysql') {
            foreach ([
                'kos' => ['lat BETWEEN -90 AND 90', 'lng BETWEEN -180 AND 180'],
                'tipe_kamar' => ['harga_bulanan > 0'],
                'pemesanan' => ['harga_snapshot > 0', 'komisi_basis_poin <= 10000'],
                'tagihan' => ['nominal > 0'],
                'buku_besar' => ['(debit > 0 AND kredit = 0) OR (kredit > 0 AND debit = 0)'],
                'ulasan' => ['rating BETWEEN 1 AND 5'],
                'sewa' => ["status <> 'selesai' OR tanggal_keluar_aktual IS NOT NULL"],
                'pengembalian_deposit' => ["nominal_potongan = 0 OR LENGTH(alasan_potongan) > 0"],
            ] as $table => $checks) foreach ($checks as $i => $check) DB::statement("ALTER TABLE `$table` ADD CONSTRAINT `{$table}_check_$i` CHECK ($check)");
        }
        DB::statement("CREATE VIEW ketersediaan AS SELECT t.id AS tipe_kamar_id, t.kapasitas,
            (SELECT COUNT(*) FROM sewa s JOIN pemesanan p ON p.id=s.pemesanan_id WHERE p.tipe_kamar_id=t.id AND s.status IN ('terjadwal','aktif')) AS dialokasikan,
            (SELECT COUNT(*) FROM reservasi_kamar r JOIN pemesanan p ON p.id=r.pemesanan_id WHERE p.tipe_kamar_id=t.id AND r.status IN ('ditahan','direkonsiliasi')) AS ditahan,
            t.kapasitas - (SELECT COUNT(*) FROM sewa s JOIN pemesanan p ON p.id=s.pemesanan_id WHERE p.tipe_kamar_id=t.id AND s.status IN ('terjadwal','aktif'))
            - (SELECT COUNT(*) FROM reservasi_kamar r JOIN pemesanan p ON p.id=r.pemesanan_id WHERE p.tipe_kamar_id=t.id AND r.status IN ('ditahan','direkonsiliasi')) AS tersedia FROM tipe_kamar t");
    }

    public function down(): void
    {
        DB::statement('DROP VIEW IF EXISTS ketersediaan');
        Schema::disableForeignKeyConstraints();
        foreach (json_decode(file_get_contents(database_path('reference/relational-model.json')), true) as $table) Schema::dropIfExists($table['table']);
        Schema::enableForeignKeyConstraints();
    }
};
