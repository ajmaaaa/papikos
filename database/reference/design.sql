-- Reference relational model (SQLite 3). Not a production migration.
-- Money is integer rupiah; timestamps are UTC ISO-8601; UI timezone Asia/Jakarta.
PRAGMA foreign_keys = ON;

CREATE TABLE pengguna (
 id INTEGER PRIMARY KEY, nama TEXT NOT NULL,
 email TEXT NOT NULL UNIQUE, hp TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL,
 peran TEXT NOT NULL CHECK(peran IN ('penyewa','pemilik','admin')),
 status TEXT NOT NULL CHECK(status IN ('tertunda','aktif','nonaktif')),
 nik_ciphertext TEXT, nik_lookup_hash TEXT UNIQUE,
 created_at TEXT NOT NULL
);
CREATE TABLE verifikasi_identitas (
 id INTEGER PRIMARY KEY, pengguna_id INTEGER NOT NULL REFERENCES pengguna(id),
 provider TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('uji','produksi')),
 status TEXT NOT NULL CHECK(status IN ('menunggu','sesuai','tidak_sesuai','gagal_layanan')),
 reference TEXT, verified_at TEXT
);
CREATE TABLE token_akun (
 id INTEGER PRIMARY KEY, pengguna_id INTEGER NOT NULL REFERENCES pengguna(id),
 jenis TEXT NOT NULL CHECK(jenis IN ('otp','reset_sandi','email_baru','hp_baru')),
 token_hash TEXT NOT NULL UNIQUE, expires_at TEXT NOT NULL,
 used_at TEXT, attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts >= 0)
);
CREATE TABLE sesi (
 id INTEGER PRIMARY KEY, pengguna_id INTEGER NOT NULL REFERENCES pengguna(id),
 token_hash TEXT NOT NULL UNIQUE, expires_at TEXT NOT NULL, revoked_at TEXT
);
CREATE TABLE kos (
 id INTEGER PRIMARY KEY, pemilik_id INTEGER NOT NULL REFERENCES pengguna(id),
 nama TEXT NOT NULL, alamat TEXT NOT NULL, kecamatan TEXT NOT NULL,
 tipe TEXT NOT NULL CHECK(tipe IN ('putra','putri','campur')),
 deskripsi TEXT NOT NULL, peraturan TEXT NOT NULL, kontak TEXT NOT NULL,
 lat REAL NOT NULL CHECK(lat BETWEEN -90 AND 90),
 lng REAL NOT NULL CHECK(lng BETWEEN -180 AND 180),
 verifikasi TEXT NOT NULL CHECK(verifikasi IN ('draft','menunggu','terverifikasi','ditolak')),
 terlihat INTEGER NOT NULL DEFAULT 0 CHECK(terlihat IN (0,1)),
 alasan_verifikasi TEXT, versi INTEGER NOT NULL DEFAULT 1, archived_at TEXT
);
CREATE TABLE tipe_kamar (
 id INTEGER PRIMARY KEY, kos_id INTEGER NOT NULL REFERENCES kos(id), nama TEXT NOT NULL,
 fasilitas_json TEXT NOT NULL, kapasitas INTEGER NOT NULL CHECK(kapasitas >= 0),
 harga_bulanan INTEGER NOT NULL CHECK(harga_bulanan > 0),
 deposit INTEGER NOT NULL DEFAULT 0 CHECK(deposit >= 0), archived_at TEXT,
 UNIQUE(kos_id,nama)
);
CREATE TABLE foto_kos (
 id INTEGER PRIMARY KEY, kos_id INTEGER NOT NULL REFERENCES kos(id),
 tipe_kamar_id INTEGER REFERENCES tipe_kamar(id), url TEXT NOT NULL, urutan INTEGER NOT NULL
);
CREATE TABLE pemesanan (
 id INTEGER PRIMARY KEY, penyewa_id INTEGER NOT NULL REFERENCES pengguna(id),
 tipe_kamar_id INTEGER NOT NULL REFERENCES tipe_kamar(id),
 kode TEXT NOT NULL UNIQUE, idempotency_key TEXT NOT NULL UNIQUE,
 tanggal_mulai TEXT NOT NULL, harga_snapshot INTEGER NOT NULL CHECK(harga_snapshot > 0),
 deposit_snapshot INTEGER NOT NULL CHECK(deposit_snapshot >= 0),
 komisi_basis_poin INTEGER NOT NULL CHECK(komisi_basis_poin BETWEEN 0 AND 10000),
 status TEXT NOT NULL CHECK(status IN ('menunggu_konfirmasi','dikonfirmasi','pembatalan_diproses','ditolak','dibatalkan','kedaluwarsa','terbayar')),
 tenggat_konfirmasi TEXT NOT NULL, tenggat_bayar TEXT, alasan TEXT, versi INTEGER NOT NULL DEFAULT 1,
 kebijakan_pembatalan_snapshot TEXT, hasil_pembatalan_snapshot TEXT
);
CREATE TABLE reservasi_kamar (
 id INTEGER PRIMARY KEY, pemesanan_id INTEGER NOT NULL UNIQUE REFERENCES pemesanan(id),
 status TEXT NOT NULL CHECK(status IN ('ditahan','direkonsiliasi','dikonversi','dilepas')),
 expires_at TEXT NOT NULL, released_at TEXT
);
CREATE TABLE sewa (
 id INTEGER PRIMARY KEY, pemesanan_id INTEGER NOT NULL UNIQUE REFERENCES pemesanan(id),
 status TEXT NOT NULL CHECK(status IN ('terjadwal','aktif','selesai','dibatalkan')),
 tanggal_mulai TEXT NOT NULL, tanggal_akhir_disepakati TEXT, tanggal_keluar_aktual TEXT,
 alasan_akhir TEXT, ambang_tunggakan_hari INTEGER NOT NULL CHECK(ambang_tunggakan_hari >= 0),
 CHECK(status <> 'selesai' OR tanggal_keluar_aktual IS NOT NULL)
);
CREATE TABLE pengajuan_keluar (
 id INTEGER PRIMARY KEY, sewa_id INTEGER NOT NULL REFERENCES sewa(id),
 tanggal_pengajuan TEXT NOT NULL, tanggal_usulan TEXT NOT NULL, alasan TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('menunggu','disetujui','ditolak','ditarik')),
 pengecualian_h30 INTEGER NOT NULL DEFAULT 0 CHECK(pengecualian_h30 IN (0,1)),
 pengecualian_diminta INTEGER NOT NULL DEFAULT 0 CHECK(pengecualian_diminta IN (0,1)),
 tanggal_efektif TEXT, catatan_pemilik TEXT
);
CREATE UNIQUE INDEX satu_pengajuan_keluar_berjalan ON pengajuan_keluar(sewa_id)
 WHERE status IN ('menunggu','disetujui');
CREATE TABLE tagihan (
 id INTEGER PRIMARY KEY, pemesanan_id INTEGER NOT NULL REFERENCES pemesanan(id),
 sewa_id INTEGER REFERENCES sewa(id), jenis TEXT NOT NULL CHECK(jenis IN ('awal','bulanan')),
 periode TEXT NOT NULL, nominal INTEGER NOT NULL CHECK(nominal > 0),
 status TEXT NOT NULL CHECK(status IN ('belum_lunas','lunas','ditutup','dipersengketakan')),
 due_at TEXT NOT NULL, paid_at TEXT, UNIQUE(pemesanan_id,jenis,periode)
);
CREATE TABLE rincian_tagihan (
 id INTEGER PRIMARY KEY, tagihan_id INTEGER NOT NULL REFERENCES tagihan(id),
 jenis TEXT NOT NULL CHECK(jenis IN ('sewa','deposit')),
 nominal INTEGER NOT NULL CHECK(nominal >= 0), UNIQUE(tagihan_id,jenis)
);
CREATE TABLE percobaan_pembayaran (
 id INTEGER PRIMARY KEY, tagihan_id INTEGER NOT NULL REFERENCES tagihan(id),
 order_id TEXT NOT NULL UNIQUE, idempotency_key TEXT NOT NULL UNIQUE,
 nominal INTEGER NOT NULL CHECK(nominal > 0),
 status TEXT NOT NULL CHECK(status IN ('dibuat','tidak_pasti','pending','settlement','capture','deny','cancel','expire','failure','refund','partial_refund','chargeback','partial_chargeback')),
 gateway_transaction_id TEXT UNIQUE, snap_token TEXT, expires_at TEXT NOT NULL,
 needs_reconciliation INTEGER NOT NULL DEFAULT 0 CHECK(needs_reconciliation IN (0,1))
);
CREATE UNIQUE INDEX satu_attempt_berjalan ON percobaan_pembayaran(tagihan_id)
 WHERE status IN ('dibuat','tidak_pasti','pending');
CREATE TABLE event_pembayaran (
 id INTEGER PRIMARY KEY, percobaan_id INTEGER NOT NULL REFERENCES percobaan_pembayaran(id),
 dedupe_key TEXT NOT NULL UNIQUE, status_gateway TEXT NOT NULL,
 received_at TEXT NOT NULL, applied_at TEXT, valid_signature INTEGER NOT NULL CHECK(valid_signature IN (0,1))
);
CREATE TABLE kuitansi (
 id INTEGER PRIMARY KEY, tagihan_id INTEGER NOT NULL UNIQUE REFERENCES tagihan(id),
 percobaan_id INTEGER NOT NULL REFERENCES percobaan_pembayaran(id), nomor TEXT NOT NULL UNIQUE,
 issued_at TEXT NOT NULL
);
CREATE TABLE buku_besar (
 id INTEGER PRIMARY KEY, percobaan_id INTEGER NOT NULL REFERENCES percobaan_pembayaran(id),
 event_key TEXT NOT NULL, akun TEXT NOT NULL CHECK(akun IN ('kas_gateway','utang_pemilik','deposit_titipan','komisi','refund_dibayar','koreksi')),
 debit INTEGER NOT NULL DEFAULT 0 CHECK(debit >= 0), kredit INTEGER NOT NULL DEFAULT 0 CHECK(kredit >= 0),
 CHECK((debit > 0 AND kredit = 0) OR (kredit > 0 AND debit = 0)), UNIQUE(event_key,akun)
);
CREATE TABLE pencairan (
 id INTEGER PRIMARY KEY, pemilik_id INTEGER NOT NULL REFERENCES pengguna(id),
 percobaan_id INTEGER NOT NULL REFERENCES percobaan_pembayaran(id),
 nominal INTEGER NOT NULL CHECK(nominal >= 0), reference TEXT UNIQUE,
 status TEXT NOT NULL CHECK(status IN ('menunggu','diproses','berhasil','gagal')),
 paid_at TEXT
);
CREATE TABLE kasus_refund (
 id INTEGER PRIMARY KEY, percobaan_id INTEGER NOT NULL REFERENCES percobaan_pembayaran(id),
 alasan TEXT NOT NULL, nominal INTEGER NOT NULL CHECK(nominal > 0),
 status TEXT NOT NULL CHECK(status IN ('ditinjau','disetujui','diproses','berhasil','gagal','ditolak')),
 reference TEXT UNIQUE
);
CREATE TABLE deposit (
 id INTEGER PRIMARY KEY, sewa_id INTEGER NOT NULL UNIQUE REFERENCES sewa(id),
 nominal_diterima INTEGER NOT NULL CHECK(nominal_diterima >= 0)
);
CREATE TABLE pengembalian_deposit (
 id INTEGER PRIMARY KEY, deposit_id INTEGER NOT NULL UNIQUE REFERENCES deposit(id),
 nominal_kembali INTEGER NOT NULL CHECK(nominal_kembali >= 0),
 nominal_potongan INTEGER NOT NULL CHECK(nominal_potongan >= 0), alasan_potongan TEXT,
 status TEXT NOT NULL CHECK(status IN ('menunggu_transfer','diproses','berhasil','gagal','selesai_tanpa_transfer')),
 bukti_privat TEXT, transferred_at TEXT,
 CHECK(nominal_potongan = 0 OR length(alasan_potongan) > 0)
);
CREATE TABLE ulasan (
 id INTEGER PRIMARY KEY, sewa_id INTEGER NOT NULL UNIQUE REFERENCES sewa(id),
 rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), teks TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('terlihat','disembunyikan','dihapus')),
 alasan_moderasi TEXT, versi INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE pengaduan (
 id INTEGER PRIMARY KEY, pemesanan_id INTEGER NOT NULL REFERENCES pemesanan(id),
 pengaju_id INTEGER NOT NULL REFERENCES pengguna(id), keterangan TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('diproses','selesai','ditolak')),
 catatan_hasil TEXT, versi INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE bukti_pengaduan (
 id INTEGER PRIMARY KEY, pengaduan_id INTEGER NOT NULL REFERENCES pengaduan(id),
 storage_key_privat TEXT NOT NULL, jenis TEXT NOT NULL, ukuran_byte INTEGER NOT NULL CHECK(ukuran_byte > 0)
);
CREATE TABLE tindak_lanjut_pengaduan (
 id INTEGER PRIMARY KEY, pengaduan_id INTEGER NOT NULL REFERENCES pengaduan(id),
 pelaku_id INTEGER NOT NULL REFERENCES pengguna(id), catatan TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE notifikasi (
 id INTEGER PRIMARY KEY, penerima_id INTEGER NOT NULL REFERENCES pengguna(id),
 event_key TEXT NOT NULL, pesan TEXT NOT NULL, tautan_objek TEXT, sent_at TEXT NOT NULL, read_at TEXT,
 UNIQUE(penerima_id,event_key)
);
CREATE TABLE pengiriman_notifikasi (
 id INTEGER PRIMARY KEY, notifikasi_id INTEGER NOT NULL REFERENCES notifikasi(id),
 kanal TEXT NOT NULL CHECK(kanal IN ('email','whatsapp')),
 status TEXT NOT NULL CHECK(status IN ('menunggu','terkirim','gagal')),
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts >= 0), UNIQUE(notifikasi_id,kanal)
);
CREATE TABLE outbox (
 id INTEGER PRIMARY KEY, event_key TEXT NOT NULL UNIQUE, jenis TEXT NOT NULL,
 payload_json TEXT NOT NULL, created_at TEXT NOT NULL, processed_at TEXT,
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts >= 0)
);
CREATE TABLE audit_log (
 id INTEGER PRIMARY KEY, pelaku_id INTEGER REFERENCES pengguna(id),
 aksi TEXT NOT NULL, objek TEXT NOT NULL, alasan TEXT, created_at TEXT NOT NULL
);

-- Cached availability is not an editable column. Hold needing reconciliation still counts.
CREATE VIEW ketersediaan AS
 SELECT t.id AS tipe_kamar_id, t.kapasitas,
 (SELECT count(*) FROM sewa s JOIN pemesanan p ON p.id=s.pemesanan_id
  WHERE p.tipe_kamar_id=t.id AND s.status IN ('terjadwal','aktif')) AS dialokasikan,
 (SELECT count(*) FROM reservasi_kamar r JOIN pemesanan p ON p.id=r.pemesanan_id
  WHERE p.tipe_kamar_id=t.id AND r.status IN ('ditahan','direkonsiliasi')) AS ditahan,
 t.kapasitas -
 (SELECT count(*) FROM sewa s JOIN pemesanan p ON p.id=s.pemesanan_id
  WHERE p.tipe_kamar_id=t.id AND s.status IN ('terjadwal','aktif')) -
 (SELECT count(*) FROM reservasi_kamar r JOIN pemesanan p ON p.id=r.pemesanan_id
  WHERE p.tipe_kamar_id=t.id AND r.status IN ('ditahan','direkonsiliasi')) AS tersedia
 FROM tipe_kamar t;

CREATE TABLE kos_tersimpan (pengguna_id INTEGER NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE, kos_id INTEGER NOT NULL REFERENCES kos(id) ON DELETE CASCADE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (pengguna_id,kos_id));
