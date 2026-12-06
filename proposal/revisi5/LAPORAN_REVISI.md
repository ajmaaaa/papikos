# PERANCANGAN SISTEM MARKETPLACE KOST TANJUNGPINANG

Revisi 5 · 11 Oktober 2026 · PAPIKOS

Kelompok 6

| Nama | NIM |
|---|---|
| Rauf Hidayat | 2401020057 |
| Muhammad Rahman Afrialdi | 2401020058 |
| Meyky Ajmariadi | 2401020070 |
| Vito Hendriansyah | 2401020084 |
| Adib Farhan Sihombing | 2401020090 |

Identitas di atas mengikuti isi laporan PDF yang tersedia. Nama berkas PDF menyebut Kelompok 2, sedangkan PRD dan dokumen kebutuhan sebelumnya menyebut Kelompok 7. Revisi menyelaraskan metadata kepada isi laporan; fakta konflik sumber dipertahankan dalam audit. Dokumen ini merupakan rancangan target, bukan pernyataan bahwa seluruh integrasi telah diimplementasikan pada prototipe.

## 1. Tujuan, ruang lingkup, dan urutan laporan

PAPIKOS mempertemukan pencari dan pemilik kos di Tanjungpinang. Analisis kebutuhan disajikan lebih dahulu, diikuti aturan bisnis, use case, sequence diagram (SQ; kode berkas SD), activity diagram (AD), dan relasi antar tabel (RAT). Diagram dikelompokkan berdasarkan jenis; sequence dan activity tidak diselang-selingkan.

Registrasi dan login terpisah. Logout dan reset tetap memiliki kondisi sendiri; perubahan profil dan ganti sandi disatukan pada tujuan pengelolaan akun setelah login. Katalog berisi 17 tujuan utama dan dua perilaku pendukung, total 19 use case. Operasi profil/sandi, pemesanan, ulasan dan pengaduan dijelaskan sebagai skenario dalam tujuan yang sama. Verifikasi identitas dan OTP menjadi subperilaku Verifikasi akun. SQ dan AD dibuat per skenario yang memerlukan penjelasan tersendiri; UML tidak mewajibkan satu pasangan diagram untuk setiap oval. Satu UCD lengkap dilengkapi empat tampilan domain dari model yang sama untuk membaca asosiasi lebih mudah; satu RAT lengkap memuat 29 tabel.

Teks laporan, tabel dan judul memakai Times New Roman 12 pt. Teks diagram pada atlas PDF/SVG berukuran 16 px, setara 12 pt pada skala asli. Gambar pada Word merupakan pratinjau yang dapat mengecil; atlas ukuran asli menjadi acuan membaca diagram. Pembesaran tidak mengurangi ketajaman SVG dan PDF vektor.

## 2. Analisis kebutuhan

Kebutuhan fungsional diurutkan FR-01 sampai FR-49; kebutuhan non-fungsional NFR-01 sampai NFR-29. Nomor kebutuhan dipertahankan agar keterlacakan terhadap sumber tetap utuh. Satu FR dapat dipenuhi beberapa use case; profil/ganti sandi berada dalam Kelola profil dan sandi; reset tetap terpisah. Nomor FR tetap sama.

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


## 3. Aktor dan batas sistem

| Aktor | Tanggung jawab |
|---|---|
| Pengunjung | Registrasi, reset sandi, dan pencarian publik. |
| Penyewa | Login dan layanan akun, mencari kos, memesan, membayar, mengajukan keluar, memberi ulasan dan pengaduan. |
| Pemilik Kos | Login dan layanan akun, mengelola kos, menanggapi pesanan, penghuni dan deposit, laporan dan pengaduan. |
| Admin | Login dan layanan akun, mengelola pengguna, verifikasi kos, moderasi, penanganan pengaduan dan laporan. |
| Midtrans | Sistem eksternal yang berinteraksi pada pembayaran. |

Aktor Pengguna Terdaftar dihapus. Hak layanan bersama dinyatakan melalui asosiasi langsung Penyewa, Pemilik Kos dan Admin. Pengunjung adalah peran sebelum autentikasi; Penyewa dan Pemilik Kos adalah peran bisnis, sehingga tidak perlu generalisasi yang hanya menyatakan status login. Admin tidak diregistrasikan lewat formulir publik.

UCD menyajikan sudut pandang layanan bisnis. Layanan identitas, gateway OTP, layanan pesan, peta dan media tampil sebagai partisipan eksternal pada SQ/AD yang relevan. Penjadwal dan worker tetap berada di dalam sistem, bukan aktor manusia. Aktor manusia dibagi di kiri dan kanan batas sistem; Midtrans berada di kanan.

## 4. Audit notasi dan tata letak

| Temuan revisi sebelumnya | Koreksi |
|---|---|
| Registrasi/login/logout/profil digabung dalam Kelola akun | Registrasi dan login tetap terpisah; operasi lain dikelompokkan pada tujuan yang sesuai. |
| Banyak pilihan layanan bercabang lebar | Pilihan eksklusif memakai rangkaian decision dengan guard; tidak memakai fork untuk pilihan. |
| Pengguna Terdaftar membuat hierarki aktor membingungkan | Aktor tersebut dihapus; asosiasi peran langsung. |
| Tidak ada include/extend yang membantu menjelaskan perilaku | Registrasi include Verifikasi akun; Reset sandi extend Login; pengurutan jarak extend pencarian jika dipilih. |
| AD dan SQ disajikan bergantian | Seluruh SQ berada pada bagian 7; seluruh AD pada bagian 8; RAT bagian 9. |
| Font dan ukuran berbeda-beda | Times New Roman 12 pt untuk dokumen dan 16 px untuk diagram ukuran asli. |
| Pertanyaan di diamond terlalu panjang | Diamond diperbesar, teks dibungkus, dan konektor menghindari bentuk/guard. |
| RAT hanya menonjolkan entitas dan sebagian atribut | Skema fisik menampilkan seluruh kolom, tipe, PK/FK, nullability dan pemetaan FK. |

Decision memilih tepat satu cabang yang guard-nya terpenuhi; merge menggabungkan jalur alternatif tanpa menunggu semuanya. Fork memulai jalur paralel, sedangkan join menyinkronkan jalur tersebut. Banyak panah keluar tanpa decision/fork yang sesuai dapat mengubah makna alur. Semua alur pilihan dalam dokumen ini bersifat eksklusif, bukan paralel.

Asosiasi aktor ke use case berupa garis penuh tanpa kepala panah. Include berupa garis putus-putus dengan panah terbuka dari use case dasar ke perilaku wajib yang disertakan. Extend berupa garis putus-putus dari perluasan ke use case dasar, dengan kondisi serta extension point. Login adalah prasyarat layanan terlindungi, bukan include yang harus dieksekusi ulang pada setiap layanan. Tidak semua simbol UML wajib dipakai; generalisasi aktor hanya digunakan bila pewarisan peran benar-benar diperlukan. [OMG UML 2.5.1](https://www.omg.org/spec/UML/2.5.1/PDF), [include IBM](https://www.ibm.com/docs/en/dma?topic=diagrams-include-relationships), [extend IBM](https://www.ibm.com/docs/en/dma?topic=diagrams-extend-relationships).

Fragmen alt boleh bersarang: kondisi bagian dalam hanya dinilai ketika cabang luarnya terpilih. Tidak ada kewajiban membatasi jumlah tingkatnya, tetapi nesting berlebihan dihindari demi keterbacaan. Registrasi kini memakai break untuk penghentian akibat data/identitas tidak sah; keputusan OTP memiliki satu alt. Nesting yang dipertahankan membedakan pilihan operasi, validitas data dan status transaksi yang memang bergantung. [Fragmen bersarang PlantUML](https://plantuml.com/sequence-diagram), [UML OMG](https://www.omg.org/spec/UML/2.5.1/PDF).

SQ menunjukkan urutan waktu dari atas ke bawah, lifeline putus-putus, activation bar, pesan sinkron, balasan putus-putus serta fragmen alt/opt. Aktivasi antarmuka dan layanan mencakup interaksi; aktivasi basis data dan layanan eksternal mencakup tiap permintaan. Activity memakai initial node, final node, aksi bersudut lengkung, swimlane, decision/merge dan guard. Guard Tidak mengakhiri tindakan ketika akses tidak sah.

RAT bukan nama diagram baku UML. Di sini RAT berarti skema relasional fisik: objeknya tabel dan kolom SQL, dengan PK/FK serta kardinalitas. ERD fisik dapat memakai bentuk serupa; kemiripan bentuk tidak otomatis membuat RAT salah. ERD konseptual menekankan entitas dan hubungan bisnis, sedangkan skema ini memetakan kolom FK nyata ke kunci induk. Garis penuh pada RAT berarti pemetaan FK, tanpa makna alur proses atau klaim identifying/non-identifying. [Model data fisik IBM](https://www.ibm.com/docs/en/ida/9.1.1?topic=modeling-physical-data-models).

## 5. Aturan bisnis, status, dan integritas

### Aturan bisnis yang menjadi acuan seluruh model

| Aturan | Ketentuan |
|---|---|
| BR-01 | Akun publik hanya Penyewa/Pemilik; email, HP dan identitas unik. Identitas dan OTP valid sebelum aktif. Status identitas uji tidak diklaim validasi produksi. |
| BR-02 | Akses berdasarkan peran, pemilik objek dan status aktif. Admin terakhir terlindungi. Akun nonaktif tidak menghapus kewajiban; admin menangani kasus berjalan. |
| BR-03 | Kos publik harus terverifikasi, terlihat dan tidak diarsipkan. Perubahan material membutuhkan peninjauan ulang; nonaktif tidak memutus layanan penghuni. |
| BR-04 | Koordinat valid wajib dikonfirmasi; peta dan geocoding boleh gagal. Jarak baseline adalah garis lurus, bukan estimasi perjalanan. |
| BR-05 | Kapasitas tersedia = total − sewa terjadwal/aktif − hold ditahan/direkonsiliasi. Angka tidak boleh negatif; kapasitas baru tidak boleh di bawah alokasi + hold. |
| BR-06 | Pengajuan belum menahan kapasitas; ketersediaan saat itu bukan jaminan penerimaan. Snapshot harga/deposit/kebijakan disimpan. |
| BR-07 | Penerimaan lock kapasitas dan membuat hold, tagihan awal, status serta outbox dalam satu commit. Maksimum satu konfirmasi untuk kapasitas terakhir. |
| BR-08 | Tenggat konfirmasi dan pembayaran berupa parameter kebijakan, disimpan pada objek. Tidak menyatakan 24 jam sebagai ketetapan final. |
| BR-09 | Tagihan berbeda dari attempt gateway. Satu attempt berjalan per tagihan; order_id dan request key unik. Timeout tidak boleh menciptakan retry pembayaran ambigu. |
| BR-10 | Nominal checkout berasal dari server. Awal = sewa pertama + deposit; bulanan = sewa periode tersebut. Bunga/denda/prorata tidak ditambahkan tanpa kebijakan eksplisit. |
| BR-11 | Status server menentukan pelunasan. Validasi signature, order_id dan nominal; lock tagihan; kuitansi dan ledger tidak diterbitkan dua kali. Dana pembayaran ekstra dicatat dan ditangani sebagai refund. |
| BR-12 | Pending, penutupan popup, callback tampilan dan timeout bukan bukti tagihan lunas/batal. Rekonsiliasi memperlakukan status ambigu sebagai perlu pemeriksaan. |
| BR-13 | Pembatalan/kedaluwarsa dengan attempt aktif melewati proses blok checkout dan penutupan gateway. Hold tetap sampai status dipastikan. GET Status 404 setelah token dibuat belum selalu berarti gateway aman dilepas. |
| BR-14 | Pembayaran awal sukses mengubah hold menjadi alokasi; sewa terjadwal sampai tanggal mulai. Pembayaran bulanan melunasi invoice tanpa membuat hunian baru. |
| BR-15 | Baseline kapasitas konservatif: reservasi/alokasi langsung memakan kapasitas hingga akhir. Pemesanan interval masa depan yang saling bergantian belum dijanjikan; pengembangan itu membutuhkan kalender kapasitas dan aturan overlap. |
| BR-16 | Scheduler idempoten membuat tagihan unik per periode. Tanggal siklus yang melampaui akhir bulan memakai hari terakhir bulan tersebut. Zona tampilan Asia/Jakarta; waktu kejadian tersimpan UTC. Tidak ada auto-debit. |
| BR-17 | Pengajuan keluar minimal H-30 kalender atau pengecualian pemilik tertulis. Persetujuan hanya menjadwalkan akhir; penolakan mempertahankan sewa. |
| BR-18 | Sewa selesai dan kapasitas dilepas setelah tanggal efektif serta keluar fisik. Tagihan periode sesudah akhir tidak dibuat; tunggakan dan tagihan sebelumnya tidak hilang. Baseline tanpa prorata; kebijakan baru memerlukan revisi yang disetujui. |
| BR-19 | Tunggakan diturunkan dari due_at dan belum_lunas, bukan status sewa tunggal. Pemutusan memenuhi ambang kebijakan, alasan dan jadwal; tidak menganggap penghuni langsung pergi. |
| BR-20 | Deposit kembali + potongan = deposit diterima; semua nominal nonnegatif. Potongan wajib alasan. Keputusan dan transfer dibedakan; gagal transfer tetap kewajiban. Tanpa deposit, proses dilewati; pengembalian nol setelah potongan sah dicatat selesai_tanpa_transfer. |
| BR-21 | Komisi = pembulatan half-up rupiah dari sewa × basis poin / 10000; deposit tidak dikenai komisi. Snapshot persentase menjaga transaksi lama tetap konsisten. Buku besar penerimaan seimbang, koreksi memakai entri baru. |
| BR-22 | Payout pemilik bukan otomatis konsekuensi settlement. Operator mencatat proses dan bukti pencairan; belum ada klaim integrasi disbursement. Dana deposit dicatat sebagai titipan, bukan pendapatan sewa. |
| BR-23 | Satu ulasan per sewa selesai. Rating 1 sampai 5; jumlah dan rerata hanya ulasan terlihat. Moderasi menyimpan alasan dan tidak menghilangkan audit. |
| BR-24 | Pengaduan hanya pihak transaksi; bukti privat; keputusan beralasan dan versi diperiksa. Refund gateway, pengembalian deposit dan penyelesaian pengaduan merupakan proses berbeda. |
| BR-25 | Event bisnis dan outbox disimpan satu transaksi; notifikasi setelah commit. Unique penerima/event mencegah ganda di aplikasi. Pengiriman kanal dapat minimal sekali; tepat sekali di provider tidak dijanjikan tanpa dukungan provider. |

Parameter final yang belum diberikan;tarif komisi, jumlah deposit, batas konfirmasi, batas bayar, ambang tunggakan, batas retry dan kebijakan potongan;dibuat dapat dikonfigurasi. Angka 5% dan 24 jam pada prototipe adalah contoh, bukan keputusan baru. Semua perubahan parameter memiliki versi dan berlaku terhadap snapshot baru. Usulan teknis hari terakhir bulan dan pembulatan half-up dicatat agar pengujian dapat deterministik.

### Model status dan transisi

| Objek | Status | Transisi penting / kondisi |
|---|---|---|
| Akun | tertunda, aktif, nonaktif | Tertunda  ke  aktif setelah identitas+OTP; admin aktif  dua arah  nonaktif; nonaktif mencabut sesi. |
| Verifikasi kos | draft, menunggu, terverifikasi, ditolak | Draft/revisi  ke  menunggu  ke  terverifikasi/ditolak; visibilitas dan arsip terpisah. |
| Pemesanan | menunggu_konfirmasi, dikonfirmasi, pembatalan_diproses, ditolak, dibatalkan, kedaluwarsa, terbayar | Menunggu  ke  dikonfirmasi dengan hold+tagihan; dikonfirmasi  ke  terbayar setelah pelunasan awal; batal hanya sebelum sukses. |
| Hold | ditahan, direkonsiliasi, dikonversi, dilepas | Ditahan/direkonsiliasi memakan kapasitas; dikonversi membentuk satu alokasi; dilepas setelah kepastian unpaid. |
| Sewa | terjadwal, aktif, selesai | Terjadwal  ke  aktif pada tanggal mulai; aktif  ke  selesai setelah akhir efektif+keluar fisik. Tunggakan dan pengajuan keluar terpisah. |
| Tagihan | belum_lunas, lunas, ditutup, dipersengketakan | Attempt gagal tidak otomatis menutup tagihan bulanan. Refund/reversal memberi status sengketa/koreksi sesuai jenis kasus dan utang baru yang benar. |
| Attempt | dibuat, tidak_pasti, pending, settlement, capture, deny, cancel, expire, failure, refund, partial_refund, chargeback, partial_chargeback | Dibuat mendahului gateway; tidak_pasti memerlukan rekonsiliasi; hanya sukses sah melunasi; koreksi tidak menghapus penerimaan sebelumnya. |
| Pengajuan keluar | menunggu, disetujui, ditolak, ditarik | Disetujui menyimpan tanggal efektif; kamar belum dilepas. |
| Deposit kembali | menunggu_transfer, diproses, berhasil, gagal, selesai_tanpa_transfer | Nominal positif: keputusan  ke  menunggu_transfer; bukti transfer  ke  berhasil. Nominal kembali nol: selesai_tanpa_transfer dengan alasan faktual. |
| Pencairan | menunggu, diproses, berhasil, gagal | Memerlukan operator/provider serta bukti aktual, terpisah dari payment gateway. |
| Pengaduan | diproses, selesai, ditolak | Klarifikasi belum cukup tetap diproses; hasil/penolakan beralasan. |

Pembayaran yang sudah sukses tidak boleh turun ke pending hanya karena event terlambat. Koreksi yang benar-benar terkonfirmasi, seperti refund/reversal, tetap boleh terjadi dan dicatat. Payment after release, dana ganda dan reversal membuka kasus keuangan. Sewa yang sudah dihuni tidak dibebaskan otomatis akibat koreksi pembayaran; penanganan tunggakan/keluar memakai prosedur tersendiri.

### Kontrak pemesanan dan pembayaran

#### Pengajuan dan konfirmasi

Penyewa membuka detail yang masih tersedia lalu mengirim tipe kamar dan tanggal. Server memeriksa akun, listing, tanggal dan kapasitas. Pemesanan menunggu tidak merupakan hold. Pemilik membaca pengajuan, lalu penerimaan mengunci tipe kamar dan menghitung ulang kapasitas. Jika kapasitas tidak ada, konfirmasi ditolak. Jika ada, satu transaksi menyimpan hold, tagihan pertama dengan rincian sewa/deposit, tenggat bayar, status dikonfirmasi dan event notifikasi. Harga atau kapasitas dari browser tidak digunakan sebagai kebenaran server.

#### Checkout dan konfirmasi gateway

Checkout dimulai dari invoice_id. Server memeriksa kepemilikan, nominal dan status, menggunakan attempt berjalan bila ada, atau menyimpan order_id baru sebelum meminta token. Snap ditampilkan kepada penyewa untuk memilih metode. Callback frontend hanya memperbarui tampilan sementara; UI membaca hasil server. ServerKey berada di backend. Alur ini mengikuti [panduan Snap](https://docs.midtrans.com/docs/snap-snap-integration-guide).

Webhook diperiksa sebelum menulis efek bisnis: signature SHA512(order_id + status_code + gross_amount + ServerKey), pasangan order/attempt, serta nominal tagihan. Deduplikasi, lock dan penyimpanan event menghindari efek berulang; event yang meragukan/tidak berurutan direkonsiliasi. Respons berhasil dikirim setelah penerimaan persisten; pekerjaan pesan berjalan kemudian. [Panduan webhook Midtrans](https://docs.midtrans.com/docs/https-notification-webhooks).

VA/QRIS/e-wallet menjadi metode baseline. Settlement berarti sukses; capture hanya relevan jika kartu diaktifkan dan kondisi fraud menerima. Pending belum lunas. Deny, failure, expire dan cancel menjadi hasil terminal attempt. Refund/chargeback dan reversal memerlukan koreksi. Snap yang belum dipilih metodenya dapat belum ditemukan oleh GET Status; 404 tidak boleh disamakan dengan gagal pasti. [Siklus status Midtrans](https://docs.midtrans.com/docs/transaction-status-cycle).

#### Pelunasan dan efek bisnis

Satu commit pelunasan menghasilkan ledger, kuitansi dan outbox. Tagihan awal mengonversi hold menjadi alokasi serta membentuk sewa terjadwal/aktif sesuai tanggal; invoice bulanan hanya melunasi periode. Dua event sukses untuk tagihan yang sama tidak menghasilkan dua kuitansi atau hunian. Bila dana ekstra benar-benar masuk, penerimaan ekstra dicatat dalam kasus refund. Keberhasilan setelah hold dilepas tidak mengambil kamar yang kini sudah dialokasikan untuk pihak lain.

#### Pembatalan, kedaluwarsa dan kondisi tidak pasti

Pembatalan terlebih dahulu mengunci objek, memblokir checkout baru dan masuk pembatalan_diproses. Jika gateway attempt ada, server memeriksa/menutup sesuai status. Tidak ada transaksi database yang dibiarkan terbuka sepanjang panggilan jaringan: perubahan sementara dipersistenkan, hasil jaringan kemudian diaplikasikan pada transaksi baru dengan pemeriksaan versi. Gateway sukses bersamaan menang atas pembatalan. Timeout/hasil ambigu tetap mempertahankan kapasitas dalam direkonsiliasi dan mengantre pemeriksaan. Hanya kepastian tidak dibayar memungkinkan penutupan tagihan dan pelepasan hold. [Cancel](https://docs.midtrans.com/reference/cancel-transaction) dan [Expire](https://docs.midtrans.com/reference/expire-transaction) digunakan sesuai status dan dukungan metode.

Pembayaran terlambat tidak diselesaikan dengan mengubah data menjadi seolah-olah tidak ada dana. Kasus mencatat nominal, attempt, alasan, keputusan, reference, hasil dan audit. Refund ditinjau oleh operator/admin yang berwenang; kemampuan refund bergantung metode dan fasilitas akun merchant. Keputusan belum sama dengan berhasil transfer.

#### Contoh rekonsiliasi keuangan

Contoh rancangan menggunakan sewa Rp1.000.000, deposit Rp500.000 dan komisi ilustratif 5%. Tagihan awal Rp1.500.000, komisi sewa Rp50.000, hak sewa pemilik Rp950.000 dan titipan deposit Rp500.000. Ledger mencatat debit kas gateway Rp1.500.000 dan kredit tiga akun tersebut yang jumlahnya sama. Pembayaran bulan berikutnya Rp1.000.000 tanpa deposit baru. Pencairan Rp950.000 baru berstatus berhasil setelah bukti faktual. Besaran 5% hanya ilustrasi hitung; konfigurasi final mengikuti keputusan proyek.


## 6. Use case diagram dan spesifikasi

UCD memakai maksimal dua oval per baris. Asosiasi aktor berupa satu segmen langsung ke oval; tidak memakai jalur siku atau bus bersama. Jumlah use case dikurangi dari 25 menjadi 19; jumlah ini mengikuti tujuan bisnis, bukan batas jumlah menurut UML. Empat tampilan domain menggunakan UC yang sama dengan diagram lengkap, bukan katalog terpisah.

![UCD-PAPIKOS: Use Case Diagram](uml/UCD-PAPIKOS.svg)

![UCD-01-AKUN: Use Case Diagram](uml/UCD-01-AKUN.svg)

![UCD-02-KOS: Use Case Diagram](uml/UCD-02-KOS.svg)

![UCD-03-TRANSAKSI: Use Case Diagram](uml/UCD-03-TRANSAKSI.svg)

![UCD-04-LAYANAN: Use Case Diagram](uml/UCD-04-LAYANAN.svg)

| ID | Tujuan | Aktor utama | Kebutuhan | SQ | AD |
|---|---|---|---|---|---|
| UC-01 | Registrasi akun | Pengunjung | FR-01, FR-02, FR-03 | SD-UC-01 | AD-UC-01 |
| UC-02 | Login | Penyewa, Pemilik Kos, Admin | FR-04 | SD-UC-02 | AD-UC-02 |
| UC-03 | Logout | Penyewa, Pemilik Kos, Admin | FR-05 | SD-UC-03 | AD-UC-03 |
| UC-04 | Kelola profil dan sandi | Penyewa, Pemilik Kos, Admin | FR-06 | SD-UC-04-01, SD-UC-04-02 | AD-UC-04-01, AD-UC-04-02 |
| UC-05 | Reset kata sandi | Pengunjung | FR-06 | SD-UC-05 | AD-UC-05 |
| UC-06 | Kelola pengguna | Admin | FR-07 | SD-UC-06 | AD-UC-06 |
| UC-07 | Kelola kos | Pemilik Kos | FR-08, FR-09, FR-10, FR-11, FR-12, FR-13 | SD-UC-07 | AD-UC-07 |
| UC-08 | Verifikasi kos | Admin | FR-14 | SD-UC-08 | AD-UC-08 |
| UC-09 | Cari dan lihat kos | Pengunjung, Penyewa | FR-15, FR-16, FR-17, FR-18, FR-19, FR-46 | SD-UC-09 | AD-UC-09 |
| UC-10 | Kelola pemesanan | Penyewa, Pemilik Kos | FR-20, FR-21, FR-22, FR-23, FR-24, FR-25, FR-35 | SD-UC-10-01, SD-UC-10-02, SD-UC-10-03 | AD-UC-10-01, AD-UC-10-02, AD-UC-10-03 |
| UC-11 | Bayar tagihan | Penyewa | FR-26, FR-27, FR-28, FR-29, FR-30, FR-31, FR-37 | SD-UC-11 | AD-UC-11 |
| UC-12 | Ajukan keluar kos | Penyewa | FR-32, FR-38 | SD-UC-12 | AD-UC-12 |
| UC-13 | Kelola penghuni dan deposit | Pemilik Kos | FR-13, FR-32, FR-33, FR-34, FR-38 | SD-UC-13 | AD-UC-13 |
| UC-14 | Lihat notifikasi | Penyewa, Pemilik Kos, Admin | FR-35, FR-36, FR-37, FR-38, FR-39 | SD-UC-14 | AD-UC-14 |
| UC-15 | Lihat riwayat dan laporan | Penyewa, Pemilik Kos, Admin | FR-31, FR-40, FR-41, FR-42, FR-43, FR-44 | SD-UC-15 | AD-UC-15 |
| UC-16 | Kelola ulasan | Penyewa, Admin | FR-45, FR-46, FR-47 | SD-UC-16-01, SD-UC-16-02 | AD-UC-16-01, AD-UC-16-02 |
| UC-17 | Kelola pengaduan | Penyewa, Pemilik Kos, Admin | FR-48, FR-49 | SD-UC-17-01, SD-UC-17-02 | AD-UC-17-01, AD-UC-17-02 |
| UC-18 | Verifikasi akun | Pengunjung | FR-02, FR-03 | SD-UC-18-01, SD-UC-18-02 | AD-UC-18-01, AD-UC-18-02 |
| UC-19 | Urutkan berdasarkan jarak | Pengunjung, Penyewa | FR-18 | SD-UC-19 | AD-UC-19 |

| Relasi | Arah | Makna |
|---|---|---|
| include | UC-01 ke UC-18 | Registrasi memanggil verifikasi identitas dan OTP; kegagalan tidak mengaktifkan akun. |
| extend | UC-05 ke UC-02 | Reset disisipkan pada extension point pemulihan akses ketika pengguna memilih Lupa sandi. |
| extend | UC-19 ke UC-09 | Urutkan berdasarkan jarak disisipkan pada extension point pengurutan hasil jika opsi jarak dipilih. |

### UC-01. Registrasi akun

#### SK-UC-01. Daftar akun

Aktor: Pengunjung.

Prasyarat: Belum memiliki akun; peran yang dipilih hanya Penyewa atau Pemilik Kos.

Hasil: Akun aktif setelah identitas dan OTP valid; akun tertunda tidak dapat bertransaksi.

- Format salah atau email/HP/NIK duplikat: perbaiki data.
- Dukcapil tidak sesuai: perbaiki identitas; timeout: tetap tertunda, dapat dicoba ulang.
- OTP salah/kedaluwarsa: input ulang atau kirim ulang dengan batas percobaan; tidak mengaktifkan akun.

### UC-02. Login

#### SK-UC-02. Masuk akun

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Memiliki akun terdaftar.

Hasil: Sesi baru dibuat hanya untuk akun aktif dengan kredensial valid.

- Kredensial salah, akun nonaktif/tertunda, atau percobaan terkunci: tidak ada sesi baru.

### UC-03. Logout

#### SK-UC-03. Keluar akun

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Ada sesi atau cookie sebelumnya.

Hasil: Sesi dicabut; cookie dihapus; permintaan terlindungi berikutnya ditolak.

- Sesi sudah habis: operasi tetap aman dan hasilnya tetap keluar.

### UC-04. Kelola profil dan sandi

#### SK-UC-04-01. Ubah profil

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Sesi aktif; identitas dan peran tidak dapat diubah sendiri.

Hasil: Simpan field yang diizinkan

- Data atau bukti tidak sah: tampilkan penolakan; tidak mengubah akun.

#### SK-UC-04-02. Ganti kata sandi

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Sesi aktif; sandi lama benar.

Hasil: Hash sandi baru; cabut sesi lama

- Data atau bukti tidak sah: tampilkan penolakan; tidak mengubah akun.

### UC-05. Reset kata sandi

#### SK-UC-05. Reset kata sandi

Aktor: Pengunjung.

Prasyarat: Dapat dimulai tanpa login; token valid diperlukan untuk mengganti sandi.

Hasil: Hash sandi; konsumsi token
cabut sesi lama

- Data atau bukti tidak sah: tampilkan penolakan; tidak mengubah akun.

### UC-06. Kelola pengguna

#### SK-UC-06. Kelola pengguna

Aktor: Admin.

Prasyarat: Admin aktif dan memiliki kewenangan pengelolaan pengguna.

Hasil: Status akun diperbarui dan diaudit; transaksi/hunian tidak dihapus.

- Admin tidak boleh menonaktifkan admin terakhir; kewajiban transaksi akun nonaktif tetap dapat ditangani lewat admin.

### UC-07. Kelola kos

#### SK-UC-07. Kelola kos

Aktor: Pemilik Kos.

Prasyarat: Pemilik aktif; setiap mutasi memerlukan kepemilikan objek.

Hasil: Kos lengkap diajukan untuk verifikasi; stok dihitung dari kapasitas, alokasi, dan hold; penghapusan berupa arsip.

- Formulir/foto/koordinat tidak sah: perbaiki tanpa menerbitkan kos.
- Kos ditolak dapat direvisi dan diajukan ulang.
- Perubahan material perlu verifikasi ulang; nonaktif tidak mengakhiri hunian.
- Tidak boleh mengurangi kapasitas di bawah alokasi/hold atau menghapus kos dengan transaksi/hunian berjalan.

### UC-08. Verifikasi kos

#### SK-UC-08. Verifikasi kos

Aktor: Admin.

Prasyarat: Ada kos dengan status menunggu verifikasi.

Hasil: Disetujui menjadi terverifikasi; ditolak tetap tidak tayang dan menyimpan alasan.

- Penolakan wajib beralasan; keputusan berulang atau versi data telah berubah tidak menimpa keputusan terbaru.

### UC-09. Cari dan lihat kos

#### SK-UC-09. Cari dan lihat kos

Aktor: Pengunjung, Penyewa.

Prasyarat: Akses publik; geolokasi hanya dengan izin.

Hasil: Daftar/detail hanya untuk kos terverifikasi, terlihat dan tidak diarsipkan; jarak garis lurus diberi label.

- Hasil kosong: ubah kriteria.
- Geolokasi ditolak: titik acuan; peta gagal: alamat/koordinat tetap tersedia.
- Listing tidak lagi tayang: hentikan pemesanan; rating tanpa ulasan ditampilkan belum ada ulasan.

### UC-10. Kelola pemesanan

#### SK-UC-10-01. Ajukan pemesanan

Aktor: Penyewa.

Prasyarat: Penyewa aktif; kos publik; tanggal tidak di masa lalu; kapasitas saat ini ada.

Hasil: Pemesanan menunggu konfirmasi dengan tenggat pemilik; belum menahan kamar dan belum membuat tagihan.

- Kapasitas habis atau listing berubah: tolak.
- Kirim ulang request dengan idempotency key yang sama menghasilkan pemesanan yang sama.

#### SK-UC-10-02. Tanggapi pemesanan

Aktor: Pemilik Kos.

Prasyarat: Pemesanan milik kos pemilik; masih menunggu dan belum lewat tenggat.

Hasil: Penerimaan menahan satu kapasitas dan membuat tagihan awal dalam transaksi yang sama; penolakan menyimpan alasan.

- Persetujuan bersamaan kamar terakhir: hanya satu commit berhasil.
- Tenggat lewat: kedaluwarsa; kapasitas hilang: tawarkan penolakan/tipe lain tanpa konfirmasi palsu.

#### SK-UC-10-03. Batalkan pemesanan

Aktor: Penyewa.

Prasyarat: Pemesanan milik penyewa belum dibayar; status menunggu/dikonfirmasi.

Hasil: Dibatalkan setelah dipastikan tidak sukses di gateway; hold dilepas dan tagihan ditutup.

- Pembayaran sukses bersamaan: pembatalan ditolak.
- Gateway tidak pasti: pembatalan_diproses; hold tetap; jangan menampilkan batal sukses.

### UC-11. Bayar tagihan

#### SK-UC-11. Bayar tagihan

Aktor: Penyewa.

Prasyarat: Tagihan milik penyewa belum lunas; tagihan awal memerlukan hold sah; tagihan bulanan memerlukan sewa berjalan.

Hasil: Sukses diverifikasi server melunasi satu tagihan; kuitansi sekali; tagihan awal membuat sewa terjadwal, hunian aktif pada tanggal mulai.

- Pending/ditutup pengguna: belum lunas, bisa lanjut token yang sama.
- Timeout buat token: rekonsiliasi order_id sebelum membuat attempt baru.
- Deny/failure/expire/cancel: attempt terminal; retry bila tagihan dan hold masih berlaku.
- Webhook palsu/duplikat/terlambat/tidak berurutan: validasi, deduplikasi dan rekonsiliasi.
- Sukses setelah hold dilepas: catat pembayaran dan kasus refund, jangan membuat alokasi ganda.

### UC-12. Ajukan keluar kos

#### SK-UC-12. Ajukan keluar kos

Aktor: Penyewa.

Prasyarat: Sewa aktif; pengguna adalah penghuni terkait.

Hasil: Pengajuan keluar tersimpan; hunian, alokasi kamar, dan tagihan berjalan tetap ada sampai keluar efektif.

- Pemberitahuan kurang 30 hari: minta persetujuan pengecualian pemilik; tanpa persetujuan tidak efektif.
- Pengajuan aktif duplikat ditolak/reuse; penolakan pemilik tidak mengakhiri sewa.

### UC-13. Kelola penghuni dan deposit

#### SK-UC-13. Kelola penghuni dan deposit

Aktor: Pemilik Kos.

Prasyarat: Pemilik mengelola sewa kosnya sendiri; keputusan keluar/tunggakan memiliki alasan dan bukti.

Hasil: Keputusan keluar menjadwalkan akhir; keluar fisik efektif menyelesaikan sewa; keputusan deposit dan transfer dicatat terpisah. Tidak ada deposit tidak memerlukan refund; nominal kembali nol dicatat selesai_tanpa_transfer.

- Ditolak: sewa tetap berjalan.
- Tunggakan hanya dapat diputus sesuai ambang kebijakan; tidak langsung membebaskan kamar.
- Refund deposit tidak boleh melebihi deposit; potongan wajib beralasan; keputusan belum berarti transfer berhasil.
- Deposit tidak ada: lewati pengembalian. Nominal kembali nol karena seluruh deposit dipotong secara sah: selesai_tanpa_transfer, bukan transfer uang yang dibuat-buat.

### UC-14. Lihat notifikasi

#### SK-UC-14. Lihat notifikasi

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Pengguna memiliki sesi aktif; hanya notifikasi penerima sendiri.

Hasil: Daftar notifikasi ditampilkan; penandaan baca tidak mengubah transaksi asal.

- Daftar kosong; ID notifikasi orang lain ditolak; email gagal tetap menyisakan notifikasi dalam aplikasi.

### UC-15. Lihat riwayat dan laporan

#### SK-UC-15. Lihat riwayat dan laporan

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Sesi aktif; lingkup data mengikuti peran dan kepemilikan.

Hasil: Riwayat/laporan benar menurut transaksi dan ledger; ekspor dengan filter dan lingkup yang sama.

- Tidak ada data: keadaan kosong.
- Ekspor data orang lain ditolak; belum dicairkan tidak ditulis sudah diterima pemilik.
- Pendapatan, deposit titipan, refund, tunggakan dan okupansi dibedakan.

### UC-16. Kelola ulasan

#### SK-UC-16-01. Beri ulasan

Aktor: Penyewa.

Prasyarat: Sewa milik penyewa benar-benar selesai; satu ulasan per sewa.

Hasil: Ulasan rating 1 sampai 5 tersimpan; rata-rata menghitung hanya ulasan terlihat.

- Sewa belum selesai, rating salah, atau ulasan duplikat: ditolak; tidak memengaruhi rating.

#### SK-UC-16-02. Moderasi ulasan

Aktor: Admin.

Prasyarat: Admin aktif; ulasan dilaporkan/ditandai melanggar ketentuan.

Hasil: Ulasan disembunyikan/dihapus logis dengan alasan; agregasi rating mengecualikannya.

- Tanpa alasan atau versi stale: ditolak; riwayat audit tetap tersimpan.

### UC-17. Kelola pengaduan

#### SK-UC-17-01. Ajukan pengaduan

Aktor: Penyewa, Pemilik Kos.

Prasyarat: Pengaju merupakan pihak dalam pemesanan/transaksi terkait.

Hasil: Pengaduan diproses tersimpan dengan bukti privat; penerimaan bukan keputusan refund.

- Bukan pihak transaksi atau bukti tidak sah: ditolak.
- Unggah gagal: pengajuan belum lengkap; bersihkan berkas yatim; akses bukti privat.

#### SK-UC-17-02. Tangani pengaduan

Aktor: Admin.

Prasyarat: Admin aktif; pengaduan diproses tersedia; akses bukti diaudit.

Hasil: Status diproses/selesai/ditolak sesuai hasil; klarifikasi, alasan dan tindak lanjut tersimpan.

- Bukti belum cukup: tetap diproses, minta klarifikasi.
- Ditolak wajib alasan; selesai wajib hasil; perubahan keuangan memerlukan prosedur refund terpisah.

### UC-18. Verifikasi akun

#### SK-UC-18-01. Verifikasi identitas

Aktor: Pengunjung.

Prasyarat: Dipanggil oleh use case dasar pada kondisi yang dinyatakan.

Hasil: Hasil dikembalikan ke use case dasar.

- Hasil tidak sah atau layanan gagal: kembalikan kegagalan tanpa efek sukses.

#### SK-UC-18-02. Verifikasi OTP

Aktor: Pengunjung.

Prasyarat: Dipanggil oleh use case dasar pada kondisi yang dinyatakan.

Hasil: Hasil dikembalikan ke use case dasar.

- Hasil tidak sah atau layanan gagal: kembalikan kegagalan tanpa efek sukses.

### UC-19. Urutkan berdasarkan jarak

#### SK-UC-19. Urutkan berdasarkan jarak

Aktor: Pengunjung, Penyewa.

Prasyarat: Dipanggil oleh use case dasar pada kondisi yang dinyatakan.

Hasil: Hasil dikembalikan ke use case dasar.

- Hasil tidak sah atau layanan gagal: kembalikan kegagalan tanpa efek sukses.


## 7. Sequence diagram (SQ)

Diagram dikelompokkan menurut UC induk; akhiran 01/02/03 membedakan skenario dalam use case yang sama. Judul ditempatkan pada halaman yang sama dengan gambar.

### SD-UC-01. Daftar akun

![SD-UC-01: Daftar akun](uml/SD-UC-01.svg)

### SD-UC-02. Masuk akun

![SD-UC-02: Masuk akun](uml/SD-UC-02.svg)

### SD-UC-03. Keluar akun

![SD-UC-03: Keluar akun](uml/SD-UC-03.svg)

### SD-UC-04-01. Ubah profil

![SD-UC-04-01: Ubah profil](uml/SD-UC-04-01.svg)

### SD-UC-04-02. Ganti kata sandi

![SD-UC-04-02: Ganti kata sandi](uml/SD-UC-04-02.svg)

### SD-UC-05. Reset kata sandi

![SD-UC-05: Reset kata sandi](uml/SD-UC-05.svg)

### SD-UC-06. Kelola pengguna

![SD-UC-06: Kelola pengguna](uml/SD-UC-06.svg)

### SD-UC-07. Kelola kos

![SD-UC-07: Kelola kos](uml/SD-UC-07.svg)

### SD-UC-08. Verifikasi kos

![SD-UC-08: Verifikasi kos](uml/SD-UC-08.svg)

### SD-UC-09. Cari dan lihat kos

![SD-UC-09: Cari dan lihat kos](uml/SD-UC-09.svg)

### SD-UC-10-01. Ajukan pemesanan

![SD-UC-10-01: Ajukan pemesanan](uml/SD-UC-10-01.svg)

### SD-UC-10-02. Tanggapi pemesanan

![SD-UC-10-02: Tanggapi pemesanan](uml/SD-UC-10-02.svg)

### SD-UC-10-03. Batalkan pemesanan

![SD-UC-10-03: Batalkan pemesanan](uml/SD-UC-10-03.svg)

### SD-UC-11. Bayar tagihan

![SD-UC-11: Bayar tagihan](uml/SD-UC-11.svg)

### SD-UC-12. Ajukan keluar kos

![SD-UC-12: Ajukan keluar kos](uml/SD-UC-12.svg)

### SD-UC-13. Kelola penghuni dan deposit

![SD-UC-13: Kelola penghuni dan deposit](uml/SD-UC-13.svg)

### SD-UC-14. Lihat notifikasi

![SD-UC-14: Lihat notifikasi](uml/SD-UC-14.svg)

### SD-UC-15. Lihat riwayat dan laporan

![SD-UC-15: Lihat riwayat dan laporan](uml/SD-UC-15.svg)

### SD-UC-16-01. Beri ulasan

![SD-UC-16-01: Beri ulasan](uml/SD-UC-16-01.svg)

### SD-UC-16-02. Moderasi ulasan

![SD-UC-16-02: Moderasi ulasan](uml/SD-UC-16-02.svg)

### SD-UC-17-01. Ajukan pengaduan

![SD-UC-17-01: Ajukan pengaduan](uml/SD-UC-17-01.svg)

### SD-UC-17-02. Tangani pengaduan

![SD-UC-17-02: Tangani pengaduan](uml/SD-UC-17-02.svg)

### SD-UC-18-01. Verifikasi identitas

![SD-UC-18-01: Verifikasi identitas](uml/SD-UC-18-01.svg)

### SD-UC-18-02. Verifikasi OTP

![SD-UC-18-02: Verifikasi OTP](uml/SD-UC-18-02.svg)

### SD-UC-19. Urutkan berdasarkan jarak

![SD-UC-19: Urutkan berdasarkan jarak](uml/SD-UC-19.svg)

## 8. Activity diagram (AD)

Diagram dikelompokkan menurut UC induk; akhiran 01/02/03 membedakan skenario dalam use case yang sama. Judul ditempatkan pada halaman yang sama dengan gambar.

### AD-UC-01. Daftar akun

![AD-UC-01: Daftar akun](uml/AD-UC-01.svg)

### AD-UC-02. Masuk akun

![AD-UC-02: Masuk akun](uml/AD-UC-02.svg)

### AD-UC-03. Keluar akun

![AD-UC-03: Keluar akun](uml/AD-UC-03.svg)

### AD-UC-04-01. Ubah profil

![AD-UC-04-01: Ubah profil](uml/AD-UC-04-01.svg)

### AD-UC-04-02. Ganti kata sandi

![AD-UC-04-02: Ganti kata sandi](uml/AD-UC-04-02.svg)

### AD-UC-05. Reset kata sandi

![AD-UC-05: Reset kata sandi](uml/AD-UC-05.svg)

### AD-UC-06. Kelola pengguna

![AD-UC-06: Kelola pengguna](uml/AD-UC-06.svg)

### AD-UC-07. Kelola kos

![AD-UC-07: Kelola kos](uml/AD-UC-07.svg)

### AD-UC-08. Verifikasi kos

![AD-UC-08: Verifikasi kos](uml/AD-UC-08.svg)

### AD-UC-09. Cari dan lihat kos

![AD-UC-09: Cari dan lihat kos](uml/AD-UC-09.svg)

### AD-UC-10-01. Ajukan pemesanan

![AD-UC-10-01: Ajukan pemesanan](uml/AD-UC-10-01.svg)

### AD-UC-10-02. Tanggapi pemesanan

![AD-UC-10-02: Tanggapi pemesanan](uml/AD-UC-10-02.svg)

### AD-UC-10-03. Batalkan pemesanan

![AD-UC-10-03: Batalkan pemesanan](uml/AD-UC-10-03.svg)

### AD-UC-11. Bayar tagihan

![AD-UC-11: Bayar tagihan](uml/AD-UC-11.svg)

### AD-UC-12. Ajukan keluar kos

![AD-UC-12: Ajukan keluar kos](uml/AD-UC-12.svg)

### AD-UC-13. Kelola penghuni dan deposit

![AD-UC-13: Kelola penghuni dan deposit](uml/AD-UC-13.svg)

### AD-UC-14. Lihat notifikasi

![AD-UC-14: Lihat notifikasi](uml/AD-UC-14.svg)

### AD-UC-15. Lihat riwayat dan laporan

![AD-UC-15: Lihat riwayat dan laporan](uml/AD-UC-15.svg)

### AD-UC-16-01. Beri ulasan

![AD-UC-16-01: Beri ulasan](uml/AD-UC-16-01.svg)

### AD-UC-16-02. Moderasi ulasan

![AD-UC-16-02: Moderasi ulasan](uml/AD-UC-16-02.svg)

### AD-UC-17-01. Ajukan pengaduan

![AD-UC-17-01: Ajukan pengaduan](uml/AD-UC-17-01.svg)

### AD-UC-17-02. Tangani pengaduan

![AD-UC-17-02: Tangani pengaduan](uml/AD-UC-17-02.svg)

### AD-UC-18-01. Verifikasi identitas

![AD-UC-18-01: Verifikasi identitas](uml/AD-UC-18-01.svg)

### AD-UC-18-02. Verifikasi OTP

![AD-UC-18-02: Verifikasi OTP](uml/AD-UC-18-02.svg)

### AD-UC-19. Urutkan berdasarkan jarak

![AD-UC-19: Urutkan berdasarkan jarak](uml/AD-UC-19.svg)

## 9. Relasi antar tabel (RAT)

Satu skema lengkap berikut memuat seluruh 29 tabel, seluruh kolom dan seluruh relasi foreign key dari schema.sql. Daftar relasi di bawah tabel menjelaskan jumlah baris terkait: 1 berarti satu wajib; 0..1 berarti opsional; 0..* berarti nol sampai banyak. Kardinalitas anak menjadi 0..1 ketika kolom FK mempunyai UNIQUE tunggal tanpa kondisi parsial. Kode Rxx di baris FK mengacu pemetaan FK anak ke PK induk pada daftar relasi.

![RAT-PAPIKOS: skema relasional fisik](uml/RAT-PAPIKOS.svg)

### Kamus data dan constraint

#### audit_log

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pelaku_id | INTEGER | FK | NULL | pengguna.id |
| aksi | TEXT | Atribut | NOT NULL | - |
| objek | TEXT | Atribut | NOT NULL | - |
| alasan | TEXT | Atribut | NULL | - |
| created_at | TEXT | Atribut | NOT NULL | - |
#### bukti_pengaduan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pengaduan_id | INTEGER | FK | NOT NULL | pengaduan.id |
| storage_key_privat | TEXT | Atribut | NOT NULL | - |
| jenis | TEXT | Atribut | NOT NULL | - |
| ukuran_byte | INTEGER | Atribut | NOT NULL | - |
#### buku_besar

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| percobaan_id | INTEGER | FK | NOT NULL | percobaan_pembayaran.id |
| event_key | TEXT | Atribut | NOT NULL | - |
| akun | TEXT | Atribut | NOT NULL | - |
| debit | INTEGER | Atribut | NOT NULL | - |
| kredit | INTEGER | Atribut | NOT NULL | - |

UNIQUE: event_key, akun.
#### deposit

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| sewa_id | INTEGER | FK | NOT NULL | sewa.id |
| nominal_diterima | INTEGER | Atribut | NOT NULL | - |

UNIQUE: sewa_id.
#### event_pembayaran

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| percobaan_id | INTEGER | FK | NOT NULL | percobaan_pembayaran.id |
| dedupe_key | TEXT | Atribut | NOT NULL | - |
| status_gateway | TEXT | Atribut | NOT NULL | - |
| received_at | TEXT | Atribut | NOT NULL | - |
| applied_at | TEXT | Atribut | NULL | - |
| valid_signature | INTEGER | Atribut | NOT NULL | - |

UNIQUE: dedupe_key.
#### foto_kos

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| kos_id | INTEGER | FK | NOT NULL | kos.id |
| tipe_kamar_id | INTEGER | FK | NULL | tipe_kamar.id |
| url | TEXT | Atribut | NOT NULL | - |
| urutan | INTEGER | Atribut | NOT NULL | - |
#### kasus_refund

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| percobaan_id | INTEGER | FK | NOT NULL | percobaan_pembayaran.id |
| alasan | TEXT | Atribut | NOT NULL | - |
| nominal | INTEGER | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| reference | TEXT | Atribut | NULL | - |

UNIQUE: reference.
#### kos

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pemilik_id | INTEGER | FK | NOT NULL | pengguna.id |
| nama | TEXT | Atribut | NOT NULL | - |
| alamat | TEXT | Atribut | NOT NULL | - |
| kecamatan | TEXT | Atribut | NOT NULL | - |
| tipe | TEXT | Atribut | NOT NULL | - |
| deskripsi | TEXT | Atribut | NOT NULL | - |
| peraturan | TEXT | Atribut | NOT NULL | - |
| kontak | TEXT | Atribut | NOT NULL | - |
| lat | REAL | Atribut | NOT NULL | - |
| lng | REAL | Atribut | NOT NULL | - |
| verifikasi | TEXT | Atribut | NOT NULL | - |
| terlihat | INTEGER | Atribut | NOT NULL | - |
| alasan_verifikasi | TEXT | Atribut | NULL | - |
| versi | INTEGER | Atribut | NOT NULL | - |
| archived_at | TEXT | Atribut | NULL | - |
#### kuitansi

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| tagihan_id | INTEGER | FK | NOT NULL | tagihan.id |
| percobaan_id | INTEGER | FK | NOT NULL | percobaan_pembayaran.id |
| nomor | TEXT | Atribut | NOT NULL | - |
| issued_at | TEXT | Atribut | NOT NULL | - |

UNIQUE: nomor.

UNIQUE: tagihan_id.
#### notifikasi

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| penerima_id | INTEGER | FK | NOT NULL | pengguna.id |
| event_key | TEXT | Atribut | NOT NULL | - |
| pesan | TEXT | Atribut | NOT NULL | - |
| tautan_objek | TEXT | Atribut | NULL | - |
| sent_at | TEXT | Atribut | NOT NULL | - |
| read_at | TEXT | Atribut | NULL | - |

UNIQUE: penerima_id, event_key.
#### outbox

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| event_key | TEXT | Atribut | NOT NULL | - |
| jenis | TEXT | Atribut | NOT NULL | - |
| payload_json | TEXT | Atribut | NOT NULL | - |
| created_at | TEXT | Atribut | NOT NULL | - |
| processed_at | TEXT | Atribut | NULL | - |
| attempts | INTEGER | Atribut | NOT NULL | - |

UNIQUE: event_key.
#### pemesanan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| penyewa_id | INTEGER | FK | NOT NULL | pengguna.id |
| tipe_kamar_id | INTEGER | FK | NOT NULL | tipe_kamar.id |
| kode | TEXT | Atribut | NOT NULL | - |
| idempotency_key | TEXT | Atribut | NOT NULL | - |
| tanggal_mulai | TEXT | Atribut | NOT NULL | - |
| harga_snapshot | INTEGER | Atribut | NOT NULL | - |
| deposit_snapshot | INTEGER | Atribut | NOT NULL | - |
| komisi_basis_poin | INTEGER | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| tenggat_konfirmasi | TEXT | Atribut | NOT NULL | - |
| tenggat_bayar | TEXT | Atribut | NULL | - |
| alasan | TEXT | Atribut | NULL | - |
| versi | INTEGER | Atribut | NOT NULL | - |

UNIQUE: idempotency_key.

UNIQUE: kode.
#### pencairan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pemilik_id | INTEGER | FK | NOT NULL | pengguna.id |
| percobaan_id | INTEGER | FK | NOT NULL | percobaan_pembayaran.id |
| nominal | INTEGER | Atribut | NOT NULL | - |
| reference | TEXT | Atribut | NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| paid_at | TEXT | Atribut | NULL | - |

UNIQUE: reference.
#### pengaduan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pemesanan_id | INTEGER | FK | NOT NULL | pemesanan.id |
| pengaju_id | INTEGER | FK | NOT NULL | pengguna.id |
| keterangan | TEXT | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| catatan_hasil | TEXT | Atribut | NULL | - |
| versi | INTEGER | Atribut | NOT NULL | - |
#### pengajuan_keluar

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| sewa_id | INTEGER | FK | NOT NULL | sewa.id |
| tanggal_pengajuan | TEXT | Atribut | NOT NULL | - |
| tanggal_usulan | TEXT | Atribut | NOT NULL | - |
| alasan | TEXT | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| pengecualian_h30 | INTEGER | Atribut | NOT NULL | - |
| tanggal_efektif | TEXT | Atribut | NULL | - |
| catatan_pemilik | TEXT | Atribut | NULL | - |

UNIQUE: sewa_id (parsial: True).
#### pengembalian_deposit

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| deposit_id | INTEGER | FK | NOT NULL | deposit.id |
| nominal_kembali | INTEGER | Atribut | NOT NULL | - |
| nominal_potongan | INTEGER | Atribut | NOT NULL | - |
| alasan_potongan | TEXT | Atribut | NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| bukti_privat | TEXT | Atribut | NULL | - |
| transferred_at | TEXT | Atribut | NULL | - |

UNIQUE: deposit_id.
#### pengguna

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| nama | TEXT | Atribut | NOT NULL | - |
| email | TEXT | Atribut | NOT NULL | - |
| hp | TEXT | Atribut | NOT NULL | - |
| password_hash | TEXT | Atribut | NOT NULL | - |
| peran | TEXT | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| nik_ciphertext | TEXT | Atribut | NULL | - |
| nik_lookup_hash | TEXT | Atribut | NULL | - |
| created_at | TEXT | Atribut | NOT NULL | - |

UNIQUE: nik_lookup_hash.

UNIQUE: hp.

UNIQUE: email.
#### pengiriman_notifikasi

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| notifikasi_id | INTEGER | FK | NOT NULL | notifikasi.id |
| kanal | TEXT | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| attempts | INTEGER | Atribut | NOT NULL | - |

UNIQUE: notifikasi_id, kanal.
#### percobaan_pembayaran

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| tagihan_id | INTEGER | FK | NOT NULL | tagihan.id |
| order_id | TEXT | Atribut | NOT NULL | - |
| idempotency_key | TEXT | Atribut | NOT NULL | - |
| nominal | INTEGER | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| gateway_transaction_id | TEXT | Atribut | NULL | - |
| snap_token | TEXT | Atribut | NULL | - |
| expires_at | TEXT | Atribut | NOT NULL | - |
| needs_reconciliation | INTEGER | Atribut | NOT NULL | - |

UNIQUE: tagihan_id (parsial: True).

UNIQUE: gateway_transaction_id.

UNIQUE: idempotency_key.

UNIQUE: order_id.
#### reservasi_kamar

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pemesanan_id | INTEGER | FK | NOT NULL | pemesanan.id |
| status | TEXT | Atribut | NOT NULL | - |
| expires_at | TEXT | Atribut | NOT NULL | - |
| released_at | TEXT | Atribut | NULL | - |

UNIQUE: pemesanan_id.
#### rincian_tagihan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| tagihan_id | INTEGER | FK | NOT NULL | tagihan.id |
| jenis | TEXT | Atribut | NOT NULL | - |
| nominal | INTEGER | Atribut | NOT NULL | - |

UNIQUE: tagihan_id, jenis.
#### sesi

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pengguna_id | INTEGER | FK | NOT NULL | pengguna.id |
| token_hash | TEXT | Atribut | NOT NULL | - |
| expires_at | TEXT | Atribut | NOT NULL | - |
| revoked_at | TEXT | Atribut | NULL | - |

UNIQUE: token_hash.
#### sewa

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pemesanan_id | INTEGER | FK | NOT NULL | pemesanan.id |
| status | TEXT | Atribut | NOT NULL | - |
| tanggal_mulai | TEXT | Atribut | NOT NULL | - |
| tanggal_akhir_disepakati | TEXT | Atribut | NULL | - |
| tanggal_keluar_aktual | TEXT | Atribut | NULL | - |
| alasan_akhir | TEXT | Atribut | NULL | - |
| ambang_tunggakan_hari | INTEGER | Atribut | NOT NULL | - |

UNIQUE: pemesanan_id.
#### tagihan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pemesanan_id | INTEGER | FK | NOT NULL | pemesanan.id |
| sewa_id | INTEGER | FK | NULL | sewa.id |
| jenis | TEXT | Atribut | NOT NULL | - |
| periode | TEXT | Atribut | NOT NULL | - |
| nominal | INTEGER | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| due_at | TEXT | Atribut | NOT NULL | - |
| paid_at | TEXT | Atribut | NULL | - |

UNIQUE: pemesanan_id, jenis, periode.
#### tindak_lanjut_pengaduan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pengaduan_id | INTEGER | FK | NOT NULL | pengaduan.id |
| pelaku_id | INTEGER | FK | NOT NULL | pengguna.id |
| catatan | TEXT | Atribut | NOT NULL | - |
| created_at | TEXT | Atribut | NOT NULL | - |
#### tipe_kamar

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| kos_id | INTEGER | FK | NOT NULL | kos.id |
| nama | TEXT | Atribut | NOT NULL | - |
| fasilitas_json | TEXT | Atribut | NOT NULL | - |
| kapasitas | INTEGER | Atribut | NOT NULL | - |
| harga_bulanan | INTEGER | Atribut | NOT NULL | - |
| deposit | INTEGER | Atribut | NOT NULL | - |
| archived_at | TEXT | Atribut | NULL | - |

UNIQUE: kos_id, nama.
#### token_akun

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pengguna_id | INTEGER | FK | NOT NULL | pengguna.id |
| jenis | TEXT | Atribut | NOT NULL | - |
| token_hash | TEXT | Atribut | NOT NULL | - |
| expires_at | TEXT | Atribut | NOT NULL | - |
| used_at | TEXT | Atribut | NULL | - |
| attempts | INTEGER | Atribut | NOT NULL | - |

UNIQUE: token_hash.
#### ulasan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| sewa_id | INTEGER | FK | NOT NULL | sewa.id |
| rating | INTEGER | Atribut | NOT NULL | - |
| teks | TEXT | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| alasan_moderasi | TEXT | Atribut | NULL | - |
| versi | INTEGER | Atribut | NOT NULL | - |

UNIQUE: sewa_id.
#### verifikasi_identitas

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | INTEGER | PK | NOT NULL | - |
| pengguna_id | INTEGER | FK | NOT NULL | pengguna.id |
| provider | TEXT | Atribut | NOT NULL | - |
| mode | TEXT | Atribut | NOT NULL | - |
| status | TEXT | Atribut | NOT NULL | - |
| reference | TEXT | Atribut | NULL | - |
| verified_at | TEXT | Atribut | NULL | - |

## 10. Keterlacakan dan pemeriksaan

TRACEABILITY.csv menghubungkan seluruh 49 FR ke UC, SQ dan AD. VALIDASI.json mencatat jumlah artefak, urutan, font, integritas FK dan pemeriksaan tata letak. Hasil tersebut adalah pemeriksaan dokumen/model, bukan pengujian integrasi aplikasi produksi.
### Status implementasi dan batas validasi

Inspeksi src/context/AppContext.jsx menunjukkan login mencari identifier tanpa memverifikasi parameter password. Data demo disimpan di localStorage dan perpindahan peran tersedia melalui simulator. processPayment melakukan simulasi sukses, memakai total awal, menambah occupiedRooms, dan tidak menerima HTTP webhook server. respondBooking memperbarui status tetapi tidak menerapkan lock kapasitas/hold database nyata. Fungsi keluar/deposit langsung menggabungkan akhir sewa dan keputusan pengembalian; sebagian fungsi belum memeriksa pemilik objek pada lapisan layanan.

src/components/booking/MidtransModal.jsx membuat nomor VA/QR ilustratif dan menjalankan simulasi pembayaran melalui timer. Istilah webhook atau keamanan pada tampilan tersebut tidak membuktikan integrasi gateway. RAT dan layanan server pada SD adalah rancangan target. Revisi dokumentasi ini tidak mengubah kode aplikasi atau mengklaim bug implementasi tersebut telah diperbaiki.

Validasi paket meliputi parsing seluruh sumber PlantUML, render tanpa galat sintaks, pasangan 20 UC/AD/SD, cakupan 49 FR dan 29 NFR, kesesuaian nama tabel pada katalog/schema, constraint relasi, uji skenario referensi transaksi, serta inspeksi visual. Uji referensi menunjukkan keputusan rancangan dapat dijalankan pada model terbatas; bukan uji penetrasi, uji beban atau pengujian Midtrans sandbox terhadap aplikasi nyata. Daftar hasil terperinci tersedia pada hasil/VALIDASI.json.

