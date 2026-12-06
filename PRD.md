# PRD.md ; Marketplace Kost Tanjungpinang

> Dokumen ini menjabarkan kebutuhan fungsional dan nonfungsional PAPIKOS. Skenario dan diagram terperinci tersedia di [sumber laporan](build-laporan/sumber/LAPORAN_PAPIKOS.md).

| Field | Value |
|---|---|
| Product | Marketplace Kost Tanjungpinang |
| Tim | Kelompok 6 ; Rauf Hidayat, Muhammad Rahman Afrialdi, Meyky Ajmariadi, Vito Hendriansyah, Adib Farhan Sihombing |
| Status | Alur akun dan transaksi diselaraskan; aktivasi provider eksternal menunggu konfigurasi. |
| Related | [Panduan instalasi](README.md) |

---

## 1. Overview

Marketplace Kost adalah aplikasi berbasis web yang mempertemukan pemilik kos dan pencari kos di wilayah Tanjungpinang. Pemilik kos dapat mendaftarkan kosnya dengan mengisi formulir dan data kos. Penyewa dapat mencari kos melalui menu penelusuran, fitur pencarian, dan pencarian berdasarkan jarak terdekat. Setelah memilih kos, penyewa memesan dan membayar sewa langsung melalui web setiap bulan hingga penyewa keluar dari kos tersebut. Untuk menjaga kepercayaan antara kedua belah pihak, sistem juga menyediakan mekanisme ulasan atas kos yang pernah dihuni serta jalur pengaduan yang difasilitasi admin apabila terjadi permasalahan dalam transaksi.

## 2. Problem Statement

Pencari kos di Tanjungpinang kesulitan menemukan kos yang sesuai kebutuhan (lokasi, harga, fasilitas) secara cepat dan tepercaya, sementara pemilik kos kesulitan menjangkau calon penyewa dan mengelola pemesanan, pembayaran, serta laporan hunian secara manual. Belum ada mekanisme ulasan atau jalur penyelesaian pengaduan yang terstandardisasi di antara kedua pihak.

## 3. Goals & Non-Goals

**Goals**
- Mempertemukan pemilik kos dan penyewa dalam satu platform tepercaya.
- Mengotomasi pencarian, pemesanan, pembayaran bulanan, dan pelaporan.
- Membangun kepercayaan lewat verifikasi listing kos oleh admin, ulasan, dan jalur pengaduan.
- Menyediakan model bisnis berkelanjutan lewat komisi transaksi.

**Non-Goals (v1)**
- Kos di luar wilayah Tanjungpinang.
- Chat real-time antar pengguna.
- Kontrak sewa digital bertanda tangan hukum formal.
- Aplikasi mobile native (fokus web responsif dulu).

## 4. Users / Actors

| Aktor | Peran |
|---|---|
| Pemilik Kos | Mendaftarkan dan mengelola kos, menanggapi pemesanan, mengelola penghuni/deposit, serta melihat laporan; pembayaran dikonfirmasi server |
| Penyewa (Pembeli) | Mencari kos, memesan, membayar sewa setiap bulan, memberi ulasan, dan mengajukan berhenti sewa |
| Admin | Memverifikasi kos yang didaftarkan, mengelola pengguna, memoderasi ulasan, menengahi pengaduan, dan memantau platform |
| Proses internal (bukan aktor use case) | Penjadwal/worker membuat tagihan, pengingat, rekonsiliasi dan perhitungan ketersediaan di dalam batas PAPIKOS |
| Layanan Eksternal | Midtrans (pembayaran), OpenStreetMap (peta), Google (login), dan provider email (OTP login, reset sandi, dan notifikasi) |

**Target pengguna:** siapa saja (mahasiswa, pekerja, pemilik properti) di Tanjungpinang yang mencari atau menyewakan kos.

## 5. Assumptions

- Admin ditambahkan sebagai aktor untuk memverifikasi kos, memoderasi ulasan, menengahi pengaduan, dan menjaga kualitas data pada marketplace.
- Sistem menggunakan Midtrans untuk pembayaran dan Leaflet dengan OpenStreetMap untuk tampilan peta. Login Google serta OTP email digunakan setelah provider masing-masing dikonfigurasi.
- Registrasi tidak meminta identitas resmi atau nomor HP. Untuk pengajuan sewa baru, penyewa melengkapi nama dan memverifikasi nomor HP.
- Database aplikasi menggunakan MySQL dengan koneksi `mysql` dan karakter `utf8mb4`.
- Platform mengenakan komisi dari setiap transaksi sewa yang berhasil sebagai model bisnis marketplace; besaran komisi merupakan usulan awal dan dapat disesuaikan dengan kesepakatan kelompok atau arahan dosen.
- Nilai pada kolom "Ukuran / Acuan" kebutuhan non-fungsional merupakan usulan dan dapat disesuaikan dengan kesepakatan kelompok atau arahan dosen.
- Kolom "Prioritas" pada kebutuhan fungsional mengikuti skema MoSCoW: **Wajib** (fitur inti agar sistem dapat digunakan), **Penting** (memperkuat kualitas dan kepercayaan, disarankan ada), dan **Tambahan** (dapat menyusul pada iterasi berikutnya).

## 6. User Stories (per area fitur)

### 6.1 Autentikasi & Akun
- Sebagai calon pengguna, saya bisa mendaftar dengan nama, email, sandi, dan peran, tanpa memasukkan data KTP.
- Sebagai penyewa dengan akun aktif, saya bisa mengajukan kos setelah login tanpa verifikasi tambahan.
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
- Sebagai pengguna, saya menerima notifikasi pemesanan baru/hasil konfirmasi, pengingat jatuh tempo (H-3, H-1, H), status pembayaran, dan status keberlanjutan sewa ; di dalam aplikasi dan email.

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
| FR-01 | Registrasi akun | Penyewa atau Pemilik Kos dapat mendaftar dengan nama, email unik, kata sandi, dan peran, atau dengan Google lalu memilih peran tanpa membuat kata sandi. Registrasi tidak memakai soal hitung atau OTP aktivasi. | Wajib |
| FR-02 | Tautkan akun Google | Pengguna yang sudah masuk dapat menautkan akun Google dengan email terverifikasi yang sama melalui Pengaturan Akun. Penautan tidak membuat akun baru; satu identitas Google hanya dapat tertaut ke satu akun. | Wajib |
| FR-03 | Verifikasi kontak | Email atau nomor HP baru dikonfirmasi dengan kode sekali pakai. Verifikasi nomor HP diwajibkan sebelum pengajuan sewa, bukan untuk registrasi atau login. | Wajib |
| FR-04 | Login | Pengguna masuk dengan email dan kata sandi, atau dengan Google yang sudah terhubung. Jika OTP email login diaktifkan, sesi login dengan sandi baru dibuat setelah kode diverifikasi. Pengguna diarahkan sesuai perannya. | Wajib |
| FR-05 | Logout | Pengguna dapat keluar dari sistem dan sesi diakhiri. | Wajib |
| FR-06 | Kelola profil dan kata sandi | Pengguna dapat mengubah profil. Pengguna dengan akun sandi dapat mengganti sandi dan email; perubahan sandi mencabut sesi lama, dan perubahan email memutus tautan Google. Email akun Google tanpa sandi tidak dapat diganti di PAPIKOS. Peran tidak dapat diganti sendiri. | Wajib |
| FR-07 | Kelola pengguna | Admin dapat melihat pengguna serta mengaktifkan/nonaktifkan akun dengan alasan dan audit. Penonaktifan mencabut sesi, tidak menghapus transaksi/hunian; admin terakhir tidak dapat dinonaktifkan. | Wajib |

### 7.2 Pengelolaan Kos (Fitur 2)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-08 | Pendaftaran kos | Pemilik mengisi formulir data kos: nama kos, alamat lengkap, kecamatan/kelurahan, tipe (putra/putri/campur), deskripsi, peraturan kos, dan kontak. | Wajib |
| FR-09 | Penentuan lokasi | Pemilik memilih lokasi kos pada peta digital atau memasukkan alamat, lalu mengonfirmasi koordinat lintang/bujur. Koordinat tersimpan digunakan untuk perhitungan jarak; kegagalan geocoding tidak boleh menghasilkan lokasi palsu. | Wajib |
| FR-10 | Kelola tipe kamar dan harga | Setiap kos memiliki satu atau lebih tipe kamar berisi fasilitas, harga sewa per bulan, dan jumlah total kamar per tipe. | Wajib |
| FR-11 | Unggah foto kos | Pemilik dapat mengunggah (maksimal 10 foto per kos), mengganti, dan menghapus foto kos dan kamar. Admin dapat meminta penggantian foto yang tidak layak saat proses verifikasi. | Wajib |
| FR-12 | Ubah, nonaktifkan, dan hapus kos | Pemilik dapat mengubah kosnya, menonaktifkan visibilitas, atau mengarsipkan kos. Penghapusan ditolak selama ada pemesanan, hold, sewa, atau kewajiban berjalan. Riwayat tetap disimpan; perubahan material memerlukan verifikasi ulang. Nonaktif tidak menghentikan layanan penghuni. | Wajib |
| FR-13 | Kelola ketersediaan kamar | Ketersediaan per tipe = kapasitas total dikurangi alokasi sewa terjadwal/aktif dan hold ditahan/direkonsiliasi. Nilai dihitung sistem, bukan diedit pemilik; kapasitas tidak boleh kurang dari alokasi + hold. Alokasi dilepas setelah keluar fisik efektif; hold dilepas setelah pembatalan/kedaluwarsa terkonfirmasi. | Wajib |
| FR-14 | Verifikasi kos | Admin meninjau kos yang baru didaftarkan, lalu menyetujui (kos tayang) atau menolak disertai alasan. | Wajib |

### 7.3 Pencarian dan Penelusuran Kos

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-15 | Menu telusur kos | Sistem menampilkan daftar kos yang telah tayang dan dapat ditelusuri melalui menu kategori (tipe kos, rentang harga, dan kecamatan). | Wajib |
| FR-16 | Pencarian kata kunci | Penyewa dapat mencari kos berdasarkan nama kos, alamat, atau kawasan. | Wajib |
| FR-17 | Filter dan pengurutan | Hasil pencarian dapat difilter (harga, tipe, fasilitas, ketersediaan) dan diurutkan (harga, terbaru, jarak, rating). | Wajib |
| FR-18 | Pencarian jarak terdekat | Sistem mengurutkan jarak garis lurus dari lokasi pengguna atau titik acuan. Pilihan awal tanpa batas; pengguna dapat membatasi hasil daftar dan peta ke radius 1, 3, 5, atau 10 km. Kilometer ditampilkan dengan satu desimal. | Wajib |
| FR-19 | Detail kos | Sistem menampilkan detail kos: foto, fasilitas, harga, peraturan, lokasi pada peta OpenStreetMap, ketersediaan kamar, kontak pemilik, serta rata-rata rating dan jumlah ulasan. Setelah login, pengguna dapat menyimpan/menghapus kos pilihan dan melihat Kos Tersimpan; pilihan disimpan per akun di database dan tetap ada setelah logout/login. | Wajib |

### 7.4 Pemesanan dan Konfirmasi Ketersediaan (Fitur 3)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-20 | Pengajuan pemesanan | Penyewa aktif yang sudah masuk, mengisi nama, dan memverifikasi nomor HP dapat mengajukan kos. NIK, foto KTP, dan foto profil tidak diwajibkan. Penyewa memilih tipe kamar dan tanggal mulai untuk kos yang masih tayang dan mempunyai kapasitas. Pengajuan idempoten menunggu konfirmasi; belum menahan kamar atau membuat tagihan. Harga, deposit, komisi, dan kebijakan disalin sebagai snapshot. | Wajib |
| FR-21 | Konfirmasi ketersediaan | Pemilik kos terkait menerima/menolak pengajuan sebelum tenggat konfirmasi. Penerimaan mengecek ulang dan mengunci kapasitas agar persetujuan bersamaan tidak overbooking; penolakan menyimpan alasan. Lewat tenggat: kedaluwarsa otomatis melalui proses internal. | Wajib |
| FR-22 | Status pemesanan | Status pemesanan: menunggu_konfirmasi, dikonfirmasi, pembatalan_diproses, ditolak, dibatalkan, kedaluwarsa, terbayar. Status sewa dipisahkan: terjadwal, aktif, selesai, dibatalkan. Status pengajuan keluar, tagihan, dan pembayaran disimpan terpisah; tidak ditumpuk pada satu kolom. | Wajib |
| FR-23 | Pembatalan pemesanan | Pembatalan sebelum lunas merekonsiliasi pembayaran yang belum pasti sebelum melepas reservasi. Penyewa dapat membatalkan sewa terjadwal yang sudah lunas sebelum tanggal mulai hanya setelah mengonfirmasi pratinjau biaya terkini. Deposit masuk total refund yang ditangani operator, bukan transfer otomatis. Setelah sewa dimulai, gunakan pengajuan keluar. | Wajib |
| FR-24 | Penahanan kamar | Konfirmasi pemilik membuat satu hold kapasitas hingga tenggat pembayaran, secara atomik bersama tagihan awal dan status dikonfirmasi. Hold berubah menjadi alokasi saat pembayaran awal sukses; pembatalan/kedaluwarsa hanya melepasnya setelah dipastikan tidak dibayar. Hold direkonsiliasi tetap dihitung dalam stok. | Wajib |

### 7.5 Pembayaran dan Konfirmasi Penempatan (Fitur 4)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-25 | Tagihan awal | Setelah konfirmasi sah, sistem membuat satu tagihan awal berisi sewa bulan pertama dan deposit bila ada, berikut rincian dan batas pembayaran, dalam transaksi yang sama dengan hold. Nominal bersumber snapshot server; deposit hanya pada tagihan awal. | Wajib |
| FR-26 | Pembayaran melalui web | Penyewa membuka tagihan dan klik Bayar. Server memvalidasi kepemilikan, nominal, status dan alokasi; membuat/menggunakan percobaan pembayaran dengan order_id unik lalu meminta token Snap Midtrans. Pengguna memilih metode pada Snap. Attempt aktif digunakan kembali; timeout direkonsiliasi sebelum retry baru. | Wajib |
| FR-27 | Konfirmasi pembayaran | Konfirmasi dilakukan server lewat webhook tervalidasi dan/atau rekonsiliasi status Midtrans. Event dideduplikasi; nominal/order_id harus cocok; callback browser tidak melunasi tagihan. Pending belum lunas; status terminal gagal dapat dicoba ulang jika tagihan masih eligible. Refund/reversal dicatat sebagai koreksi terpisah. | Wajib |
| FR-28 | Konfirmasi penempatan | Pembayaran awal terkonfirmasi melunasi tagihan dan mengubah hold menjadi satu alokasi sewa. Bila tanggal mulai belum tiba, sewa terjadwal; menjadi aktif pada tanggal mulai, tanpa menambah alokasi lagi. Pembayaran bulanan tidak membuat penghuni atau alokasi baru. Sukses setelah hold dilepas masuk penanganan refund tanpa overbooking. | Wajib |
| FR-29 | Tagihan bulanan berulang | Penjadwal internal membuat satu tagihan bulanan unik per sewa dan periode selama sewa berjalan hingga akhir efektif. Percobaan pembayaran Midtrans dibuat ketika penyewa memilih Bayar, bukan otomatis untuk semua bulan. Deposit tidak ditagih ulang; tidak ada auto-debit tanpa persetujuan/integrasi khusus. | Wajib |
| FR-30 | Bukti pembayaran | Setiap tagihan yang lunas menghasilkan satu kuitansi digital yang dapat dilihat/diunduh pemilik hak akses. Webhook ulang dan pembayaran bulanan tidak menggandakan kuitansi untuk tagihan yang sama. | Wajib |
| FR-31 | Komisi dan pencairan dana pemilik | Komisi sewa bersumber dari snapshot; deposit bukan hak pemilik. Pencairan sewa terjadwal ditahan sampai sewa aktif. Pencairan tetap dapat dicatat setelah sewa selesai. Untuk sewa yang dibatalkan, yang dapat dicairkan hanya sisa hak atas biaya batal setelah refund penyewa berhasil atau jika tidak diperlukan. Operator mencatat transfer dengan bukti; settlement Midtrans bukan bukti pencairan. | Penting |
| FR-32 | Pengajuan keluar kos | Penyewa aktif mengajukan tanggal keluar dengan pemberitahuan H-30 atau pengecualian pemilik yang tercatat. Persetujuan menjadwalkan akhir, tanpa langsung melepas kamar. Sewa diselesaikan dan alokasi dilepas ketika tanggal efektif tercapai dan keluar fisik dikonfirmasi; periode tagihan sesudah akhir dihentikan, utang lama tetap tercatat. | Wajib |
| FR-33 | Pengembalian deposit | Setelah keluar efektif, pemilik mencatat keputusan deposit: nominal kembali + potongan = deposit diterima; potongan wajib alasan. Pengembalian positif berstatus menunggu_transfer; dana baru disebut dikembalikan setelah bukti transfer/hasil nyata tercatat. Tanpa deposit proses dilewati; nominal kembali nol dicatat selesai_tanpa_transfer. Pengembalian deposit berbeda dari refund transaksi gateway. | Penting |
| FR-34 | Penanganan tunggakan | Tagihan lewat jatuh tempo yang belum lunas menghasilkan status tunggakan pada laporan dan peringatan bertingkat. Pemutusan sewa hanya oleh pemilik setelah ambang kebijakan yang disepakati; keputusan menjadwalkan akhir, tidak langsung melepas hunian yang masih ditempati. Pelunasan memperbarui tunggakan tanpa membuat sewa baru. | Penting |

### 7.6 Notifikasi Keberlanjutan (Fitur 5)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-35 | Notifikasi pemesanan | Pemilik menerima notifikasi pemesanan baru, dan Penyewa menerima notifikasi hasil konfirmasi ketersediaan. | Wajib |
| FR-36 | Pengingat jatuh tempo | Sistem mengirim pengingat pembayaran sebelum jatuh tempo (misalnya H-3, H-1, dan hari H) serta pemberitahuan keterlambatan. | Wajib |
| FR-37 | Notifikasi pembayaran | Penyewa dan Pemilik menerima notifikasi ketika pembayaran diterima, gagal, atau menunggu konfirmasi. | Wajib |
| FR-38 | Notifikasi keberlanjutan sewa | Sistem memberi tahu status keberlanjutan sewa, termasuk pengajuan keluar kos dan berakhirnya masa sewa. | Wajib |
| FR-39 | Pusat notifikasi | Pusat notifikasi menampilkan hanya notifikasi penerima sendiri dengan status baca. Event setelah commit menghasilkan notifikasi aplikasi dan pengiriman email/WhatsApp yang dikonfigurasi; kegagalan kanal dicoba ulang tanpa membatalkan transaksi asal atau menghilangkan notifikasi aplikasi. | Wajib |

### 7.7 Riwayat dan Laporan Penggunaan (Fitur 6)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-40 | Riwayat penyewa | Penyewa dapat melihat riwayat pemesanan, pembayaran, dan masa tinggal di setiap kos. | Wajib |
| FR-41 | Riwayat pemilik | Pemilik dapat melihat riwayat pemesanan, daftar penghuni, dan transaksi untuk setiap kosnya. | Wajib |
| FR-42 | Laporan pemilik | Laporan pemilik mengagregasi pendapatan sewa bersih, komisi, deposit titipan, refund, pencairan, okupansi dan tunggakan secara terpisah berdasarkan ledger dan alokasi. Sewa terjadwal dibedakan dari hunian aktif; deposit bukan pendapatan sewa. | Wajib |
| FR-43 | Ekspor laporan | Laporan dan riwayat dapat diekspor ke format PDF atau Excel. | Tambahan |
| FR-44 | Laporan admin | Admin dapat melihat statistik platform: jumlah pengguna, kos, pemesanan, transaksi, ulasan, dan pengaduan. | Wajib |

### 7.8 Ulasan dan Reputasi (Fitur 7 ; Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-45 | Pemberian ulasan | Penyewa yang memiliki sewa berstatus selesai dan keluar efektif terkonfirmasi dapat mengirim satu ulasan per sewa dengan rating 1 sampai 5 dan teks. Kepemilikan, eligibility dan duplikasi divalidasi server. | Penting |
| FR-46 | Tampilan rating kos | Rata-rata rating, jumlah dan daftar ulasan hanya menghitung ulasan terlihat. Tanpa ulasan ditampilkan belum ada ulasan; perubahan moderasi memperbarui agregasi agar tidak menghitung ulasan tersembunyi/dihapus. | Penting |
| FR-47 | Moderasi ulasan | Admin menyembunyikan/menghapus logis ulasan melanggar ketentuan dengan alasan dan audit. Versi data diperiksa; agregasi rating diperbarui; jejak moderasi dipertahankan. | Penting |

### 7.9 Pengaduan dan Resolusi Sengketa (Fitur 8 ; Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-48 | Pengajuan pengaduan | Penyewa/pemilik sebagai pihak dalam pemesanan terkait dapat mengajukan pengaduan berketerangan dan bukti privat. Akses bukti dibatasi; validasi berkas, idempotensi pengajuan dan penanganan unggah gagal wajib diterapkan. | Penting |
| FR-49 | Penanganan pengaduan | Admin meninjau bukti, mencatat klarifikasi kedua pihak, lalu memperbarui diproses/selesai/ditolak dengan hasil/alasan dan tindak lanjut. Bukti belum cukup tetap diproses. Keputusan yang membutuhkan refund membuka kasus keuangan terpisah, bukan langsung menandai transfer berhasil. | Penting |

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
| NFR-10 | Privasi | Sistem tidak meminta, menyimpan, atau mengirim NIK dan foto KTP dalam alur akun dan pemesanan. | Formulir dan data akun tidak memuat dokumen identitas |
| NFR-11 | Keamanan | Kunci API dan kredensial layanan eksternal disimpan di sisi server dan tidak ditampilkan pada kode sisi klien. | Konfigurasi server / variabel lingkungan |
| NFR-12 | Keamanan | Webhook Midtrans diverifikasi signature, order_id, nominal dan status; event berulang/tidak berurutan tidak menghasilkan efek keuangan ganda. | Signature SHA512; deduplikasi; rekonsiliasi GET Status |
| NFR-13 | Keandalan | Timeout layanan eksternal tidak ditafsirkan sebagai sukses atau gagal pasti. Percobaan pembayaran berstatus tidak_pasti direkonsiliasi. | Retry terbatas, backoff dan penanganan hasil ambigu |
| NFR-14 | Ketersediaan | Sistem dapat diakses setiap saat kecuali saat pemeliharaan terjadwal. | Ketersediaan ≥ 99% per bulan |
| NFR-15 | Keandalan | Data dicadangkan secara berkala dan dapat dipulihkan. | Backup otomatis harian |
| NFR-16 | Keandalan | Konfirmasi, hold, alokasi, pelunasan, kuitansi dan ledger dijaga dengan transaksi basis data serta idempotensi. Dana ekstra yang benar-benar diterima tidak dihilangkan dan masuk kasus refund. | Lock kapasitas/tagihan; unique event, order_id, tagihan-periode; invariants ledger |
| NFR-17 | Kegunaan | Antarmuka berbahasa Indonesia, konsisten, dan mudah dipelajari; pengguna baru dapat mencari dan memesan kos tanpa panduan khusus. | Pemesanan dapat diselesaikan dalam ≤ 5 langkah |
| NFR-18 | Kegunaan | Tampilan responsif dan nyaman digunakan pada desktop, tablet, dan ponsel. | Lebar layar 360 px ke atas |
| NFR-19 | Kompatibilitas | Aplikasi berjalan pada peramban modern tanpa perlu instalasi tambahan. | Chrome, Firefox, Edge, Safari (versi terbaru) |
| NFR-20 | Akurasi | Jarak garis lurus dihitung Haversine dari koordinat valid; jarak rute hanya bila layanan routing khusus ditambahkan. | Km satu desimal; label jarak garis lurus; fallback titik acuan |
| NFR-21 | Integritas data | Seluruh masukan divalidasi di sisi klien dan server, termasuk format dan ukuran berkas unggahan. | Foto JPG/PNG, maks. 2 MB per berkas |
| NFR-22 | Pemeliharaan | Kode dibuat modular dan terdokumentasi sehingga mudah dikembangkan, misalnya untuk menambah wilayah selain Tanjungpinang. | Struktur modular dan dokumentasi kode |
| NFR-23 | Skalabilitas | Penambahan jumlah kos, pengguna, dan transaksi tidak memerlukan perancangan ulang sistem. | Basis data terindeks dan ternormalisasi |
| NFR-24 | Keterlacakan | Perubahan status akun/kos/pemesanan/sewa, pembayaran, pencairan, deposit, moderasi dan pengaduan dicatat beserta pelaku, waktu, alasan serta versi. | Audit append-only; data rahasia tidak dicatat mentah |
| NFR-25 | Ketepatan waktu | Event bisnis memasuki antrean notifikasi setelah commit; pengiriman eksternal dicatat, dicoba ulang dan dapat ditangani bila gagal. | Target enqueue <= 1 menit; latensi delivery mengikuti provider |
| NFR-26 | Keamanan | Sistem membatasi percobaan login dan registrasi berulang dari sumber yang sama. | Maks. 5 login sandi yang gagal per email dan IP, lalu penguncian 15 menit; pembatasan permintaan tetap berlaku pada registrasi dan reset sandi. |
| NFR-27 | Aksesibilitas | Antarmuka mengikuti pedoman aksesibilitas dasar agar dapat digunakan pengguna dengan keterbatasan tertentu. | Kontras warna memadai, navigasi keyboard, teks alternatif gambar (mengacu WCAG 2.1 level A) |
| NFR-28 | Keandalan | Registrasi dan pengajuan tidak membutuhkan layanan identitas. Login sandi berfungsi tanpa provider Google atau email jika OTP login tidak diaktifkan. Jika OTP aktif, gagal kirim kode tidak membuat sesi. | Uji alur tanpa kredensial dan kondisi email gagal |
| NFR-29 | Keuangan | Sewa, komisi, deposit, refund dan pencairan dicatat terpisah; entri koreksi tidak menimpa penerimaan sebelumnya. | Rupiah integer; pembulatan konsisten; ledger seimbang; payout berdasarkan bukti |

## 9. Traceability

### 9.1 Pemetaan Fitur terhadap Kebutuhan Fungsional

| Fitur | Kebutuhan Fungsional |
|---|---|
| Fitur 1: Login/Logout/Register | FR-01, FR-03 s.d. FR-07 |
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
| NFR-09, NFR-10 | Fitur 1, Fitur 2 (pelindungan dan minimisasi data pribadi) |
| NFR-13, NFR-16 | Fitur 3, Fitur 4 (transaksi pemesanan dan pembayaran) |
| NFR-14, NFR-15, NFR-23 | Seluruh fitur (ketersediaan dan keandalan platform) |
| NFR-17, NFR-18, NFR-19, NFR-27 | Seluruh fitur (kegunaan, kompatibilitas, aksesibilitas antarmuka) |
| NFR-20 | Pencarian kos (perhitungan jarak) |
| NFR-21 | Fitur 2 (unggahan foto kos) |
| NFR-22 | Seluruh fitur (pemeliharaan kode) |
| NFR-24 | Fitur 1, Fitur 3, Fitur 4, Fitur 7, Fitur 8 (keterlacakan aktivitas) |
| NFR-25 | Fitur 5 (ketepatan waktu notifikasi) |
| NFR-28 | Fitur 1, Fitur 3 (kemandirian dari provider dan kegagalan pengiriman OTP login) |
| NFR-29 | Fitur 4, Fitur 6 (komisi dan laporan keuangan) |

## 10. Out of Scope (v1)

- Ekspansi kos di luar wilayah Tanjungpinang.
- Kontrak sewa digital bertanda tangan hukum formal.
- Chat real-time antar pengguna.
- Aplikasi mobile native (fokus web responsif dulu).
- Pengumpulan NIK/foto KTP dan verifikasi identitas melalui Dukcapil atau e-KYC.

## 11. Success Metrics

- Waktu rata-rata dari cari kemudian pesan kos ≤ 5 langkah (sesuai NFR-17).
- Tingkat konversi pencarian kemudian pemesanan.
- Jumlah kos terverifikasi aktif per bulan.
- Rata-rata rating platform & tingkat resolusi pengaduan.
- Retensi pemilik kos (kos yang tetap aktif setelah 3 bulan).

## 12. Open Questions

- Besaran komisi platform final ; menunggu kesepakatan kelompok/dosen.
- Kebijakan pasti pemotongan deposit saat penyewa keluar.

## 13. Change Log dari Versi Sebelumnya

- Mengganti verifikasi KTP dan soal hitung dengan alur akun manual atau Google. OTP email dapat diaktifkan untuk login sandi tetapi bukan syarat pengajuan kos setelah login.
- Menambahkan Fitur 7: Ulasan dan Reputasi (FR-45 s.d. FR-47), sebagai mekanisme kepercayaan yang sebelumnya belum ada pada marketplace ini.
- Menambahkan Fitur 8: Pengaduan dan Resolusi Sengketa (FR-48 s.d. FR-49), untuk menangani konflik antara Penyewa dan Pemilik yang sebelumnya tidak difasilitasi sistem.
- Memperjelas model bisnis platform melalui FR-31 (komisi dan pencairan dana pemilik) beserta NFR-29, karena versi sebelumnya belum menjelaskan sumber pendapatan marketplace.
- Memperbaiki FR-13 (kelola ketersediaan kamar) agar angka ketersediaan dihitung otomatis oleh sistem, bukan dapat ditimpa manual oleh pemilik, untuk mencegah selisih data.
- Menambahkan masa pemberitahuan minimum pada pengajuan keluar kos (FR-32) dan kebijakan pengembalian deposit (FR-33 baru) yang sebelumnya tidak diatur.
- Menambahkan penanganan tunggakan (FR-34 baru) sebagai kelanjutan dari laporan tunggakan yang sebelumnya hanya bersifat informatif.
- Menambahkan kebutuhan non-fungsional baru: pembatasan percobaan login/registrasi (NFR-26) dan aksesibilitas dasar (NFR-27).
- Menambahkan kolom Prioritas pada tabel kebutuhan fungsional, serta melengkapi traceability dengan pemetaan kebutuhan non-fungsional terhadap fitur terkait (Bagian 9.2).

## 14. Rancangan sistem

Rancangan akun terbaru tercantum di FR-01 hingga FR-07. [Laporan dan diagram](build-laporan/sumber/LAPORAN_PAPIKOS.md) mendokumentasikan versi sebelumnya.
                                                                                                                                                                                                                                                                                                                                                                                                                                              