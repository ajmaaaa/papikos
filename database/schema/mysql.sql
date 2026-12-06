-- PAPIKOS MySQL / MariaDB; 29 tabel bisnis, 34 foreign key
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS=0;

CREATE TABLE `audit_log` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pelaku_id` bigint(20) unsigned DEFAULT NULL,
  `aksi` text NOT NULL,
  `objek` text NOT NULL,
  `alasan` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `audit_log_pelaku_id_foreign` (`pelaku_id`),
  KEY `audit_log_created_at_idx` (`created_at`),
  CONSTRAINT `audit_log_pelaku_id_foreign` FOREIGN KEY (`pelaku_id`) REFERENCES `pengguna` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `bukti_pengaduan` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pengaduan_id` bigint(20) unsigned NOT NULL,
  `storage_key_privat` text NOT NULL,
  `jenis` text NOT NULL,
  `ukuran_byte` bigint(20) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `bukti_pengaduan_pengaduan_id_foreign` (`pengaduan_id`),
  CONSTRAINT `bukti_pengaduan_pengaduan_id_foreign` FOREIGN KEY (`pengaduan_id`) REFERENCES `pengaduan` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `buku_besar` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `percobaan_id` bigint(20) unsigned NOT NULL,
  `event_key` varchar(191) NOT NULL,
  `akun` enum('kas_gateway','utang_pemilik','deposit_titipan','komisi','refund_dibayar','koreksi') NOT NULL,
  `debit` bigint(20) unsigned NOT NULL DEFAULT 0,
  `kredit` bigint(20) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `buku_besar_event_key_akun_unique` (`event_key`,`akun`),
  KEY `buku_besar_percobaan_id_foreign` (`percobaan_id`),
  CONSTRAINT `buku_besar_percobaan_id_foreign` FOREIGN KEY (`percobaan_id`) REFERENCES `percobaan_pembayaran` (`id`),
  CONSTRAINT `buku_besar_check_0` CHECK (`debit` > 0 and `kredit` = 0 or `kredit` > 0 and `debit` = 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `deposit` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `sewa_id` bigint(20) unsigned NOT NULL,
  `nominal_diterima` bigint(20) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `deposit_sewa_id_unique` (`sewa_id`),
  CONSTRAINT `deposit_sewa_id_foreign` FOREIGN KEY (`sewa_id`) REFERENCES `sewa` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `event_pembayaran` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `percobaan_id` bigint(20) unsigned NOT NULL,
  `dedupe_key` varchar(191) NOT NULL,
  `status_gateway` text NOT NULL,
  `received_at` datetime NOT NULL,
  `applied_at` datetime DEFAULT NULL,
  `valid_signature` tinyint(1) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `event_pembayaran_dedupe_key_unique` (`dedupe_key`),
  KEY `event_pembayaran_percobaan_id_foreign` (`percobaan_id`),
  CONSTRAINT `event_pembayaran_percobaan_id_foreign` FOREIGN KEY (`percobaan_id`) REFERENCES `percobaan_pembayaran` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `foto_kos` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `kos_id` bigint(20) unsigned NOT NULL,
  `tipe_kamar_id` bigint(20) unsigned DEFAULT NULL,
  `url` text NOT NULL,
  `urutan` bigint(20) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `foto_kos_tipe_kamar_id_foreign` (`tipe_kamar_id`),
  KEY `foto_kos_kos_id_foreign` (`kos_id`),
  CONSTRAINT `foto_kos_kos_id_foreign` FOREIGN KEY (`kos_id`) REFERENCES `kos` (`id`),
  CONSTRAINT `foto_kos_tipe_kamar_id_foreign` FOREIGN KEY (`tipe_kamar_id`) REFERENCES `tipe_kamar` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `kasus_refund` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `percobaan_id` bigint(20) unsigned NOT NULL,
  `alasan` text NOT NULL,
  `nominal` bigint(20) unsigned NOT NULL,
  `status` enum('ditinjau','disetujui','diproses','berhasil','gagal','ditolak') NOT NULL,
  `reference` varchar(191) DEFAULT NULL,
  `bukti_privat` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `kasus_refund_reference_unique` (`reference`),
  KEY `kasus_refund_percobaan_id_foreign` (`percobaan_id`),
  KEY `kasus_refund_status_idx` (`status`),
  CONSTRAINT `kasus_refund_percobaan_id_foreign` FOREIGN KEY (`percobaan_id`) REFERENCES `percobaan_pembayaran` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `kos` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pemilik_id` bigint(20) unsigned NOT NULL,
  `nama` text NOT NULL,
  `alamat` text NOT NULL,
  `kecamatan` text NOT NULL,
  `tipe` enum('putra','putri','campur') NOT NULL,
  `deskripsi` text NOT NULL,
  `peraturan` text NOT NULL,
  `kontak` text NOT NULL,
  `lat` decimal(10,7) NOT NULL,
  `lng` decimal(10,7) NOT NULL,
  `verifikasi` enum('draft','menunggu','terverifikasi','ditolak') NOT NULL,
  `terlihat` tinyint(1) NOT NULL DEFAULT 0,
  `alasan_verifikasi` text DEFAULT NULL,
  `versi` bigint(20) unsigned NOT NULL DEFAULT 1,
  `archived_at` datetime DEFAULT NULL,
  `takedown_at` timestamp NULL DEFAULT NULL,
  `takedown_reason` text DEFAULT NULL,
  `kelurahan` varchar(100) NOT NULL DEFAULT '',
  `fasilitas_umum_json` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `kos_pemilik_id_foreign` (`pemilik_id`),
  CONSTRAINT `kos_pemilik_id_foreign` FOREIGN KEY (`pemilik_id`) REFERENCES `pengguna` (`id`),
  CONSTRAINT `kos_check_0` CHECK (`lat` between -90 and 90),
  CONSTRAINT `kos_check_1` CHECK (`lng` between -180 and 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `kuitansi` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tagihan_id` bigint(20) unsigned NOT NULL,
  `percobaan_id` bigint(20) unsigned NOT NULL,
  `nomor` varchar(191) NOT NULL,
  `issued_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `kuitansi_nomor_unique` (`nomor`),
  UNIQUE KEY `kuitansi_tagihan_id_unique` (`tagihan_id`),
  KEY `kuitansi_percobaan_id_foreign` (`percobaan_id`),
  CONSTRAINT `kuitansi_percobaan_id_foreign` FOREIGN KEY (`percobaan_id`) REFERENCES `percobaan_pembayaran` (`id`),
  CONSTRAINT `kuitansi_tagihan_id_foreign` FOREIGN KEY (`tagihan_id`) REFERENCES `tagihan` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `notifikasi` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `penerima_id` bigint(20) unsigned NOT NULL,
  `event_key` varchar(191) NOT NULL,
  `pesan` text NOT NULL,
  `tautan_objek` text DEFAULT NULL,
  `sent_at` datetime NOT NULL,
  `read_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `notifikasi_penerima_id_event_key_unique` (`penerima_id`,`event_key`),
  CONSTRAINT `notifikasi_penerima_id_foreign` FOREIGN KEY (`penerima_id`) REFERENCES `pengguna` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `outbox` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `event_key` varchar(191) NOT NULL,
  `jenis` text NOT NULL,
  `payload_json` text NOT NULL,
  `created_at` datetime NOT NULL,
  `processed_at` datetime DEFAULT NULL,
  `attempts` bigint(20) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `outbox_event_key_unique` (`event_key`),
  KEY `outbox_created_at_idx` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pemesanan` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `penyewa_id` bigint(20) unsigned NOT NULL,
  `tipe_kamar_id` bigint(20) unsigned NOT NULL,
  `kode` varchar(191) NOT NULL,
  `idempotency_key` varchar(191) NOT NULL,
  `tanggal_mulai` date NOT NULL,
  `harga_snapshot` bigint(20) unsigned NOT NULL,
  `deposit_snapshot` bigint(20) unsigned NOT NULL,
  `komisi_basis_poin` bigint(20) unsigned NOT NULL,
  `status` enum('menunggu_konfirmasi','dikonfirmasi','pembatalan_diproses','ditolak','dibatalkan','kedaluwarsa','terbayar') NOT NULL,
  `tenggat_konfirmasi` datetime NOT NULL,
  `tenggat_bayar` datetime DEFAULT NULL,
  `alasan` text DEFAULT NULL,
  `versi` bigint(20) unsigned NOT NULL DEFAULT 1,
  `kebijakan_pembatalan_snapshot` text DEFAULT NULL,
  `hasil_pembatalan_snapshot` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pemesanan_idempotency_key_unique` (`idempotency_key`),
  UNIQUE KEY `pemesanan_kode_unique` (`kode`),
  KEY `pemesanan_tipe_kamar_id_foreign` (`tipe_kamar_id`),
  KEY `pemesanan_penyewa_id_foreign` (`penyewa_id`),
  KEY `pemesanan_status_idx` (`status`),
  CONSTRAINT `pemesanan_penyewa_id_foreign` FOREIGN KEY (`penyewa_id`) REFERENCES `pengguna` (`id`),
  CONSTRAINT `pemesanan_tipe_kamar_id_foreign` FOREIGN KEY (`tipe_kamar_id`) REFERENCES `tipe_kamar` (`id`),
  CONSTRAINT `pemesanan_check_0` CHECK (`harga_snapshot` > 0),
  CONSTRAINT `pemesanan_check_1` CHECK (`komisi_basis_poin` <= 10000)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pencairan` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pemilik_id` bigint(20) unsigned NOT NULL,
  `percobaan_id` bigint(20) unsigned NOT NULL,
  `nominal` bigint(20) unsigned NOT NULL,
  `reference` varchar(191) DEFAULT NULL,
  `status` enum('menunggu','diproses','berhasil','gagal') NOT NULL,
  `paid_at` datetime DEFAULT NULL,
  `bukti_privat` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pencairan_reference_unique` (`reference`),
  KEY `pencairan_percobaan_id_foreign` (`percobaan_id`),
  KEY `pencairan_pemilik_id_foreign` (`pemilik_id`),
  KEY `pencairan_status_idx` (`status`),
  CONSTRAINT `pencairan_pemilik_id_foreign` FOREIGN KEY (`pemilik_id`) REFERENCES `pengguna` (`id`),
  CONSTRAINT `pencairan_percobaan_id_foreign` FOREIGN KEY (`percobaan_id`) REFERENCES `percobaan_pembayaran` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pengaduan` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pemesanan_id` bigint(20) unsigned NOT NULL,
  `pengaju_id` bigint(20) unsigned NOT NULL,
  `keterangan` text NOT NULL,
  `status` enum('diproses','selesai','ditolak') NOT NULL,
  `catatan_hasil` text DEFAULT NULL,
  `versi` bigint(20) unsigned NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `pengaduan_pengaju_id_foreign` (`pengaju_id`),
  KEY `pengaduan_pemesanan_id_foreign` (`pemesanan_id`),
  KEY `pengaduan_status_idx` (`status`),
  CONSTRAINT `pengaduan_pemesanan_id_foreign` FOREIGN KEY (`pemesanan_id`) REFERENCES `pemesanan` (`id`),
  CONSTRAINT `pengaduan_pengaju_id_foreign` FOREIGN KEY (`pengaju_id`) REFERENCES `pengguna` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pengajuan_keluar` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `sewa_id` bigint(20) unsigned NOT NULL,
  `tanggal_pengajuan` datetime NOT NULL,
  `tanggal_usulan` date NOT NULL,
  `alasan` text NOT NULL,
  `status` enum('menunggu','disetujui','ditolak','ditarik') NOT NULL,
  `pengecualian_h30` tinyint(1) NOT NULL DEFAULT 0,
  `tanggal_efektif` date DEFAULT NULL,
  `catatan_pemilik` text DEFAULT NULL,
  `sewa_berjalan_id` bigint(20) unsigned GENERATED ALWAYS AS (case when `status` in ('menunggu','disetujui') then `sewa_id` else NULL end) VIRTUAL,
  `pengecualian_diminta` bigint(20) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pengajuan_keluar_sewa_berjalan_id_unique` (`sewa_berjalan_id`),
  KEY `pengajuan_keluar_sewa_id_foreign` (`sewa_id`),
  KEY `pengajuan_keluar_status_idx` (`status`),
  CONSTRAINT `pengajuan_keluar_sewa_id_foreign` FOREIGN KEY (`sewa_id`) REFERENCES `sewa` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pengembalian_deposit` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `deposit_id` bigint(20) unsigned NOT NULL,
  `nominal_kembali` bigint(20) unsigned NOT NULL,
  `nominal_potongan` bigint(20) unsigned NOT NULL,
  `alasan_potongan` text DEFAULT NULL,
  `status` enum('menunggu_transfer','diproses','berhasil','gagal','selesai_tanpa_transfer') NOT NULL,
  `bukti_privat` text DEFAULT NULL,
  `transferred_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pengembalian_deposit_deposit_id_unique` (`deposit_id`),
  KEY `pengembalian_deposit_status_idx` (`status`),
  CONSTRAINT `pengembalian_deposit_deposit_id_foreign` FOREIGN KEY (`deposit_id`) REFERENCES `deposit` (`id`),
  CONSTRAINT `pengembalian_deposit_check_0` CHECK (`nominal_potongan` = 0 or octet_length(`alasan_potongan`) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pengguna` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `nama` text NOT NULL,
  `email` varchar(191) NOT NULL,
  `hp` varchar(191) DEFAULT NULL,
  `password_hash` text NOT NULL,
  `peran` enum('penyewa','pemilik','admin') NOT NULL,
  `status` enum('tertunda','aktif','nonaktif') NOT NULL,
  `nik_ciphertext` text DEFAULT NULL,
  `nik_lookup_hash` varchar(191) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `hp_verified_at` timestamp NULL DEFAULT NULL,
  `google_subject` varchar(191) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pengguna_hp_unique` (`hp`),
  UNIQUE KEY `pengguna_email_unique` (`email`),
  UNIQUE KEY `pengguna_nik_lookup_hash_unique` (`nik_lookup_hash`),
  UNIQUE KEY `pengguna_google_subject_unique` (`google_subject`),
  KEY `pengguna_status_idx` (`status`),
  KEY `pengguna_created_at_idx` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pengiriman_notifikasi` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `notifikasi_id` bigint(20) unsigned NOT NULL,
  `kanal` enum('email','whatsapp') NOT NULL,
  `status` enum('menunggu','terkirim','gagal') NOT NULL,
  `attempts` bigint(20) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pengiriman_notifikasi_notifikasi_id_kanal_unique` (`notifikasi_id`,`kanal`),
  KEY `pengiriman_notifikasi_status_idx` (`status`),
  CONSTRAINT `pengiriman_notifikasi_notifikasi_id_foreign` FOREIGN KEY (`notifikasi_id`) REFERENCES `notifikasi` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `percobaan_pembayaran` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tagihan_id` bigint(20) unsigned NOT NULL,
  `order_id` varchar(191) NOT NULL,
  `idempotency_key` varchar(191) NOT NULL,
  `nominal` bigint(20) unsigned NOT NULL,
  `status` enum('dibuat','tidak_pasti','pending','settlement','capture','deny','cancel','expire','failure','refund','partial_refund','chargeback','partial_chargeback') NOT NULL,
  `gateway_transaction_id` varchar(191) DEFAULT NULL,
  `snap_token` text DEFAULT NULL,
  `expires_at` datetime NOT NULL,
  `needs_reconciliation` tinyint(1) NOT NULL DEFAULT 0,
  `tagihan_berjalan_id` bigint(20) unsigned GENERATED ALWAYS AS (case when `status` in ('dibuat','tidak_pasti','pending') then `tagihan_id` else NULL end) VIRTUAL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `percobaan_pembayaran_idempotency_key_unique` (`idempotency_key`),
  UNIQUE KEY `percobaan_pembayaran_order_id_unique` (`order_id`),
  UNIQUE KEY `percobaan_pembayaran_gateway_transaction_id_unique` (`gateway_transaction_id`),
  UNIQUE KEY `percobaan_pembayaran_tagihan_berjalan_id_unique` (`tagihan_berjalan_id`),
  KEY `percobaan_pembayaran_tagihan_id_foreign` (`tagihan_id`),
  KEY `percobaan_pembayaran_status_idx` (`status`),
  KEY `percobaan_pembayaran_expires_at_idx` (`expires_at`),
  CONSTRAINT `percobaan_pembayaran_tagihan_id_foreign` FOREIGN KEY (`tagihan_id`) REFERENCES `tagihan` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `reservasi_kamar` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pemesanan_id` bigint(20) unsigned NOT NULL,
  `status` enum('ditahan','direkonsiliasi','dikonversi','dilepas') NOT NULL,
  `expires_at` datetime NOT NULL,
  `released_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `reservasi_kamar_pemesanan_id_unique` (`pemesanan_id`),
  KEY `reservasi_kamar_status_idx` (`status`),
  KEY `reservasi_kamar_expires_at_idx` (`expires_at`),
  CONSTRAINT `reservasi_kamar_pemesanan_id_foreign` FOREIGN KEY (`pemesanan_id`) REFERENCES `pemesanan` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `rincian_tagihan` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tagihan_id` bigint(20) unsigned NOT NULL,
  `jenis` enum('sewa','deposit') NOT NULL,
  `nominal` bigint(20) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `rincian_tagihan_tagihan_id_jenis_unique` (`tagihan_id`,`jenis`),
  CONSTRAINT `rincian_tagihan_tagihan_id_foreign` FOREIGN KEY (`tagihan_id`) REFERENCES `tagihan` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sesi` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pengguna_id` bigint(20) unsigned NOT NULL,
  `token_hash` varchar(191) NOT NULL,
  `expires_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sesi_token_hash_unique` (`token_hash`),
  KEY `sesi_pengguna_id_foreign` (`pengguna_id`),
  KEY `sesi_expires_at_idx` (`expires_at`),
  CONSTRAINT `sesi_pengguna_id_foreign` FOREIGN KEY (`pengguna_id`) REFERENCES `pengguna` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sewa` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pemesanan_id` bigint(20) unsigned NOT NULL,
  `status` enum('terjadwal','aktif','selesai','dibatalkan') NOT NULL,
  `tanggal_mulai` date NOT NULL,
  `tanggal_akhir_disepakati` date DEFAULT NULL,
  `tanggal_keluar_aktual` date DEFAULT NULL,
  `alasan_akhir` text DEFAULT NULL,
  `ambang_tunggakan_hari` bigint(20) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sewa_pemesanan_id_unique` (`pemesanan_id`),
  KEY `sewa_status_idx` (`status`),
  CONSTRAINT `sewa_pemesanan_id_foreign` FOREIGN KEY (`pemesanan_id`) REFERENCES `pemesanan` (`id`),
  CONSTRAINT `sewa_check_0` CHECK (`status` <> 'selesai' or `tanggal_keluar_aktual` is not null)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tagihan` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pemesanan_id` bigint(20) unsigned NOT NULL,
  `sewa_id` bigint(20) unsigned DEFAULT NULL,
  `jenis` enum('awal','bulanan') NOT NULL,
  `periode` varchar(191) NOT NULL,
  `nominal` bigint(20) unsigned NOT NULL,
  `status` enum('belum_lunas','lunas','ditutup','dipersengketakan') NOT NULL,
  `due_at` datetime NOT NULL,
  `paid_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `tagihan_pemesanan_id_jenis_periode_unique` (`pemesanan_id`,`jenis`,`periode`),
  KEY `tagihan_sewa_id_foreign` (`sewa_id`),
  KEY `tagihan_status_idx` (`status`),
  KEY `tagihan_due_at_idx` (`due_at`),
  CONSTRAINT `tagihan_pemesanan_id_foreign` FOREIGN KEY (`pemesanan_id`) REFERENCES `pemesanan` (`id`),
  CONSTRAINT `tagihan_sewa_id_foreign` FOREIGN KEY (`sewa_id`) REFERENCES `sewa` (`id`),
  CONSTRAINT `tagihan_check_0` CHECK (`nominal` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tindak_lanjut_pengaduan` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pengaduan_id` bigint(20) unsigned NOT NULL,
  `pelaku_id` bigint(20) unsigned NOT NULL,
  `catatan` text NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `tindak_lanjut_pengaduan_pelaku_id_foreign` (`pelaku_id`),
  KEY `tindak_lanjut_pengaduan_pengaduan_id_foreign` (`pengaduan_id`),
  KEY `tindak_lanjut_pengaduan_created_at_idx` (`created_at`),
  CONSTRAINT `tindak_lanjut_pengaduan_pelaku_id_foreign` FOREIGN KEY (`pelaku_id`) REFERENCES `pengguna` (`id`),
  CONSTRAINT `tindak_lanjut_pengaduan_pengaduan_id_foreign` FOREIGN KEY (`pengaduan_id`) REFERENCES `pengaduan` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tipe_kamar` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `kos_id` bigint(20) unsigned NOT NULL,
  `nama` varchar(191) NOT NULL,
  `fasilitas_json` text NOT NULL,
  `kapasitas` bigint(20) unsigned NOT NULL,
  `harga_bulanan` bigint(20) unsigned NOT NULL,
  `deposit` bigint(20) unsigned NOT NULL DEFAULT 0,
  `archived_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `tipe_kamar_kos_id_nama_unique` (`kos_id`,`nama`),
  CONSTRAINT `tipe_kamar_kos_id_foreign` FOREIGN KEY (`kos_id`) REFERENCES `kos` (`id`),
  CONSTRAINT `tipe_kamar_check_0` CHECK (`harga_bulanan` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `token_akun` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pengguna_id` bigint(20) unsigned NOT NULL,
  `jenis` enum('otp','reset_sandi','email_baru','hp_baru') NOT NULL,
  `token_hash` varchar(191) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `attempts` bigint(20) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token_akun_token_hash_unique` (`token_hash`),
  KEY `token_akun_pengguna_id_foreign` (`pengguna_id`),
  KEY `token_akun_expires_at_idx` (`expires_at`),
  CONSTRAINT `token_akun_pengguna_id_foreign` FOREIGN KEY (`pengguna_id`) REFERENCES `pengguna` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `ulasan` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `sewa_id` bigint(20) unsigned NOT NULL,
  `rating` bigint(20) unsigned NOT NULL,
  `teks` text NOT NULL,
  `status` enum('terlihat','disembunyikan','dihapus') NOT NULL,
  `alasan_moderasi` text DEFAULT NULL,
  `versi` bigint(20) unsigned NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ulasan_sewa_id_unique` (`sewa_id`),
  KEY `ulasan_status_idx` (`status`),
  CONSTRAINT `ulasan_sewa_id_foreign` FOREIGN KEY (`sewa_id`) REFERENCES `sewa` (`id`),
  CONSTRAINT `ulasan_check_0` CHECK (`rating` between 1 and 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `verifikasi_identitas` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `pengguna_id` bigint(20) unsigned NOT NULL,
  `provider` text NOT NULL,
  `mode` enum('uji','produksi') NOT NULL,
  `status` enum('menunggu','sesuai','tidak_sesuai','gagal_layanan') NOT NULL,
  `reference` text DEFAULT NULL,
  `verified_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `verifikasi_identitas_pengguna_id_foreign` (`pengguna_id`),
  KEY `verifikasi_identitas_status_idx` (`status`),
  CONSTRAINT `verifikasi_identitas_pengguna_id_foreign` FOREIGN KEY (`pengguna_id`) REFERENCES `pengguna` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `kos_tersimpan` (
  `pengguna_id` bigint(20) unsigned NOT NULL,
  `kos_id` bigint(20) unsigned NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`pengguna_id`,`kos_id`),
  KEY `kos_tersimpan_kos_id_foreign` (`kos_id`),
  CONSTRAINT `kos_tersimpan_kos_id_foreign` FOREIGN KEY (`kos_id`) REFERENCES `kos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `kos_tersimpan_pengguna_id_foreign` FOREIGN KEY (`pengguna_id`) REFERENCES `pengguna` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS=1;

CREATE ALGORITHM=UNDEFINED DEFINER=``@`localhost` SQL SECURITY DEFINER VIEW `ketersediaan` AS select `t`.`id` AS `tipe_kamar_id`,`t`.`kapasitas` AS `kapasitas`,(select count(0) from (`sewa` `s` join `pemesanan` `p` on(`p`.`id` = `s`.`pemesanan_id`)) where `p`.`tipe_kamar_id` = `t`.`id` and `s`.`status` in ('terjadwal','aktif')) AS `dialokasikan`,(select count(0) from (`reservasi_kamar` `r` join `pemesanan` `p` on(`p`.`id` = `r`.`pemesanan_id`)) where `p`.`tipe_kamar_id` = `t`.`id` and `r`.`status` in ('ditahan','direkonsiliasi')) AS `ditahan`,`t`.`kapasitas` - (select count(0) from (`sewa` `s` join `pemesanan` `p` on(`p`.`id` = `s`.`pemesanan_id`)) where `p`.`tipe_kamar_id` = `t`.`id` and `s`.`status` in ('terjadwal','aktif')) - (select count(0) from (`reservasi_kamar` `r` join `pemesanan` `p` on(`p`.`id` = `r`.`pemesanan_id`)) where `p`.`tipe_kamar_id` = `t`.`id` and `r`.`status` in ('ditahan','direkonsiliasi')) AS `tersedia` from `tipe_kamar` `t`;

CREATE TRIGGER `audit_log_no_update` BEFORE UPDATE ON `audit_log` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='audit_log hanya dapat ditambahkan';

CREATE TRIGGER `audit_log_no_delete` BEFORE DELETE ON `audit_log` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='audit_log hanya dapat ditambahkan';
