# PRD.md — Marketplace Kost Tanjungpinang

> Struktur dokumen ini mengikuti pola PRD/SRS gabungan yang umum dipakai di repo-repo open source (kelasdev/product-documentation, savourylie/cktk, victusfate/scaffold): Overview → Problem → Users → Assumptions → User Stories → Functional Requirements (lengkap) → Non-Functional Requirements (lengkap) → Traceability → Out of Scope → Metrics → Open Questions → Change Log. Versi ini **tidak dirangkum** — semua kode FR/NFR ditulis satu per satu sebagai source of truth, dipakai bersama [DESIGN.md](DESIGN.md) saat generate UI di Stitch AI atau coding agent.

| Field | Value |
|---|---|
| Product | Marketplace Kost Tanjungpinang |
| Tim | Kelompok 7 — Mohammad Rahman Afrialdi, Vito Hendriansyah, Adib Farhan Sihombing |
| Status | Draft v1 (lengkap) |
| Related | [DESIGN.md](DESIGN.md) |

---

## 1. Overview

Marketplace Kost adalah aplikasi berbasis web yang mempertemukan pemilik kos dan pencari kos di wilayah Tanjungpinang. Pemilik kos dapat mendaftarkan kosnya dengan mengisi formulir dan data kos. Penyewa dapat mencari kos melalui menu penelusuran, fitur pencarian, dan pencarian berdasarkan jarak terdekat. Setelah memilih kos, penyewa memesan dan membayar sewa langsung melalui web setiap bulan hingga penyewa keluar dari kos tersebut. Untuk menjaga kepercayaan antara kedua belah pihak, sistem juga menyediakan mekanisme ulasan atas kos yang pernah dihuni serta jalur pengaduan yang difasilitasi admin apabila terjadi permasalahan dalam transaksi.

## 2. Problem Statement

Pencari kos di Tanjungpinang kesulitan menemukan kos yang sesuai kebutuhan (lokasi, harga, fasilitas) secara cepat dan tepercaya, sementara pemilik kos kesulitan menjangkau calon penyewa dan mengelola pemesanan, pembayaran, serta laporan hunian secara manual. Belum ada mekanisme kepercayaan (ulasan, verifikasi identitas) atau jalur resolusi konflik yang terstandardisasi di antara kedua pihak.

## 3. Goals & Non-Goals

**Goals**
- Mempertemukan pemilik kos dan penyewa dalam satu platform tepercaya.
- Mengotomasi pencarian, pemesanan, pembayaran bulanan, dan pelaporan.
- Membangun kepercayaan lewat verifikasi identitas (NIK/Dukcapil), ulasan, dan jalur pengaduan.
- Menyediakan model bisnis berkelanjutan lewat komisi transaksi.

**Non-Goals (v1)**
- Kos di luar wilayah Tanjungpinang.
- Chat real-time antar pengguna.
- Kontrak sewa digital bertanda tangan hukum formal.
- Aplikasi mobile native (fokus web responsif dulu).

## 4. Users / Actors

| Aktor | Peran |
|---|---|
| Pemilik Kos | Mendaftarkan dan mengelola kos, mengonfirmasi pemesanan dan pembayaran, serta melihat laporan |
| Penyewa (Pembeli) | Mencari kos, memesan, membayar sewa setiap bulan, memberi ulasan, dan mengajukan berhenti sewa |
| Admin | Memverifikasi kos yang didaftarkan, mengelola pengguna, memoderasi ulasan, menengahi pengaduan, dan memantau platform |
| Sistem | Menjalankan proses otomatis seperti tagihan bulanan, pengingat, pembaruan status, dan perhitungan ketersediaan kamar |
| Layanan Eksternal | Midtrans (pembayaran), Dukcapil (verifikasi identitas), Satu Maps (peta dan lokasi), dan penyedia OTP (verifikasi nomor HP) |

**Target pengguna:** siapa saja (mahasiswa, pekerja, pemilik properti) di Tanjungpinang yang mencari atau menyewakan kos.

## 5. Assumptions

- Admin ditambahkan sebagai aktor untuk memverifikasi kos, memoderasi ulasan, menengahi pengaduan, dan menjaga kualitas data pada marketplace.
- Sistem terintegrasi dengan layanan eksternal melalui API: Midtrans untuk pembayaran, Dukcapil untuk verifikasi identitas, Satu Maps untuk peta dan lokasi, serta penyedia layanan OTP untuk verifikasi nomor HP.
- Akses ke API Dukcapil dan Satu Maps mengikuti ketentuan penyedia masing-masing (misalnya kerja sama atau kunci akses); pada tahap pengembangan dapat digunakan data uji.
- Kerja sama resmi dengan Dukcapil pada praktiknya memerlukan proses kelembagaan yang tidak selalu dapat dipastikan waktunya. Apabila kerja sama tersebut belum diperoleh hingga batas waktu proyek, verifikasi identitas untuk keperluan demonstrasi tetap menggunakan data uji, dan status integrasi produksi ditinjau kembali kemudian.
- Platform mengenakan komisi dari setiap transaksi sewa yang berhasil sebagai model bisnis marketplace; besaran komisi merupakan usulan awal dan dapat disesuaikan dengan kesepakatan kelompok atau arahan dosen.
- NIK yang telah terverifikasi bersifat unik dan hanya dapat terhubung dengan satu akun, untuk mencegah satu individu memiliki lebih dari satu akun pada platform.
- Nilai pada kolom "Ukuran / Acuan" kebutuhan non-fungsional merupakan usulan dan dapat disesuaikan dengan kesepakatan kelompok atau arahan dosen.
- Kolom "Prioritas" pada kebutuhan fungsional mengikuti skema MoSCoW: **Wajib** (fitur inti agar sistem dapat digunakan), **Penting** (memperkuat kualitas dan kepercayaan, disarankan ada), dan **Tambahan** (dapat menyusul pada iterasi berikutnya).

## 6. User Stories (per area fitur)

### 6.1 Autentikasi & Akun
- Sebagai calon pengguna, saya bisa mendaftar sebagai Pemilik atau Penyewa dengan data diri dan NIK, agar identitas saya terverifikasi sebelum bertransaksi.
- Sebagai pengguna baru, saya menerima OTP ke nomor HP saya, agar akun saya aman dan nomor saya valid.
- Sebagai pengguna terdaftar, saya bisa login, logout, kelola profil/password, dan reset password lewat email.
- Sebagai admin, saya bisa melihat daftar pengguna dan menonaktifkan/mengaktifkan akun bermasalah.

### 6.2 Pengelolaan Kos
- Sebagai pemilik kos, saya bisa mendaftarkan kos (nama, alamat, tipe, deskripsi, peraturan, kontak) dan menandai lokasinya di peta.
- Sebagai pemilik kos, saya bisa mengatur tipe kamar, harga, fasilitas, dan mengunggah hingga 10 foto.
- Sebagai pemilik kos, saya bisa mengubah, menonaktifkan, atau menghapus kos (selama tidak ada penghuni aktif).
- Sebagai admin, saya meninjau kos baru dan menyetujui/menolaknya beserta alasan, sebelum tayang ke publik.
- Ketersediaan kamar dihitung otomatis oleh sistem berdasarkan status penghunian, bukan diedit manual oleh pemilik.

### 6.3 Pencarian & Penelusuran
- Sebagai penyewa, saya bisa menelusuri kos lewat kategori, mencari lewat kata kunci, dan memfilter/mengurutkan hasil (harga, tipe, fasilitas, rating, jarak).
- Sebagai penyewa, saya bisa melihat kos berdasarkan jarak terdekat dari lokasi saya atau titik acuan (misalnya kampus).
- Sebagai penyewa, saya bisa melihat detail kos lengkap: foto, fasilitas, harga, peraturan, lokasi peta, ketersediaan, kontak pemilik, rating & ulasan.

### 6.4 Pemesanan & Konfirmasi Ketersediaan
- Sebagai penyewa, saya memilih tipe kamar & tanggal mulai, lalu mengajukan pemesanan jika kamar tersedia.
- Sebagai pemilik, saya menerima atau menolak pemesanan dalam batas waktu tertentu; jika tidak dijawab, statusnya kedaluwarsa otomatis.
- Sebagai penyewa, saya bisa membatalkan pemesanan selama belum membayar.

### 6.5 Pembayaran & Konfirmasi Penempatan
- Sebagai penyewa, saya menerima tagihan pertama (sewa + deposit) setelah pemesanan dikonfirmasi, dan membayar lewat Midtrans (VA, QRIS, e-wallet).
- Sebagai sistem, saya membuat tagihan bulanan berulang secara otomatis selama penyewa masih menghuni.
- Sebagai penyewa, saya menerima kuitansi digital tiap pembayaran berhasil.
- Sebagai penyewa, saya bisa mengajukan berhenti sewa (min. H-30) dan melihat status pengembalian deposit.
- Sebagai pemilik, saya melihat rincian komisi platform pada riwayat transaksi.
- Sebagai pemilik, saya melihat status "menunggak" pada penyewa yang telat bayar, dan bisa memutus sewa setelah batas keterlambatan disepakati.

### 6.6 Notifikasi
- Sebagai pengguna, saya menerima notifikasi pemesanan baru/hasil konfirmasi, pengingat jatuh tempo (H-3, H-1, H), status pembayaran, dan status keberlanjutan sewa — di dalam aplikasi dan email.

### 6.7 Riwayat & Laporan
- Sebagai penyewa, saya bisa melihat riwayat pemesanan, pembayaran, dan masa tinggal.
- Sebagai pemilik, saya bisa melihat riwayat & laporan pendapatan bulanan, tingkat hunian, dan tunggakan, serta mengekspornya ke PDF/Excel.
- Sebagai admin, saya bisa melihat statistik platform (pengguna, kos, pemesanan, transaksi, ulasan, pengaduan).

### 6.8 Ulasan & Reputasi
- Sebagai penyewa yang sudah selesai masa sewa, saya bisa memberi rating & ulasan untuk kos yang pernah saya huni.
- Sebagai calon penyewa, saya melihat rata-rata rating dan ulasan terbaru di halaman detail kos.
- Sebagai admin, saya bisa menyembunyikan/menghapus ulasan yang melanggar ketentuan.

### 6.9 Pengaduan & Resolusi Sengketa
- Sebagai penyewa/pemilik, saya bisa mengajukan pengaduan terkait transaksi tertentu disertai bukti.
- Sebagai admin, saya meninjau pengaduan, menghubungi kedua pihak, dan mencatat status penyelesaian.

## 7. Functional Requirements (lengkap)

### 7.1 Autentikasi dan Akun (Fitur 1)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-01 | Registrasi akun | Sistem menyediakan formulir registrasi untuk Pemilik Kos dan Penyewa (nama lengkap, email, nomor HP, kata sandi, dan peran). Email dan nomor HP harus unik. | Wajib |
| FR-02 | Verifikasi identitas | Saat registrasi, pengguna memasukkan NIK dan nama sesuai KTP, lalu sistem memverifikasi kesesuaian data melalui API Dukcapil sebelum akun diaktifkan. NIK yang sudah terverifikasi pada satu akun tidak dapat digunakan untuk mendaftarkan akun lain. Jika verifikasi gagal, pengguna diminta memperbaiki data. | Wajib |
| FR-03 | Verifikasi nomor HP | Sistem mengirimkan kode OTP ke nomor HP yang didaftarkan; akun baru aktif sepenuhnya setelah OTP dimasukkan dan diverifikasi benar. | Penting |
| FR-04 | Login | Pengguna masuk menggunakan email/nomor HP dan kata sandi, lalu diarahkan ke dasbor sesuai perannya. | Wajib |
| FR-05 | Logout | Pengguna dapat keluar dari sistem dan sesi diakhiri. | Wajib |
| FR-06 | Kelola profil dan kata sandi | Pengguna dapat mengubah data profil, mengganti kata sandi, dan mereset kata sandi melalui email. | Wajib |
| FR-07 | Kelola pengguna | Admin dapat melihat daftar pengguna serta menonaktifkan atau mengaktifkan akun. | Wajib |

### 7.2 Pengelolaan Kos (Fitur 2)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-08 | Pendaftaran kos | Pemilik mengisi formulir data kos: nama kos, alamat lengkap, kecamatan/kelurahan, tipe (putra/putri/campur), deskripsi, peraturan kos, dan kontak. | Wajib |
| FR-09 | Penentuan lokasi | Pemilik menentukan lokasi kos pada peta Satu Maps atau melalui alamat sehingga koordinat (lintang dan bujur) tersimpan untuk pencarian jarak. | Wajib |
| FR-10 | Kelola tipe kamar dan harga | Setiap kos memiliki satu atau lebih tipe kamar berisi fasilitas, harga sewa per bulan, dan jumlah total kamar per tipe. | Wajib |
| FR-11 | Unggah foto kos | Pemilik dapat mengunggah (maksimal 10 foto per kos), mengganti, dan menghapus foto kos dan kamar. Admin dapat meminta penggantian foto yang tidak layak saat proses verifikasi. | Wajib |
| FR-12 | Ubah, nonaktifkan, dan hapus kos | Pemilik dapat mengubah data kos, menonaktifkan tayangan, atau menghapus kos. Kos yang masih memiliki penghuni aktif tidak dapat dihapus. | Wajib |
| FR-13 | Kelola ketersediaan kamar | Jumlah kamar tersedia per tipe dihitung otomatis oleh sistem berdasarkan status penghunian aktual (bertambah saat penyewa keluar, berkurang saat penempatan dikonfirmasi). Pemilik hanya dapat mengubah jumlah total kamar per tipe, bukan angka ketersediaan secara langsung, untuk mencegah selisih data antara catatan pemilik dan kondisi penghunian sebenarnya. | Wajib |
| FR-14 | Verifikasi kos | Admin meninjau kos yang baru didaftarkan, lalu menyetujui (kos tayang) atau menolak disertai alasan. | Wajib |

### 7.3 Pencarian dan Penelusuran Kos

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-15 | Menu telusur kos | Sistem menampilkan daftar kos yang telah tayang dan dapat ditelusuri melalui menu kategori (tipe kos, rentang harga, dan kecamatan). | Wajib |
| FR-16 | Pencarian kata kunci | Penyewa dapat mencari kos berdasarkan nama kos, alamat, atau kawasan. | Wajib |
| FR-17 | Filter dan pengurutan | Hasil pencarian dapat difilter (harga, tipe, fasilitas, ketersediaan) dan diurutkan (harga, terbaru, jarak, rating). | Wajib |
| FR-18 | Pencarian jarak terdekat | Sistem mengurutkan kos berdasarkan jarak dari lokasi pengguna (dengan izin geolokasi) atau dari titik acuan yang dipilih (misalnya kampus), dan menampilkan jaraknya dalam kilometer. Data peta diambil dari Satu Maps. | Wajib |
| FR-19 | Detail kos | Sistem menampilkan detail kos: foto, fasilitas, harga, peraturan, lokasi pada peta Satu Maps, ketersediaan kamar, kontak pemilik, serta rata-rata rating dan jumlah ulasan. | Wajib |

### 7.4 Pemesanan dan Konfirmasi Ketersediaan (Fitur 3)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-20 | Pengajuan pemesanan | Penyewa yang sudah login memilih tipe kamar dan tanggal mulai menempati, lalu mengajukan pemesanan. Pemesanan hanya dapat diajukan jika kamar tersedia. | Wajib |
| FR-21 | Konfirmasi ketersediaan | Pemilik menerima atau menolak pemesanan dalam batas waktu tertentu. Pemesanan yang tidak dijawab hingga batas waktu berstatus kedaluwarsa secara otomatis. | Wajib |
| FR-22 | Status pemesanan | Sistem mengelola status pemesanan: menunggu konfirmasi, dikonfirmasi (menunggu pembayaran), ditolak, dibatalkan, kedaluwarsa, dan aktif. | Wajib |
| FR-23 | Pembatalan pemesanan | Penyewa dapat membatalkan pemesanan selama belum melakukan pembayaran. | Wajib |
| FR-24 | Penahanan kamar | Kamar yang sudah dikonfirmasi ditahan selama batas waktu pembayaran untuk mencegah pemesanan ganda. | Wajib |

### 7.5 Pembayaran dan Konfirmasi Penempatan (Fitur 4)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-25 | Tagihan awal | Setelah pemesanan dikonfirmasi, sistem membuat tagihan pertama (sewa bulan pertama dan deposit jika ditetapkan pemilik) beserta batas waktu pembayaran. | Wajib |
| FR-26 | Pembayaran melalui web | Penyewa membayar tagihan langsung di web melalui Midtrans dengan metode yang tersedia (misalnya virtual account, QRIS, dan e-wallet). | Wajib |
| FR-27 | Konfirmasi pembayaran | Sistem menerima notifikasi status transaksi dari Midtrans dan memperbarui status tagihan (berhasil, menunggu, gagal, atau kedaluwarsa) secara otomatis. | Wajib |
| FR-28 | Konfirmasi penempatan | Setelah pembayaran awal terkonfirmasi, sistem mengubah status penyewa menjadi penghuni aktif, menandai kamar terisi, dan mencatat tanggal mulai sewa. | Wajib |
| FR-29 | Tagihan bulanan berulang | Sistem membuat tagihan dan transaksi pembayaran baru setiap bulan secara otomatis selama penyewa masih menghuni kos, hingga penyewa keluar. | Wajib |
| FR-30 | Bukti pembayaran | Setiap pembayaran yang berhasil menghasilkan kuitansi digital yang dapat dilihat dan diunduh. | Wajib |
| FR-31 | Komisi dan pencairan dana pemilik | Sistem memotong komisi platform dengan persentase tertentu dari setiap transaksi sewa sebelum dana diteruskan ke pemilik kos; rincian potongan dapat dilihat pemilik pada riwayat transaksi. | Penting |
| FR-32 | Pengajuan keluar kos | Penyewa dapat mengajukan berhenti sewa beserta tanggal keluar, dengan pemberitahuan minimal 30 hari sebelum tanggal keluar efektif (dapat dipersingkat atas kesepakatan pemilik). Setelah dikonfirmasi pemilik, tagihan berikutnya dihentikan dan kamar kembali berstatus tersedia. | Wajib |
| FR-33 | Pengembalian deposit | Setelah penyewa keluar, pemilik memeriksa kondisi kamar dan menentukan jumlah deposit yang dikembalikan beserta alasan pemotongan jika ada; sistem mencatat keputusan tersebut sebagai bagian dari riwayat transaksi. | Penting |
| FR-34 | Penanganan tunggakan | Sistem mengirim peringatan bertingkat kepada penyewa yang telat membayar dan menandai status "menunggak" yang terlihat oleh pemilik. Pemilik dapat memutuskan sewa melalui sistem setelah batas keterlambatan yang disepakati terlampaui. | Penting |

### 7.6 Notifikasi Keberlanjutan (Fitur 5)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-35 | Notifikasi pemesanan | Pemilik menerima notifikasi pemesanan baru, dan Penyewa menerima notifikasi hasil konfirmasi ketersediaan. | Wajib |
| FR-36 | Pengingat jatuh tempo | Sistem mengirim pengingat pembayaran sebelum jatuh tempo (misalnya H-3, H-1, dan hari H) serta pemberitahuan keterlambatan. | Wajib |
| FR-37 | Notifikasi pembayaran | Penyewa dan Pemilik menerima notifikasi ketika pembayaran diterima, gagal, atau menunggu konfirmasi. | Wajib |
| FR-38 | Notifikasi keberlanjutan sewa | Sistem memberi tahu status keberlanjutan sewa, termasuk pengajuan keluar kos dan berakhirnya masa sewa. | Wajib |
| FR-39 | Pusat notifikasi | Notifikasi ditampilkan di dalam aplikasi (dengan status sudah/belum dibaca) dan dikirim melalui email. | Wajib |

### 7.7 Riwayat dan Laporan Penggunaan (Fitur 6)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-40 | Riwayat penyewa | Penyewa dapat melihat riwayat pemesanan, pembayaran, dan masa tinggal di setiap kos. | Wajib |
| FR-41 | Riwayat pemilik | Pemilik dapat melihat riwayat pemesanan, daftar penghuni, dan transaksi untuk setiap kosnya. | Wajib |
| FR-42 | Laporan pemilik | Sistem menyajikan laporan pendapatan per bulan (setelah dikurangi komisi platform), tingkat hunian kamar, dan daftar tunggakan. | Wajib |
| FR-43 | Ekspor laporan | Laporan dan riwayat dapat diekspor ke format PDF atau Excel. | Tambahan |
| FR-44 | Laporan admin | Admin dapat melihat statistik platform: jumlah pengguna, kos, pemesanan, transaksi, ulasan, dan pengaduan. | Wajib |

### 7.8 Ulasan dan Reputasi (Fitur 7 — Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-45 | Pemberian ulasan | Penyewa yang telah menyelesaikan masa sewa (status keluar) dapat memberi rating (skala 1-5) dan ulasan teks untuk kos yang pernah dihuni. | Penting |
| FR-46 | Tampilan rating kos | Sistem menghitung rata-rata rating dan menampilkan jumlah ulasan pada halaman detail kos, serta daftar ulasan terbaru. | Penting |
| FR-47 | Moderasi ulasan | Admin dapat menyembunyikan atau menghapus ulasan yang melanggar ketentuan (mis. mengandung SARA, promosi, atau spam), disertai alasan. | Penting |

### 7.9 Pengaduan dan Resolusi Sengketa (Fitur 8 — Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-48 | Pengajuan pengaduan | Penyewa atau Pemilik dapat mengajukan pengaduan terkait transaksi tertentu (mis. kos tidak sesuai deskripsi, pembayaran bermasalah, mitra tidak responsif) disertai keterangan dan bukti pendukung. | Penting |
| FR-49 | Penanganan pengaduan | Admin meninjau pengaduan, dapat menghubungi kedua pihak terkait, dan mencatat status penyelesaian (diproses, ditolak, atau selesai) beserta catatan tindak lanjut. | Penting |

## 8. Non-Functional Requirements (lengkap)

| ID | Kategori | Deskripsi | Ukuran / Acuan |
|---|---|---|---|
| NFR-01 | Kinerja | Halaman utama dan hasil pencarian kos dimuat dengan cepat. | Halaman utama ≤ 3 detik dan pencarian ≤ 2 detik pada koneksi 4G |
| NFR-02 | Kapasitas | Sistem melayani banyak pengguna secara bersamaan tanpa penurunan kinerja yang berarti. | ≥ 100 pengguna bersamaan |
| NFR-03 | Keamanan | Kata sandi disimpan dalam bentuk hash, tidak pernah dalam teks biasa. | bcrypt atau Argon2 |
| NFR-04 | Keamanan | Seluruh komunikasi data antara pengguna dan server dienkripsi. | HTTPS/TLS |
| NFR-05 | Keamanan | Hak akses dibatasi berdasarkan peran; Penyewa tidak dapat mengakses fitur Pemilik atau Admin, dan Pemilik hanya dapat mengelola kosnya sendiri. | Role-based access control |
| NFR-06 | Keamanan | Sistem terlindung dari serangan web umum. | Perlindungan SQL injection, XSS, dan CSRF |
| NFR-07 | Keamanan | Sesi pengguna berakhir otomatis setelah tidak aktif. | Timeout sesi 30 menit |
| NFR-08 | Keamanan | Sistem tidak menyimpan data sensitif pembayaran seperti nomor kartu; proses pembayaran ditangani Midtrans. | Tidak menyimpan data kartu/rekening |
| NFR-09 | Privasi | Data pribadi pengguna (nomor HP, alamat, identitas) hanya ditampilkan kepada pihak yang berkepentingan dalam transaksi. | Selaras dengan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi |
| NFR-10 | Privasi | Data NIK hanya digunakan untuk verifikasi identitas melalui Dukcapil, disimpan secara terenkripsi, dan tidak ditampilkan kepada pengguna lain. | Enkripsi data NIK pada basis data |
| NFR-11 | Keamanan | Kunci API dan kredensial layanan eksternal disimpan di sisi server dan tidak ditampilkan pada kode sisi klien. | Konfigurasi server / variabel lingkungan |
| NFR-12 | Keamanan | Notifikasi status transaksi dari Midtrans divalidasi keasliannya sebelum diproses. | Verifikasi signature key Midtrans |
| NFR-13 | Keandalan | Kegagalan atau keterlambatan layanan eksternal (Midtrans, Dukcapil, Satu Maps) ditangani dengan pesan yang jelas dan tidak merusak data transaksi. | Timeout dan penanganan galat pada setiap pemanggilan API |
| NFR-14 | Ketersediaan | Sistem dapat diakses setiap saat kecuali saat pemeliharaan terjadwal. | Ketersediaan ≥ 99% per bulan |
| NFR-15 | Keandalan | Data dicadangkan secara berkala dan dapat dipulihkan. | Backup otomatis harian |
| NFR-16 | Keandalan | Proses pemesanan dan pembayaran bersifat atomik sehingga tidak terjadi pemesanan ganda atau pembayaran ganda pada satu kamar atau tagihan. | Transaksi basis data (ACID) |
| NFR-17 | Kegunaan | Antarmuka berbahasa Indonesia, konsisten, dan mudah dipelajari; pengguna baru dapat mencari dan memesan kos tanpa panduan khusus. | Pemesanan dapat diselesaikan dalam ≤ 5 langkah |
| NFR-18 | Kegunaan | Tampilan responsif dan nyaman digunakan pada desktop, tablet, dan ponsel. | Lebar layar 360 px ke atas |
| NFR-19 | Kompatibilitas | Aplikasi berjalan pada peramban modern tanpa perlu instalasi tambahan. | Chrome, Firefox, Edge, Safari (versi terbaru) |
| NFR-20 | Akurasi | Jarak antara pengguna atau titik acuan dan kos dihitung secara akurat dan ditampilkan dalam kilometer. | Rumus Haversine atau layanan Satu Maps; 1 angka desimal |
| NFR-21 | Integritas data | Seluruh masukan divalidasi di sisi klien dan server, termasuk format dan ukuran berkas unggahan. | Foto JPG/PNG, maks. 2 MB per berkas |
| NFR-22 | Pemeliharaan | Kode dibuat modular dan terdokumentasi sehingga mudah dikembangkan, misalnya untuk menambah wilayah selain Tanjungpinang. | Struktur modular dan dokumentasi kode |
| NFR-23 | Skalabilitas | Penambahan jumlah kos, pengguna, dan transaksi tidak memerlukan perancangan ulang sistem. | Basis data terindeks dan ternormalisasi |
| NFR-24 | Keterlacakan | Aktivitas penting (login, perubahan status pemesanan, transaksi pembayaran, moderasi ulasan, penanganan pengaduan) dicatat beserta waktu dan pengguna. | Log aktivitas tersimpan |
| NFR-25 | Ketepatan waktu | Notifikasi dan pengingat dikirim tepat waktu setelah peristiwa pemicu. | Terkirim ≤ 1 menit setelah kejadian |
| NFR-26 | Keamanan | Sistem membatasi percobaan login dan registrasi berulang dari sumber yang sama untuk mencegah serangan brute-force dan bot. | Maks. 5 percobaan gagal lalu penguncian 15 menit; CAPTCHA pada formulir publik |
| NFR-27 | Aksesibilitas | Antarmuka mengikuti pedoman aksesibilitas dasar agar dapat digunakan pengguna dengan keterbatasan tertentu. | Kontras warna memadai, navigasi keyboard, teks alternatif gambar (mengacu WCAG 2.1 level A) |
| NFR-28 | Keandalan | Apabila kerja sama resmi dengan Dukcapil belum tersedia, sistem tetap dapat didemonstrasikan menggunakan data uji tanpa mengganggu alur lain. | Mode data uji dapat diaktifkan/nonaktifkan melalui konfigurasi server |
| NFR-29 | Keuangan | Perhitungan komisi platform dan dana yang diteruskan ke pemilik konsisten dan dapat ditelusuri. | Rincian komisi tercatat per transaksi pada riwayat |

## 9. Traceability

### 9.1 Pemetaan Fitur terhadap Kebutuhan Fungsional

| Fitur | Kebutuhan Fungsional |
|---|---|
| Fitur 1: Login/Logout/Register | FR-01 s.d. FR-07 |
| Fitur 2: Pengelolaan Kos | FR-08 s.d. FR-14 |
| Pencarian kos (menu, kata kunci, jarak terdekat) | FR-15 s.d. FR-19 |
| Fitur 3: Pemesanan dan Konfirmasi Ketersediaan | FR-20 s.d. FR-24 |
| Fitur 4: Pembayaran dan Konfirmasi Penempatan | FR-25 s.d. FR-34 |
| Fitur 5: Notifikasi Keberlanjutan | FR-35 s.d. FR-39 |
| Fitur 6: Riwayat / Laporan Penggunaan | FR-40 s.d. FR-44 |
| Fitur 7: Ulasan dan Reputasi (Baru) | FR-45 s.d. FR-47 |
| Fitur 8: Pengaduan dan Resolusi Sengketa (Baru) | FR-48 s.d. FR-49 |

### 9.2 Pemetaan Kebutuhan Non-Fungsional terhadap Fitur Terkait

| Kebutuhan Non-Fungsional | Fitur Terkait |
|---|---|
| NFR-01, NFR-02 | Fitur 2, Pencarian kos (kinerja dan kapasitas saat memuat data kos) |
| NFR-03 s.d. NFR-08, NFR-11, NFR-12, NFR-26 | Fitur 1, Fitur 4 (autentikasi dan pembayaran) |
| NFR-09, NFR-10 | Fitur 1, Fitur 2 (data pribadi dan NIK) |
| NFR-13, NFR-16 | Fitur 3, Fitur 4 (transaksi pemesanan dan pembayaran) |
| NFR-14, NFR-15, NFR-23 | Seluruh fitur (ketersediaan dan keandalan platform) |
| NFR-17, NFR-18, NFR-19, NFR-27 | Seluruh fitur (kegunaan, kompatibilitas, aksesibilitas antarmuka) |
| NFR-20 | Pencarian kos (perhitungan jarak) |
| NFR-21 | Fitur 2 (unggahan foto kos) |
| NFR-22 | Seluruh fitur (pemeliharaan kode) |
| NFR-24 | Fitur 1, Fitur 3, Fitur 4, Fitur 7, Fitur 8 (keterlacakan aktivitas) |
| NFR-25 | Fitur 5 (ketepatan waktu notifikasi) |
| NFR-28 | Fitur 1 (kontinjensi verifikasi identitas) |
| NFR-29 | Fitur 4, Fitur 6 (komisi dan laporan keuangan) |

## 10. Out of Scope (v1)

- Ekspansi kos di luar wilayah Tanjungpinang.
- Kontrak sewa digital bertanda tangan hukum formal.
- Chat real-time antar pengguna.
- Aplikasi mobile native (fokus web responsif dulu).

## 11. Success Metrics

- Waktu rata-rata dari cari → pesan kos ≤ 5 langkah (sesuai NFR-17).
- Tingkat konversi pencarian → pemesanan.
- Jumlah kos terverifikasi aktif per bulan.
- Rata-rata rating platform & tingkat resolusi pengaduan.
- Retensi pemilik kos (kos yang tetap aktif setelah 3 bulan).

## 12. Open Questions

- Besaran komisi platform final — menunggu kesepakatan kelompok/dosen.
- Kapan kerja sama resmi Dukcapil bisa diperoleh; sampai saat itu pakai data uji (NFR-28).
- Kebijakan pasti pemotongan deposit saat penyewa keluar.

## 13. Change Log dari Versi Sebelumnya

- Menambahkan aturan keunikan NIK (FR-02) dan verifikasi nomor HP melalui OTP (FR-03 baru) untuk mencegah satu individu memiliki lebih dari satu akun.
- Menambahkan Fitur 7: Ulasan dan Reputasi (FR-45 s.d. FR-47), sebagai mekanisme kepercayaan yang sebelumnya belum ada pada marketplace ini.
- Menambahkan Fitur 8: Pengaduan dan Resolusi Sengketa (FR-48 s.d. FR-49), untuk menangani konflik antara Penyewa dan Pemilik yang sebelumnya tidak difasilitasi sistem.
- Memperjelas model bisnis platform melalui FR-31 (komisi dan pencairan dana pemilik) beserta NFR-29, karena versi sebelumnya belum menjelaskan sumber pendapatan marketplace.
- Memperbaiki FR-13 (kelola ketersediaan kamar) agar angka ketersediaan dihitung otomatis oleh sistem, bukan dapat ditimpa manual oleh pemilik, untuk mencegah selisih data.
- Menambahkan masa pemberitahuan minimum pada pengajuan keluar kos (FR-32) dan kebijakan pengembalian deposit (FR-33 baru) yang sebelumnya tidak diatur.
- Menambahkan penanganan tunggakan (FR-34 baru) sebagai kelanjutan dari laporan tunggakan yang sebelumnya hanya bersifat informatif.
- Menambahkan mitigasi risiko akses API Dukcapil (NFR-28) mengingat kerja sama kelembagaan semacam ini tidak selalu dapat dipastikan waktunya.
- Menambahkan kebutuhan non-fungsional baru: pembatasan percobaan login/registrasi (NFR-26) dan aksesibilitas dasar (NFR-27).
- Menambahkan kolom Prioritas pada tabel kebutuhan fungsional, serta melengkapi traceability dengan pemetaan kebutuhan non-fungsional terhadap fitur terkait (Bagian 9.2).
