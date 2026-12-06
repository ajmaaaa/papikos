# Analisis Kebutuhan PAPIKOS - Revisi 4

### Kebutuhan fungsional (FR-01 sampai FR-49)

### Autentikasi dan Akun (Fitur 1)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-01 | Registrasi akun | Sistem menyediakan formulir registrasi untuk Pemilik Kos dan Penyewa (nama lengkap, email, nomor HP, kata sandi, dan peran). Email dan nomor HP harus unik. | Wajib |
| FR-02 | Verifikasi identitas | Saat registrasi, pengguna memasukkan NIK dan nama sesuai KTP, lalu sistem memverifikasi kesesuaian data melalui API Dukcapil sebelum akun diaktifkan. NIK yang sudah terverifikasi pada satu akun tidak dapat digunakan untuk mendaftarkan akun lain. Jika verifikasi gagal, pengguna diminta memperbaiki data. | Wajib |
| FR-03 | Verifikasi nomor HP | Sistem mengirimkan kode OTP ke nomor HP yang didaftarkan; akun baru aktif sepenuhnya setelah OTP dimasukkan dan diverifikasi benar. | Penting |
| FR-04 | Login | Pengguna masuk menggunakan email/nomor HP dan kata sandi, lalu diarahkan ke dasbor sesuai perannya. | Wajib |
| FR-05 | Logout | Pengguna dapat keluar dari sistem dan sesi diakhiri. | Wajib |
| FR-06 | Kelola profil dan kata sandi | Pengguna dapat mengubah profil yang diizinkan, mengganti kata sandi setelah verifikasi sandi lama, dan mereset melalui token email sekali pakai. Perubahan email/HP memerlukan verifikasi kontak baru; perubahan sandi mencabut sesi lama. NIK dan peran tidak dapat diubah sendiri. | Wajib |
| FR-07 | Kelola pengguna | Admin dapat melihat pengguna serta mengaktifkan/nonaktifkan akun dengan alasan dan audit. Penonaktifan mencabut sesi, tidak menghapus transaksi/hunian; admin terakhir tidak dapat dinonaktifkan. | Wajib |

### Pengelolaan Kos (Fitur 2)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-08 | Pendaftaran kos | Pemilik mengisi formulir data kos: nama kos, alamat lengkap, kecamatan/kelurahan, tipe (putra/putri/campur), deskripsi, peraturan kos, dan kontak. | Wajib |
| FR-09 | Penentuan lokasi | Pemilik memilih lokasi kos pada peta digital atau memasukkan alamat, lalu mengonfirmasi koordinat lintang/bujur. Koordinat tersimpan digunakan untuk perhitungan jarak; kegagalan geocoding tidak boleh menghasilkan lokasi palsu. | Wajib |
| FR-10 | Kelola tipe kamar dan harga | Setiap kos memiliki satu atau lebih tipe kamar berisi fasilitas, harga sewa per bulan, dan jumlah total kamar per tipe. | Wajib |
| FR-11 | Unggah foto kos | Pemilik dapat mengunggah (maksimal 10 foto per kos), mengganti, dan menghapus foto kos dan kamar. Admin dapat meminta penggantian foto yang tidak layak saat proses verifikasi. | Wajib |
| FR-12 | Ubah, nonaktifkan, dan hapus kos | Pemilik dapat mengubah kosnya, menonaktifkan visibilitas, atau mengarsipkan kos. Penghapusan ditolak selama ada pemesanan, hold, sewa, atau kewajiban berjalan. Riwayat tetap disimpan; perubahan material memerlukan verifikasi ulang. Nonaktif tidak menghentikan layanan penghuni. | Wajib |
| FR-13 | Kelola ketersediaan kamar | Ketersediaan per tipe = kapasitas total dikurangi alokasi sewa terjadwal/aktif dan hold ditahan/direkonsiliasi. Nilai dihitung sistem, bukan diedit pemilik; kapasitas tidak boleh kurang dari alokasi + hold. Alokasi dilepas setelah keluar fisik efektif; hold dilepas setelah pembatalan/kedaluwarsa terkonfirmasi. | Wajib |
| FR-14 | Verifikasi kos | Admin meninjau kos yang baru didaftarkan, lalu menyetujui (kos tayang) atau menolak disertai alasan. | Wajib |

### Pencarian dan Penelusuran Kos

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-15 | Menu telusur kos | Sistem menampilkan daftar kos yang telah tayang dan dapat ditelusuri melalui menu kategori (tipe kos, rentang harga, dan kecamatan). | Wajib |
| FR-16 | Pencarian kata kunci | Penyewa dapat mencari kos berdasarkan nama kos, alamat, atau kawasan. | Wajib |
| FR-17 | Filter dan pengurutan | Hasil pencarian dapat difilter (harga, tipe, fasilitas, ketersediaan) dan diurutkan (harga, terbaru, jarak, rating). | Wajib |
| FR-18 | Pencarian jarak terdekat | Sistem mengurutkan berdasarkan jarak garis lurus Haversine dari koordinat pengguna dengan izin geolokasi atau titik acuan. Jarak ditampilkan dalam kilometer dengan satu desimal dan label jarak garis lurus; Satu Maps/OSM menyediakan tampilan peta, bukan otomatis API kalkulasi jarak. Jika izin ditolak, pengguna dapat memilih titik acuan. | Wajib |
| FR-19 | Detail kos | Sistem menampilkan detail kos: foto, fasilitas, harga, peraturan, lokasi pada peta Satu Maps, ketersediaan kamar, kontak pemilik, serta rata-rata rating dan jumlah ulasan. | Wajib |

### Pemesanan dan Konfirmasi Ketersediaan (Fitur 3)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-20 | Pengajuan pemesanan | Penyewa aktif yang login memilih tipe kamar dan tanggal mulai tidak di masa lalu, lalu mengajukan untuk kos yang masih tayang dan memiliki kapasitas saat ini. Pengajuan idempoten berstatus menunggu_konfirmasi; belum membuat tagihan atau menahan kamar. Harga, deposit, komisi, dan kebijakan disalin sebagai snapshot. | Wajib |
| FR-21 | Konfirmasi ketersediaan | Pemilik kos terkait menerima/menolak pengajuan sebelum tenggat konfirmasi. Penerimaan mengecek ulang dan mengunci kapasitas agar persetujuan bersamaan tidak overbooking; penolakan menyimpan alasan. Lewat tenggat: kedaluwarsa otomatis melalui proses internal. | Wajib |
| FR-22 | Status pemesanan | Status pemesanan: menunggu_konfirmasi, dikonfirmasi, pembatalan_diproses, ditolak, dibatalkan, kedaluwarsa, terbayar. Status sewa dipisahkan: terjadwal, aktif, selesai. Status pengajuan keluar, tagihan, dan pembayaran disimpan terpisah; tidak ditumpuk pada satu kolom. | Wajib |
| FR-23 | Pembatalan pemesanan | Penyewa membatalkan pemesanan miliknya selama belum lunas dan masih menunggu/dikonfirmasi. Jika transaksi gateway sudah ada, sistem merekonsiliasi dan menutup transaksi yang dapat dibatalkan sebelum melepas hold. Sukses bersamaan menolak pembatalan; hasil tidak pasti tetap diproses dan hold tidak dilepas. | Wajib |
| FR-24 | Penahanan kamar | Konfirmasi pemilik membuat satu hold kapasitas hingga tenggat pembayaran, secara atomik bersama tagihan awal dan status dikonfirmasi. Hold berubah menjadi alokasi saat pembayaran awal sukses; pembatalan/kedaluwarsa hanya melepasnya setelah dipastikan tidak dibayar. Hold direkonsiliasi tetap dihitung dalam stok. | Wajib |

### Pembayaran dan Konfirmasi Penempatan (Fitur 4)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-25 | Tagihan awal | Setelah konfirmasi sah, sistem membuat satu tagihan awal berisi sewa bulan pertama dan deposit bila ada, berikut rincian dan batas pembayaran, dalam transaksi yang sama dengan hold. Nominal bersumber snapshot server; deposit hanya pada tagihan awal. | Wajib |
| FR-26 | Pembayaran melalui web | Penyewa membuka tagihan dan klik Bayar. Server memvalidasi kepemilikan, nominal, status dan alokasi; membuat/menggunakan percobaan pembayaran dengan order_id unik lalu meminta token Snap Midtrans. Pengguna memilih metode pada Snap. Attempt aktif digunakan kembali; timeout direkonsiliasi sebelum retry baru. | Wajib |
| FR-27 | Konfirmasi pembayaran | Konfirmasi dilakukan server lewat webhook tervalidasi dan/atau rekonsiliasi status Midtrans. Event dideduplikasi; nominal/order_id harus cocok; callback browser tidak melunasi tagihan. Pending belum lunas; status terminal gagal dapat dicoba ulang jika tagihan masih eligible. Refund/reversal dicatat sebagai koreksi terpisah. | Wajib |
| FR-28 | Konfirmasi penempatan | Pembayaran awal terkonfirmasi melunasi tagihan dan mengubah hold menjadi satu alokasi sewa. Bila tanggal mulai belum tiba, sewa terjadwal; menjadi aktif pada tanggal mulai, tanpa menambah alokasi lagi. Pembayaran bulanan tidak membuat penghuni atau alokasi baru. Sukses setelah hold dilepas masuk penanganan refund tanpa overbooking. | Wajib |
| FR-29 | Tagihan bulanan berulang | Penjadwal internal membuat satu tagihan bulanan unik per sewa dan periode selama sewa berjalan hingga akhir efektif. Percobaan pembayaran Midtrans dibuat ketika penyewa memilih Bayar, bukan otomatis untuk semua bulan. Deposit tidak ditagih ulang; tidak ada auto-debit tanpa persetujuan/integrasi khusus. | Wajib |
| FR-30 | Bukti pembayaran | Setiap tagihan yang lunas menghasilkan satu kuitansi digital yang dapat dilihat/diunduh pemilik hak akses. Webhook ulang dan pembayaran bulanan tidak menggandakan kuitansi untuk tagihan yang sama. | Wajib |
| FR-31 | Komisi dan pencairan dana pemilik | Setiap pembayaran sewa sukses dicatat pada ledger dengan komisi berdasarkan snapshot persentase sewa, tanpa komisi atas deposit. Deposit dicatat sebagai titipan terpisah. Hak pendapatan pemilik dan status pencairan menunggu/diproses/berhasil/gagal dibedakan; penerimaan Midtrans tidak otomatis berarti dana sudah diteruskan. Pencairan v1 dilakukan operator dan dicatat dengan bukti; integrasi disbursement memerlukan cakupan tersendiri. | Penting |
| FR-32 | Pengajuan keluar kos | Penyewa aktif mengajukan tanggal keluar dengan pemberitahuan H-30 atau pengecualian pemilik yang tercatat. Persetujuan menjadwalkan akhir, tanpa langsung melepas kamar. Sewa diselesaikan dan alokasi dilepas ketika tanggal efektif tercapai dan keluar fisik dikonfirmasi; periode tagihan sesudah akhir dihentikan, utang lama tetap tercatat. | Wajib |
| FR-33 | Pengembalian deposit | Setelah keluar efektif, pemilik mencatat keputusan deposit: nominal kembali + potongan = deposit diterima; potongan wajib alasan. Pengembalian positif berstatus menunggu_transfer; dana baru disebut dikembalikan setelah bukti transfer/hasil nyata tercatat. Tanpa deposit proses dilewati; nominal kembali nol dicatat selesai_tanpa_transfer. Pengembalian deposit berbeda dari refund transaksi gateway. | Penting |
| FR-34 | Penanganan tunggakan | Tagihan lewat jatuh tempo yang belum lunas menghasilkan status tunggakan pada laporan dan peringatan bertingkat. Pemutusan sewa hanya oleh pemilik setelah ambang kebijakan yang disepakati; keputusan menjadwalkan akhir, tidak langsung melepas hunian yang masih ditempati. Pelunasan memperbarui tunggakan tanpa membuat sewa baru. | Penting |

### Notifikasi Keberlanjutan (Fitur 5)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-35 | Notifikasi pemesanan | Pemilik menerima notifikasi pemesanan baru, dan Penyewa menerima notifikasi hasil konfirmasi ketersediaan. | Wajib |
| FR-36 | Pengingat jatuh tempo | Sistem mengirim pengingat pembayaran sebelum jatuh tempo (misalnya H-3, H-1, dan hari H) serta pemberitahuan keterlambatan. | Wajib |
| FR-37 | Notifikasi pembayaran | Penyewa dan Pemilik menerima notifikasi ketika pembayaran diterima, gagal, atau menunggu konfirmasi. | Wajib |
| FR-38 | Notifikasi keberlanjutan sewa | Sistem memberi tahu status keberlanjutan sewa, termasuk pengajuan keluar kos dan berakhirnya masa sewa. | Wajib |
| FR-39 | Pusat notifikasi | Pusat notifikasi menampilkan hanya notifikasi penerima sendiri dengan status baca. Event setelah commit menghasilkan notifikasi aplikasi dan pengiriman email/WhatsApp yang dikonfigurasi; kegagalan kanal dicoba ulang tanpa membatalkan transaksi asal atau menghilangkan notifikasi aplikasi. | Wajib |

### Riwayat dan Laporan Penggunaan (Fitur 6)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-40 | Riwayat penyewa | Penyewa dapat melihat riwayat pemesanan, pembayaran, dan masa tinggal di setiap kos. | Wajib |
| FR-41 | Riwayat pemilik | Pemilik dapat melihat riwayat pemesanan, daftar penghuni, dan transaksi untuk setiap kosnya. | Wajib |
| FR-42 | Laporan pemilik | Laporan pemilik mengagregasi pendapatan sewa bersih, komisi, deposit titipan, refund, pencairan, okupansi dan tunggakan secara terpisah berdasarkan ledger dan alokasi. Sewa terjadwal dibedakan dari hunian aktif; deposit bukan pendapatan sewa. | Wajib |
| FR-43 | Ekspor laporan | Laporan dan riwayat dapat diekspor ke format PDF atau Excel. | Tambahan |
| FR-44 | Laporan admin | Admin dapat melihat statistik platform: jumlah pengguna, kos, pemesanan, transaksi, ulasan, dan pengaduan. | Wajib |

### Ulasan dan Reputasi (Fitur 7 ; Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-45 | Pemberian ulasan | Penyewa yang memiliki sewa berstatus selesai dan keluar efektif terkonfirmasi dapat mengirim satu ulasan per sewa dengan rating 1 sampai 5 dan teks. Kepemilikan, eligibility dan duplikasi divalidasi server. | Penting |
| FR-46 | Tampilan rating kos | Rata-rata rating, jumlah dan daftar ulasan hanya menghitung ulasan terlihat. Tanpa ulasan ditampilkan belum ada ulasan; perubahan moderasi memperbarui agregasi agar tidak menghitung ulasan tersembunyi/dihapus. | Penting |
| FR-47 | Moderasi ulasan | Admin menyembunyikan/menghapus logis ulasan melanggar ketentuan dengan alasan dan audit. Versi data diperiksa; agregasi rating diperbarui; jejak moderasi dipertahankan. | Penting |

### Pengaduan dan Resolusi Sengketa (Fitur 8 ; Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-48 | Pengajuan pengaduan | Penyewa/pemilik sebagai pihak dalam pemesanan terkait dapat mengajukan pengaduan berketerangan dan bukti privat. Akses bukti dibatasi; validasi berkas, idempotensi pengajuan dan penanganan unggah gagal wajib diterapkan. | Penting |
| FR-49 | Penanganan pengaduan | Admin meninjau bukti, mencatat klarifikasi kedua pihak, lalu memperbarui diproses/selesai/ditolak dengan hasil/alasan dan tindak lanjut. Bukti belum cukup tetap diproses. Keputusan yang membutuhkan refund membuka kasus keuangan terpisah, bukan langsung menandai transfer berhasil. | Penting |

### Kebutuhan non-fungsional (NFR-01 sampai NFR-29)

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
| NFR-12 | Keamanan | Webhook Midtrans diverifikasi signature, order_id, nominal dan status; event berulang/tidak berurutan tidak menghasilkan efek keuangan ganda. | Signature SHA512; deduplikasi; rekonsiliasi GET Status |
| NFR-13 | Keandalan | Timeout layanan eksternal tidak ditafsirkan sebagai sukses/gagal pasti. Attempt pembayaran berstatus tidak_pasti direkonsiliasi; layanan identitas gagal tidak mengaktifkan akun. | Retry terbatas, backoff dan penanganan hasil ambigu |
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
| NFR-26 | Keamanan | Sistem membatasi percobaan login dan registrasi berulang dari sumber yang sama untuk mencegah serangan brute-force dan bot. | Maks. 5 percobaan gagal lalu penguncian 15 menit; CAPTCHA pada formulir publik |
| NFR-27 | Aksesibilitas | Antarmuka mengikuti pedoman aksesibilitas dasar agar dapat digunakan pengguna dengan keterbatasan tertentu. | Kontras warna memadai, navigasi keyboard, teks alternatif gambar (mengacu WCAG 2.1 level A) |
| NFR-28 | Keandalan | Apabila kerja sama resmi dengan Dukcapil belum tersedia, sistem tetap dapat didemonstrasikan menggunakan data uji tanpa mengganggu alur lain. | Mode data uji dapat diaktifkan/nonaktifkan melalui konfigurasi server |
| NFR-29 | Keuangan | Sewa, komisi, deposit, refund dan pencairan dicatat terpisah; entri koreksi tidak menimpa penerimaan sebelumnya. | Rupiah integer; pembulatan konsisten; ledger seimbang; payout berdasarkan bukti |

