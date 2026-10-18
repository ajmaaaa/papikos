# PERANCANGAN SISTEM MARKETPLACE KOST TANJUNGPINANG

11 Oktober 2026 · PAPIKOS

Kelompok 6

| Nama | NIM |
|---|---|
| Rauf Hidayat | 2401020057 |
| Muhammad Rahman Afrialdi | 2401020058 |
| Meyky Ajmariadi | 2401020070 |
| Vito Hendriansyah | 2401020084 |
| Adib Farhan Sihombing | 2401020090 |


## 1 Tujuan, ruang lingkup, dan urutan laporan

PAPIKOS mempertemukan pencari dan pemilik kos di Tanjungpinang. Analisis kebutuhan disajikan lebih dahulu, diikuti aturan bisnis, use case, sequence diagram (SQ), activity diagram (AD), dan relasi antar tabel (RAT). Diagram dikelompokkan berdasarkan jenis; sequence dan activity tidak diselang-selingkan.

Registrasi dan login terpisah. Logout dan reset tetap memiliki kondisi sendiri; perubahan profil dan ganti sandi disatukan pada tujuan pengelolaan akun setelah login. Katalog berisi 17 tujuan utama dan dua perilaku pendukung, total 19 use case. Operasi profil/sandi, pemesanan, ulasan dan pengaduan dijelaskan sebagai skenario dalam tujuan yang sama. Verifikasi identitas dan OTP menjadi subperilaku Verifikasi akun. SQ dan AD dibuat per skenario yang memerlukan penjelasan tersendiri; UML tidak mewajibkan satu pasangan diagram untuk setiap oval. Satu UCD lengkap menyajikan seluruh use case dalam satu gambar; satu RAT lengkap memuat 30 tabel.

Teks laporan, tabel dan judul memakai Times New Roman 12 pt. Teks diagram pada SVG sumber berukuran 16 px, setara 12 pt pada skala asli. Gambar pada Word merupakan pratinjau yang dapat mengecil; PDF laporan dan SVG sumber menjadi acuan membaca diagram. Pembesaran tidak mengurangi ketajaman SVG dan PDF vektor.

## 2 Analisis kebutuhan

Kebutuhan fungsional diurutkan FR01 sampai FR49; kebutuhan non-fungsional NFR01 sampai NFR29 Nomor kebutuhan dipertahankan agar keterlacakan terhadap sumber tetap utuh. Satu FR dapat dipenuhi beberapa use case; profil/ganti sandi berada dalam Kelola profil dan sandi; reset tetap terpisah. Nomor FR tetap sama.

### Kebutuhan fungsional (FR01 sampai FR49)

### Autentikasi dan Akun (Fitur 1)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR01 | Registrasi akun | Sistem menyediakan registrasi singkat untuk Penyewa dan Pemilik Kos: nama, email unik, kata sandi dan peran, disertai CAPTCHA. Akun langsung dapat login tanpa NIK atau nomor HP. | Wajib |
| FR02 | Verifikasi identitas | Identitas dilengkapi melalui pengaturan akun atau sebelum pengajuan kos: nama sesuai KTP dan NIK diverifikasi melalui layanan identitas. NIK unik dan terenkripsi; profil belum lengkap tidak boleh mengajukan kos, tetapi tetap dapat login dan menyimpan pilihan. | Wajib |
| FR03 | Verifikasi nomor HP | OTP memverifikasi nomor HP ketika melengkapi akun atau mengganti kontak. OTP sekali pakai, memiliki tenggat dan batas percobaan. Pengajuan memerlukan identitas dan HP terverifikasi. | Penting |
| FR04 | Login | Pengguna masuk menggunakan email/nomor HP dan kata sandi, lalu diarahkan ke dasbor sesuai perannya. | Wajib |
| FR05 | Logout | Pengguna dapat keluar dari sistem dan sesi diakhiri. | Wajib |
| FR06 | Kelola profil dan kata sandi | Pengaturan akun menampilkan status kelengkapan dan formulir nama sesuai KTP, NIK serta HP. Pengguna dapat mengubah profil dan sandi; perubahan nama memerlukan verifikasi identitas ulang. NIK tersimpan dan peran tidak dapat diganti sendiri. Perubahan kontak diverifikasi; perubahan sandi mencabut sesi lama. | Wajib |
| FR07 | Kelola pengguna | Admin dapat melihat pengguna serta mengaktifkan/nonaktifkan akun dengan alasan dan audit. Penonaktifan mencabut sesi, tidak menghapus transaksi/hunian; admin terakhir tidak dapat dinonaktifkan. | Wajib |

### Pengelolaan Kos (Fitur 2)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR08 | Pendaftaran kos | Pemilik mengisi formulir data kos: nama kos, alamat lengkap, kecamatan/kelurahan, tipe (putra/putri/campur), deskripsi, peraturan kos, dan kontak. | Wajib |
| FR09 | Penentuan lokasi | Pemilik memilih lokasi kos pada peta digital atau memasukkan alamat, lalu mengonfirmasi koordinat lintang/bujur. Koordinat tersimpan digunakan untuk perhitungan jarak; kegagalan geocoding tidak boleh menghasilkan lokasi palsu. | Wajib |
| FR10 | Kelola tipe kamar dan harga | Setiap kos memiliki satu atau lebih tipe kamar berisi fasilitas, harga sewa per bulan, dan jumlah total kamar per tipe. | Wajib |
| FR11 | Unggah foto kos | Pemilik dapat mengunggah (maksimal 10 foto per kos), mengganti, dan menghapus foto kos dan kamar. Admin dapat meminta penggantian foto yang tidak layak saat proses verifikasi. | Wajib |
| FR12 | Ubah, nonaktifkan, dan hapus kos | Pemilik dapat mengubah kosnya, menonaktifkan visibilitas, atau mengarsipkan kos. Penghapusan ditolak selama ada pemesanan, hold, sewa, atau kewajiban berjalan. Riwayat tetap disimpan; perubahan material memerlukan verifikasi ulang. Nonaktif tidak menghentikan layanan penghuni. | Wajib |
| FR13 | Kelola ketersediaan kamar | Ketersediaan per tipe = kapasitas total dikurangi alokasi sewa terjadwal/aktif dan hold ditahan/direkonsiliasi. Nilai dihitung sistem, bukan diedit pemilik; kapasitas tidak boleh kurang dari alokasi + hold. Alokasi dilepas setelah keluar fisik efektif; hold dilepas setelah pembatalan/kedaluwarsa terkonfirmasi. | Wajib |
| FR14 | Verifikasi kos | Admin meninjau kos yang baru didaftarkan, lalu menyetujui (kos tayang) atau menolak disertai alasan. | Wajib |

### Pencarian dan Penelusuran Kos

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR15 | Menu telusur kos | Sistem menampilkan daftar kos yang telah tayang dan dapat ditelusuri melalui menu kategori (tipe kos, rentang harga, dan kecamatan). | Wajib |
| FR16 | Pencarian kata kunci | Penyewa dapat mencari kos berdasarkan nama kos, alamat, atau kawasan. | Wajib |
| FR17 | Filter dan pengurutan | Hasil pencarian dapat difilter (harga, tipe, fasilitas, ketersediaan) dan diurutkan (harga, terbaru, jarak, rating). | Wajib |
| FR18 | Pencarian jarak terdekat | Sistem mengurutkan berdasarkan jarak garis lurus Haversine dari koordinat pengguna dengan izin geolokasi atau titik acuan. Jarak ditampilkan dalam kilometer dengan satu desimal dan label jarak garis lurus; Satu Maps/OSM menyediakan tampilan peta, bukan otomatis API kalkulasi jarak. Jika izin ditolak, pengguna dapat memilih titik acuan. | Wajib |
| FR19 | Detail kos | Sistem menampilkan detail kos: foto, fasilitas, harga, peraturan, lokasi pada peta Satu Maps, ketersediaan kamar, kontak pemilik, serta rata-rata rating dan jumlah ulasan. Setelah login, pengguna dapat menyimpan/menghapus kos pilihan dan melihat Kos Tersimpan; pilihan disimpan per akun di database dan tetap ada setelah logout/login. | Wajib |

### Pemesanan dan Konfirmasi Ketersediaan (Fitur 3)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR20 | Pengajuan pemesanan | Penyewa aktif yang login memilih tipe kamar dan tanggal mulai tidak di masa lalu, lalu mengajukan untuk kos yang masih tayang dan memiliki kapasitas saat ini. Pengajuan idempoten berstatus menunggu_konfirmasi; belum membuat tagihan atau menahan kamar. Harga, deposit, komisi, dan kebijakan disalin sebagai snapshot. | Wajib |
| FR21 | Konfirmasi ketersediaan | Pemilik kos terkait menerima/menolak pengajuan sebelum tenggat konfirmasi. Penerimaan mengecek ulang dan mengunci kapasitas agar persetujuan bersamaan tidak overbooking; penolakan menyimpan alasan. Lewat tenggat: kedaluwarsa otomatis melalui proses internal. | Wajib |
| FR22 | Status pemesanan | Status pemesanan: menunggu_konfirmasi, dikonfirmasi, pembatalan_diproses, ditolak, dibatalkan, kedaluwarsa, terbayar. Status sewa dipisahkan: terjadwal, aktif, selesai. Status pengajuan keluar, tagihan, dan pembayaran disimpan terpisah; tidak ditumpuk pada satu kolom. | Wajib |
| FR23 | Pembatalan pemesanan | Penyewa membatalkan pemesanan miliknya selama belum lunas dan masih menunggu/dikonfirmasi. Jika transaksi gateway sudah ada, sistem merekonsiliasi dan menutup transaksi yang dapat dibatalkan sebelum melepas hold. Sukses bersamaan menolak pembatalan; hasil tidak pasti tetap diproses dan hold tidak dilepas. | Wajib |
| FR24 | Penahanan kamar | Konfirmasi pemilik membuat satu hold kapasitas hingga tenggat pembayaran, secara atomik bersama tagihan awal dan status dikonfirmasi. Hold berubah menjadi alokasi saat pembayaran awal sukses; pembatalan/kedaluwarsa hanya melepasnya setelah dipastikan tidak dibayar. Hold direkonsiliasi tetap dihitung dalam stok. | Wajib |

### Pembayaran dan Konfirmasi Penempatan (Fitur 4)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR25 | Tagihan awal | Setelah konfirmasi sah, sistem membuat satu tagihan awal berisi sewa bulan pertama dan deposit bila ada, berikut rincian dan batas pembayaran, dalam transaksi yang sama dengan hold. Nominal bersumber snapshot server; deposit hanya pada tagihan awal. | Wajib |
| FR26 | Pembayaran melalui web | Penyewa membuka tagihan dan klik Bayar. Server memvalidasi kepemilikan, nominal, status dan alokasi; membuat/menggunakan percobaan pembayaran dengan order_id unik lalu meminta token Snap Midtrans. Pengguna memilih metode pada Snap. Attempt aktif digunakan kembali; timeout direkonsiliasi sebelum retry baru. | Wajib |
| FR27 | Konfirmasi pembayaran | Konfirmasi dilakukan server lewat webhook tervalidasi dan/atau rekonsiliasi status Midtrans. Event dideduplikasi; nominal/order_id harus cocok; callback browser tidak melunasi tagihan. Pending belum lunas; status terminal gagal dapat dicoba ulang jika tagihan masih eligible. Refund/reversal dicatat sebagai koreksi terpisah. | Wajib |
| FR28 | Konfirmasi penempatan | Pembayaran awal terkonfirmasi melunasi tagihan dan mengubah hold menjadi satu alokasi sewa. Bila tanggal mulai belum tiba, sewa terjadwal; menjadi aktif pada tanggal mulai, tanpa menambah alokasi lagi. Pembayaran bulanan tidak membuat penghuni atau alokasi baru. Sukses setelah hold dilepas masuk penanganan refund tanpa overbooking. | Wajib |
| FR29 | Tagihan bulanan berulang | Penjadwal internal membuat satu tagihan bulanan unik per sewa dan periode selama sewa berjalan hingga akhir efektif. Percobaan pembayaran Midtrans dibuat ketika penyewa memilih Bayar, bukan otomatis untuk semua bulan. Deposit tidak ditagih ulang; tidak ada auto-debit tanpa persetujuan/integrasi khusus. | Wajib |
| FR30 | Bukti pembayaran | Setiap tagihan yang lunas menghasilkan satu kuitansi digital yang dapat dilihat/diunduh pemilik hak akses. Webhook ulang dan pembayaran bulanan tidak menggandakan kuitansi untuk tagihan yang sama. | Wajib |
| FR31 | Komisi dan pencairan dana pemilik | Setiap pembayaran sewa sukses dicatat pada ledger dengan komisi berdasarkan snapshot persentase sewa, tanpa komisi atas deposit. Deposit dicatat sebagai titipan terpisah. Hak pendapatan pemilik dan status pencairan menunggu/diproses/berhasil/gagal dibedakan; penerimaan Midtrans tidak otomatis berarti dana sudah diteruskan. Pencairan v1 dilakukan operator dan dicatat dengan bukti; integrasi disbursement memerlukan cakupan tersendiri. | Penting |
| FR32 | Pengajuan keluar kos | Penyewa aktif mengajukan tanggal keluar dengan pemberitahuan H-30 atau pengecualian pemilik yang tercatat. Persetujuan menjadwalkan akhir, tanpa langsung melepas kamar. Sewa diselesaikan dan alokasi dilepas ketika tanggal efektif tercapai dan keluar fisik dikonfirmasi; periode tagihan sesudah akhir dihentikan, utang lama tetap tercatat. | Wajib |
| FR33 | Pengembalian deposit | Setelah keluar efektif, pemilik mencatat keputusan deposit: nominal kembali + potongan = deposit diterima; potongan wajib alasan. Pengembalian positif berstatus menunggu_transfer; dana baru disebut dikembalikan setelah bukti transfer/hasil nyata tercatat. Tanpa deposit proses dilewati; nominal kembali nol dicatat selesai_tanpa_transfer. Pengembalian deposit berbeda dari refund transaksi gateway. | Penting |
| FR34 | Penanganan tunggakan | Tagihan lewat jatuh tempo yang belum lunas menghasilkan status tunggakan pada laporan dan peringatan bertingkat. Pemutusan sewa hanya oleh pemilik setelah ambang kebijakan yang disepakati; keputusan menjadwalkan akhir, tidak langsung melepas hunian yang masih ditempati. Pelunasan memperbarui tunggakan tanpa membuat sewa baru. | Penting |

### Notifikasi Keberlanjutan (Fitur 5)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR35 | Notifikasi pemesanan | Pemilik menerima notifikasi pemesanan baru, dan Penyewa menerima notifikasi hasil konfirmasi ketersediaan. | Wajib |
| FR36 | Pengingat jatuh tempo | Sistem mengirim pengingat pembayaran sebelum jatuh tempo (misalnya H-3, H-1, dan hari H) serta pemberitahuan keterlambatan. | Wajib |
| FR37 | Notifikasi pembayaran | Penyewa dan Pemilik menerima notifikasi ketika pembayaran diterima, gagal, atau menunggu konfirmasi. | Wajib |
| FR38 | Notifikasi keberlanjutan sewa | Sistem memberi tahu status keberlanjutan sewa, termasuk pengajuan keluar kos dan berakhirnya masa sewa. | Wajib |
| FR39 | Pusat notifikasi | Pusat notifikasi menampilkan hanya notifikasi penerima sendiri dengan status baca. Event setelah commit menghasilkan notifikasi aplikasi dan pengiriman email/WhatsApp yang dikonfigurasi; kegagalan kanal dicoba ulang tanpa membatalkan transaksi asal atau menghilangkan notifikasi aplikasi. | Wajib |

### Riwayat dan Laporan Penggunaan (Fitur 6)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR40 | Riwayat penyewa | Penyewa dapat melihat riwayat pemesanan, pembayaran, dan masa tinggal di setiap kos. | Wajib |
| FR41 | Riwayat pemilik | Pemilik dapat melihat riwayat pemesanan, daftar penghuni, dan transaksi untuk setiap kosnya. | Wajib |
| FR42 | Laporan pemilik | Laporan pemilik mengagregasi pendapatan sewa bersih, komisi, deposit titipan, refund, pencairan, okupansi dan tunggakan secara terpisah berdasarkan ledger dan alokasi. Sewa terjadwal dibedakan dari hunian aktif; deposit bukan pendapatan sewa. | Wajib |
| FR43 | Ekspor laporan | Laporan dan riwayat dapat diekspor ke format PDF atau Excel. | Tambahan |
| FR44 | Laporan admin | Admin dapat melihat statistik platform: jumlah pengguna, kos, pemesanan, transaksi, ulasan, dan pengaduan. | Wajib |

### Ulasan dan Reputasi (Fitur 7 ; Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR45 | Pemberian ulasan | Penyewa yang memiliki sewa berstatus selesai dan keluar efektif terkonfirmasi dapat mengirim satu ulasan per sewa dengan rating 1 sampai 5 dan teks. Kepemilikan, eligibility dan duplikasi divalidasi server. | Penting |
| FR46 | Tampilan rating kos | Rata-rata rating, jumlah dan daftar ulasan hanya menghitung ulasan terlihat. Tanpa ulasan ditampilkan belum ada ulasan; perubahan moderasi memperbarui agregasi agar tidak menghitung ulasan tersembunyi/dihapus. | Penting |
| FR47 | Moderasi ulasan | Admin menyembunyikan/menghapus logis ulasan melanggar ketentuan dengan alasan dan audit. Versi data diperiksa; agregasi rating diperbarui; jejak moderasi dipertahankan. | Penting |

### Pengaduan dan Resolusi Sengketa (Fitur 8 ; Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR48 | Pengajuan pengaduan | Penyewa/pemilik sebagai pihak dalam pemesanan terkait dapat mengajukan pengaduan berketerangan dan bukti privat. Akses bukti dibatasi; validasi berkas, idempotensi pengajuan dan penanganan unggah gagal wajib diterapkan. | Penting |
| FR49 | Penanganan pengaduan | Admin meninjau bukti, mencatat klarifikasi kedua pihak, lalu memperbarui diproses/selesai/ditolak dengan hasil/alasan dan tindak lanjut. Bukti belum cukup tetap diproses. Keputusan yang membutuhkan refund membuka kasus keuangan terpisah, bukan langsung menandai transfer berhasil. | Penting |

### Kebutuhan non-fungsional (NFR01 sampai NFR29)

| ID | Kategori | Deskripsi | Ukuran / Acuan |
|---|---|---|---|
| NFR01 | Kinerja | Halaman utama dan hasil pencarian kos dimuat dengan cepat. | Halaman utama ≤ 3 detik dan pencarian ≤ 2 detik pada koneksi 4G |
| NFR02 | Kapasitas | Sistem melayani banyak pengguna secara bersamaan tanpa penurunan kinerja yang berarti. | ≥ 100 pengguna bersamaan |
| NFR03 | Keamanan | Kata sandi disimpan dalam bentuk hash, tidak pernah dalam teks biasa. | bcrypt atau Argon2 |
| NFR04 | Keamanan | Seluruh komunikasi data antara pengguna dan server dienkripsi. | HTTPS/TLS |
| NFR05 | Keamanan | Hak akses dibatasi berdasarkan peran; Penyewa tidak dapat mengakses fitur Pemilik atau Admin, dan Pemilik hanya dapat mengelola kosnya sendiri. | Role-based access control |
| NFR06 | Keamanan | Sistem terlindung dari serangan web umum. | Perlindungan SQL injection, XSS, dan CSRF |
| NFR07 | Keamanan | Sesi pengguna berakhir otomatis setelah tidak aktif. | Timeout sesi 30 menit |
| NFR08 | Keamanan | Sistem tidak menyimpan data sensitif pembayaran seperti nomor kartu; proses pembayaran ditangani Midtrans. | Tidak menyimpan data kartu/rekening |
| NFR09 | Privasi | Data pribadi pengguna (nomor HP, alamat, identitas) hanya ditampilkan kepada pihak yang berkepentingan dalam transaksi. | Selaras dengan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi |
| NFR10 | Privasi | Data NIK hanya digunakan untuk verifikasi identitas melalui Dukcapil, disimpan secara terenkripsi, dan tidak ditampilkan kepada pengguna lain. | Enkripsi data NIK pada basis data |
| NFR11 | Keamanan | Kunci API dan kredensial layanan eksternal disimpan di sisi server dan tidak ditampilkan pada kode sisi klien. | Konfigurasi server / variabel lingkungan |
| NFR12 | Keamanan | Webhook Midtrans diverifikasi signature, order_id, nominal dan status; event berulang/tidak berurutan tidak menghasilkan efek keuangan ganda. | Signature SHA512; deduplikasi; rekonsiliasi GET Status |
| NFR13 | Keandalan | Timeout layanan eksternal tidak ditafsirkan sebagai sukses/gagal pasti. Attempt pembayaran berstatus tidak_pasti direkonsiliasi; layanan identitas gagal tidak menandai profil lengkap atau mengizinkan pengajuan. | Retry terbatas, backoff dan penanganan hasil ambigu |
| NFR14 | Ketersediaan | Sistem dapat diakses setiap saat kecuali saat pemeliharaan terjadwal. | Ketersediaan ≥ 99% per bulan |
| NFR15 | Keandalan | Data dicadangkan secara berkala dan dapat dipulihkan. | Backup otomatis harian |
| NFR16 | Keandalan | Konfirmasi, hold, alokasi, pelunasan, kuitansi dan ledger dijaga dengan transaksi basis data serta idempotensi. Dana ekstra yang benar-benar diterima tidak dihilangkan dan masuk kasus refund. | Lock kapasitas/tagihan; unique event, order_id, tagihan-periode; invariants ledger |
| NFR17 | Kegunaan | Antarmuka berbahasa Indonesia, konsisten, dan mudah dipelajari; pengguna baru dapat mencari dan memesan kos tanpa panduan khusus. | Pemesanan dapat diselesaikan dalam ≤ 5 langkah |
| NFR18 | Kegunaan | Tampilan responsif dan nyaman digunakan pada desktop, tablet, dan ponsel. | Lebar layar 360 px ke atas |
| NFR19 | Kompatibilitas | Aplikasi berjalan pada peramban modern tanpa perlu instalasi tambahan. | Chrome, Firefox, Edge, Safari (versi terbaru) |
| NFR20 | Akurasi | Jarak garis lurus dihitung Haversine dari koordinat valid; jarak rute hanya bila layanan routing khusus ditambahkan. | Km satu desimal; label jarak garis lurus; fallback titik acuan |
| NFR21 | Integritas data | Seluruh masukan divalidasi di sisi klien dan server, termasuk format dan ukuran berkas unggahan. | Foto JPG/PNG, maks. 2 MB per berkas |
| NFR22 | Pemeliharaan | Kode dibuat modular dan terdokumentasi sehingga mudah dikembangkan, misalnya untuk menambah wilayah selain Tanjungpinang. | Struktur modular dan dokumentasi kode |
| NFR23 | Skalabilitas | Penambahan jumlah kos, pengguna, dan transaksi tidak memerlukan perancangan ulang sistem. | Basis data terindeks dan ternormalisasi |
| NFR24 | Keterlacakan | Perubahan status akun/kos/pemesanan/sewa, pembayaran, pencairan, deposit, moderasi dan pengaduan dicatat beserta pelaku, waktu, alasan serta versi. | Audit append-only; data rahasia tidak dicatat mentah |
| NFR25 | Ketepatan waktu | Event bisnis memasuki antrean notifikasi setelah commit; pengiriman eksternal dicatat, dicoba ulang dan dapat ditangani bila gagal. | Target enqueue <= 1 menit; latensi delivery mengikuti provider |
| NFR26 | Keamanan | Sistem membatasi percobaan login dan registrasi berulang dari sumber yang sama untuk mencegah serangan brute-force dan bot. | Maks. 5 percobaan gagal lalu penguncian 15 menit; CAPTCHA pada formulir publik |
| NFR27 | Aksesibilitas | Antarmuka mengikuti pedoman aksesibilitas dasar agar dapat digunakan pengguna dengan keterbatasan tertentu. | Kontras warna memadai, navigasi keyboard, teks alternatif gambar (mengacu WCAG 2.1 level A) |
| NFR28 | Keandalan | Apabila kerja sama resmi dengan Dukcapil belum tersedia, sistem tetap dapat didemonstrasikan menggunakan data uji tanpa mengganggu alur lain. | Mode data uji dapat diaktifkan/nonaktifkan melalui konfigurasi server |
| NFR29 | Keuangan | Sewa, komisi, deposit, refund dan pencairan dicatat terpisah; entri koreksi tidak menimpa penerimaan sebelumnya. | Rupiah integer; pembulatan konsisten; ledger seimbang; payout berdasarkan bukti |


## 3 Aktor dan batas sistem

| Aktor | Tanggung jawab |
|---|---|
| Pengunjung | Registrasi, reset sandi, dan pencarian publik. |
| Penyewa | Login dan layanan akun, mencari kos, memesan, membayar, mengajukan keluar, memberi ulasan dan pengaduan. |
| Pemilik Kos | Login dan layanan akun, mengelola kos, menanggapi pesanan, penghuni dan deposit, laporan dan pengaduan. |
| Admin | Login dan layanan akun, mengelola pengguna, verifikasi kos, moderasi, penanganan pengaduan dan laporan. |
| Midtrans | Sistem eksternal yang berinteraksi pada pembayaran. |

Hak layanan bersama dinyatakan melalui asosiasi langsung Penyewa, Pemilik Kos dan Admin. Pengunjung adalah peran sebelum autentikasi; Penyewa dan Pemilik Kos adalah peran bisnis, sehingga tidak perlu generalisasi yang hanya menyatakan status login. Admin tidak diregistrasikan lewat formulir publik.

UCD menyajikan sudut pandang layanan bisnis. Layanan identitas, gateway OTP, layanan pesan, peta dan media tampil sebagai partisipan eksternal pada SQ/AD yang relevan. Penjadwal dan worker tetap berada di dalam sistem, bukan aktor manusia. Aktor manusia dibagi di kiri dan kanan batas sistem; Midtrans berada di kanan.

## 4 Aturan bisnis, status, dan integritas

### Aturan bisnis yang menjadi acuan seluruh model

| Aturan | Ketentuan |
|---|---|
| BR01 | Akun publik hanya Penyewa/Pemilik; email, HP dan identitas unik. Registrasi singkat mengaktifkan akses login/simpan kos; identitas dan OTP valid sebelum pengajuan. Status identitas uji tidak diklaim validasi produksi. |
| BR02 | Akses berdasarkan peran, pemilik objek dan status aktif. Admin terakhir terlindungi. Akun nonaktif tidak menghapus kewajiban; admin menangani kasus berjalan. |
| BR03 | Kos publik harus terverifikasi, terlihat dan tidak diarsipkan. Perubahan material membutuhkan peninjauan ulang; nonaktif tidak memutus layanan penghuni. |
| BR04 | Koordinat valid wajib dikonfirmasi; peta dan geocoding boleh gagal. Jarak baseline adalah garis lurus, bukan estimasi perjalanan. |
| BR05 | Kapasitas tersedia = total − sewa terjadwal/aktif − hold ditahan/direkonsiliasi. Angka tidak boleh negatif; kapasitas baru tidak boleh di bawah alokasi + hold. |
| BR06 | Pengajuan belum menahan kapasitas; ketersediaan saat itu bukan jaminan penerimaan. Snapshot harga/deposit/kebijakan disimpan. |
| BR07 | Penerimaan lock kapasitas dan membuat hold, tagihan awal, status serta outbox dalam satu commit. Maksimum satu konfirmasi untuk kapasitas terakhir. |
| BR08 | Tenggat konfirmasi dan pembayaran berupa parameter kebijakan, disimpan pada objek. Tidak menyatakan 24 jam sebagai ketetapan final. |
| BR09 | Tagihan berbeda dari attempt gateway. Satu attempt berjalan per tagihan; order_id dan request key unik. Timeout tidak boleh menciptakan retry pembayaran ambigu. |
| BR10 | Nominal checkout berasal dari server. Awal = sewa pertama + deposit; bulanan = sewa periode tersebut. Bunga/denda/prorata tidak ditambahkan tanpa kebijakan eksplisit. |
| BR11 | Status server menentukan pelunasan. Validasi signature, order_id dan nominal; lock tagihan; kuitansi dan ledger tidak diterbitkan dua kali. Dana pembayaran ekstra dicatat dan ditangani sebagai refund. |
| BR12 | Pending, penutupan popup, callback tampilan dan timeout bukan bukti tagihan lunas/batal. Rekonsiliasi memperlakukan status ambigu sebagai perlu pemeriksaan. |
| BR13 | Pembatalan/kedaluwarsa dengan attempt aktif melewati proses blok checkout dan penutupan gateway. Hold tetap sampai status dipastikan. GET Status 404 setelah token dibuat belum selalu berarti gateway aman dilepas. |
| BR14 | Pembayaran awal sukses mengubah hold menjadi alokasi; sewa terjadwal sampai tanggal mulai. Pembayaran bulanan melunasi invoice tanpa membuat hunian baru. |
| BR15 | Baseline kapasitas konservatif: reservasi/alokasi langsung memakan kapasitas hingga akhir. Pemesanan interval masa depan yang saling bergantian belum dijanjikan; pengembangan itu membutuhkan kalender kapasitas dan aturan overlap. |
| BR16 | Scheduler idempoten membuat tagihan unik per periode. Tanggal siklus yang melampaui akhir bulan memakai hari terakhir bulan tersebut. Zona tampilan Asia/Jakarta; waktu kejadian tersimpan UTC. Tidak ada auto-debit. |
| BR17 | Pengajuan keluar minimal H-30 kalender atau pengecualian pemilik tertulis. Persetujuan hanya menjadwalkan akhir; penolakan mempertahankan sewa. |
| BR18 | Sewa selesai dan kapasitas dilepas setelah tanggal efektif serta keluar fisik. Tagihan periode sesudah akhir tidak dibuat; tunggakan dan tagihan sebelumnya tidak hilang. Baseline tanpa prorata; kebijakan baru memerlukan perubahan yang disetujui. |
| BR19 | Tunggakan diturunkan dari due_at dan belum_lunas, bukan status sewa tunggal. Pemutusan memenuhi ambang kebijakan, alasan dan jadwal; tidak menganggap penghuni langsung pergi. |
| BR20 | Deposit kembali + potongan = deposit diterima; semua nominal nonnegatif. Potongan wajib alasan. Keputusan dan transfer dibedakan; gagal transfer tetap kewajiban. Tanpa deposit, proses dilewati; pengembalian nol setelah potongan sah dicatat selesai_tanpa_transfer. |
| BR21 | Komisi = pembulatan half-up rupiah dari sewa × basis poin / 10000; deposit tidak dikenai komisi. Snapshot persentase menjaga transaksi lama tetap konsisten. Buku besar penerimaan seimbang, koreksi memakai entri baru. |
| BR22 | Payout pemilik bukan otomatis konsekuensi settlement. Operator mencatat proses dan bukti pencairan; belum ada klaim integrasi disbursement. Dana deposit dicatat sebagai titipan, bukan pendapatan sewa. |
| BR23 | Satu ulasan per sewa selesai. Rating 1 sampai 5; jumlah dan rerata hanya ulasan terlihat. Moderasi menyimpan alasan dan tidak menghilangkan audit. |
| BR24 | Pengaduan hanya pihak transaksi; bukti privat; keputusan beralasan dan versi diperiksa. Refund gateway, pengembalian deposit dan penyelesaian pengaduan merupakan proses berbeda. |
| BR25 | Event bisnis dan outbox disimpan satu transaksi; notifikasi setelah commit. Unique penerima/event mencegah ganda di aplikasi. Pengiriman kanal dapat minimal sekali; tepat sekali di provider tidak dijanjikan tanpa dukungan provider. |

Parameter final yang belum diberikan;tarif komisi, jumlah deposit, batas konfirmasi, batas bayar, ambang tunggakan, batas retry dan kebijakan potongan;dibuat dapat dikonfigurasi. Angka 5% dan 24 jam pada prototipe adalah contoh, bukan keputusan baru. Semua perubahan parameter memiliki versi dan berlaku terhadap snapshot baru. Usulan teknis hari terakhir bulan dan pembulatan half-up dicatat agar pengujian dapat deterministik.

### Model status dan transisi

| Objek | Status | Transisi penting / kondisi |
|---|---|---|
| Akun | tertunda, aktif, nonaktif | Registrasi baru langsung aktif; profil belum lengkap terpisah dari status akun; admin aktif  dua arah  nonaktif; nonaktif mencabut sesi. |
| Verifikasi kos | draft, menunggu, terverifikasi, ditolak | Draft/perbaikan  ke  menunggu  ke  terverifikasi/ditolak; visibilitas dan arsip terpisah. |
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


### Alur akun dan kos pilihan

Registrasi hanya meminta nama, email, sandi dan peran serta CAPTCHA. Akun aktif dapat login dan menyimpan kos tanpa NIK atau HP. Kos Tersimpan disimpan per akun pada database dan tetap ada setelah logout/login. Saat hendak mengajukan kos, pengguna melengkapi nama sesuai KTP, NIK dan HP dengan verifikasi identitas serta OTP melalui Pengaturan Akun. Pengajuan hanya dibuat setelah profil lengkap. Dashboard Pengajuan & Hunian menampilkan seluruh pengajuan dan statusnya.

## 5 Use case diagram dan spesifikasi

UCD memakai maksimal dua oval per baris. Asosiasi aktor berupa satu segmen langsung ke oval; tidak memakai jalur siku atau bus bersama. Diagram lengkap memuat 19 use case. 

![UCDPAPIKOS: Use Case Diagram](uml/UCDPAPIKOS.svg)

| ID | Tujuan | Aktor utama | Kebutuhan | SQ | AD |
|---|---|---|---|---|---|
| UC01 | Registrasi akun | Pengunjung | FR01 | SQ01 | AD01 |
| UC02 | Login | Penyewa, Pemilik Kos, Admin | FR04 | SQ02 | AD02 |
| UC03 | Logout | Penyewa, Pemilik Kos, Admin | FR05 | SQ03 | AD03 |
| UC04 | Kelola profil dan sandi | Penyewa, Pemilik Kos, Admin | FR06 | SQ0401, SQ0402 | AD0401, AD0402 |
| UC05 | Reset kata sandi | Pengunjung | FR06 | SQ05 | AD05 |
| UC06 | Kelola pengguna | Admin | FR07 | SQ06 | AD06 |
| UC07 | Kelola kos | Pemilik Kos | FR08, FR09, FR10, FR11, FR12, FR13 | SQ07 | AD07 |
| UC08 | Verifikasi kos | Admin | FR14 | SQ08 | AD08 |
| UC09 | Cari dan lihat kos | Pengunjung, Penyewa | FR15, FR16, FR17, FR18, FR19, FR46 | SQ09 | AD09 |
| UC10 | Kelola pemesanan | Penyewa, Pemilik Kos | FR20, FR21, FR22, FR23, FR24, FR25, FR35 | SQ1001, SQ1002, SQ1003 | AD1001, AD1002, AD1003 |
| UC11 | Bayar tagihan | Penyewa | FR26, FR27, FR28, FR29, FR30, FR31, FR37 | SQ11 | AD11 |
| UC12 | Ajukan keluar kos | Penyewa | FR32, FR38 | SQ12 | AD12 |
| UC13 | Kelola penghuni dan deposit | Pemilik Kos | FR13, FR32, FR33, FR34, FR38 | SQ13 | AD13 |
| UC14 | Lihat notifikasi | Penyewa, Pemilik Kos, Admin | FR35, FR36, FR37, FR38, FR39 | SQ14 | AD14 |
| UC15 | Lihat riwayat dan laporan | Penyewa, Pemilik Kos, Admin | FR31, FR40, FR41, FR42, FR43, FR44 | SQ15 | AD15 |
| UC16 | Kelola ulasan | Penyewa, Admin | FR45, FR46, FR47 | SQ1601, SQ1602 | AD1601, AD1602 |
| UC17 | Kelola pengaduan | Penyewa, Pemilik Kos, Admin | FR48, FR49 | SQ1701, SQ1702 | AD1701, AD1702 |
| UC18 | Verifikasi akun | Penyewa, Pemilik Kos | FR02, FR03 | SQ1801, SQ1802 | AD1801, AD1802 |
| UC19 | Urutkan berdasarkan jarak | Pengunjung, Penyewa | FR18 | SQ19 | AD19 |

| Relasi | Arah | Makna |
|---|---|---|
| extend | UC18 ke UC04 saat memilih Lengkapi akun | Identitas dan HP diverifikasi melalui pengaturan akun sebelum pengajuan. Registrasi tidak memanggil verifikasi identitas. |
| extend | UC05 ke UC02 | Reset disisipkan pada extension point pemulihan akses ketika pengguna memilih Lupa sandi. |
| extend | UC19 ke UC09 | Urutkan berdasarkan jarak disisipkan pada extension point pengurutan hasil jika opsi jarak dipilih. |

### UC01 Registrasi akun

#### SK01 Daftar akun

Aktor: Pengunjung.

Prasyarat: Belum memiliki akun; peran yang dipilih hanya Penyewa atau Pemilik Kos.

Hasil: Akun aktif untuk login dan menyimpan kos; identitas dan HP dilengkapi sebelum pengajuan.

- CAPTCHA salah, format tidak valid atau email sudah dipakai: tampilkan kesalahan.

### UC02 Login

#### SK02 Masuk akun

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Memiliki akun terdaftar.

Hasil: Sesi baru dibuat hanya untuk akun aktif dengan kredensial valid.

- Kredensial salah, akun nonaktif/tertunda, atau percobaan terkunci: tidak ada sesi baru.

### UC03 Logout

#### SK03 Keluar akun

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Ada sesi atau cookie sebelumnya.

Hasil: Sesi dicabut; cookie dihapus; permintaan terlindungi berikutnya ditolak.

- Sesi sudah habis: operasi tetap aman dan hasilnya tetap keluar.

### UC04 Kelola profil dan sandi

#### SK0401 Ubah profil

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Sesi aktif; pengisian identitas pertama tersedia melalui Lengkapi akun.

Hasil: Profil tersimpan; kelengkapan identitas dan HP ditampilkan. Nama yang berubah memerlukan verifikasi identitas ulang.

- Data atau bukti tidak sah: tampilkan penolakan; tidak mengubah akun.

#### SK0402 Ganti kata sandi

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Sesi aktif; sandi lama benar.

Hasil: Hash sandi baru; cabut sesi lama

- Data atau bukti tidak sah: tampilkan penolakan; tidak mengubah akun.

### UC05 Reset kata sandi

#### SK05 Reset kata sandi

Aktor: Pengunjung.

Prasyarat: Dapat dimulai tanpa login; token valid diperlukan untuk mengganti sandi.

Hasil: Hash sandi; konsumsi token
cabut sesi lama

- Data atau bukti tidak sah: tampilkan penolakan; tidak mengubah akun.

### UC06 Kelola pengguna

#### SK06 Kelola pengguna

Aktor: Admin.

Prasyarat: Admin aktif dan memiliki kewenangan pengelolaan pengguna.

Hasil: Status akun diperbarui dan diaudit; transaksi/hunian tidak dihapus.

- Admin tidak boleh menonaktifkan admin terakhir; kewajiban transaksi akun nonaktif tetap dapat ditangani lewat admin.

### UC07 Kelola kos

#### SK07 Kelola kos

Aktor: Pemilik Kos.

Prasyarat: Pemilik aktif; setiap mutasi memerlukan kepemilikan objek.

Hasil: Kos lengkap diajukan untuk verifikasi; stok dihitung dari kapasitas, alokasi, dan hold; penghapusan berupa arsip.

- Formulir/foto/koordinat tidak sah: perbaiki tanpa menerbitkan kos.
- Kos ditolak dapat diperbaiki dan diajukan ulang.
- Perubahan material perlu verifikasi ulang; nonaktif tidak mengakhiri hunian.
- Tidak boleh mengurangi kapasitas di bawah alokasi/hold atau menghapus kos dengan transaksi/hunian berjalan.

### UC08 Verifikasi kos

#### SK08 Verifikasi kos

Aktor: Admin.

Prasyarat: Ada kos dengan status menunggu verifikasi.

Hasil: Disetujui menjadi terverifikasi dan langsung tayang; admin meninjau data, lokasi (koordinat), tipe kamar (harga, deposit, kapasitas), dan foto sebelum memutuskan; ditolak tetap tidak tayang dan menyimpan alasan.

- Penolakan wajib beralasan; keputusan berulang atau versi data telah berubah tidak menimpa keputusan terbaru.

### UC09 Cari dan lihat kos

#### SK09 Cari dan lihat kos

Aktor: Pengunjung, Penyewa.

Prasyarat: Akses publik; geolokasi hanya dengan izin.

Hasil: Daftar/detail hanya untuk kos terverifikasi, terlihat dan tidak diarsipkan; jarak garis lurus diberi label. Setelah login, simpan atau hapus kos pilihan; daftar Kos Tersimpan terikat akun dan bertahan setelah logout/login.

- Hasil kosong: ubah kriteria.
- Geolokasi ditolak: titik acuan; peta gagal: alamat/koordinat tetap tersedia.
- Listing tidak lagi tayang: hentikan pemesanan; rating tanpa ulasan ditampilkan belum ada ulasan.
- Simpan saat belum login: minta login, lalu simpan pilihan semula. Kos tidak lagi publik ditandai tidak tersedia.

### UC10 Kelola pemesanan

#### SK1001 Ajukan pemesanan

Aktor: Penyewa.

Prasyarat: Penyewa aktif; kos publik; tanggal tidak di masa lalu; kapasitas saat ini ada. Identitas dan nomor HP sudah terverifikasi.

Hasil: Pemesanan menunggu konfirmasi dengan tenggat pemilik; belum menahan kamar dan belum membuat tagihan.

- Kapasitas habis atau listing berubah: tolak.
- Kirim ulang request dengan idempotency key yang sama menghasilkan pemesanan yang sama.
- Profil belum lengkap: tampilkan Lengkapi akun; pengajuan belum dibuat. Riwayat seluruh status tersedia pada Pengajuan & Hunian.

#### SK1002 Tanggapi pemesanan

Aktor: Pemilik Kos.

Prasyarat: Pemesanan milik kos pemilik; masih menunggu dan belum lewat tenggat.

Hasil: Penerimaan menahan satu kapasitas dan membuat tagihan awal dalam transaksi yang sama; penolakan menyimpan alasan.

- Persetujuan bersamaan kamar terakhir: hanya satu commit berhasil.
- Tenggat lewat: kedaluwarsa; kapasitas hilang: tawarkan penolakan/tipe lain tanpa konfirmasi palsu.

#### SK1003 Batalkan pemesanan

Aktor: Penyewa.

Prasyarat: Pemesanan milik penyewa belum dibayar; status menunggu/dikonfirmasi.

Hasil: Dibatalkan setelah dipastikan tidak sukses di gateway; hold dilepas dan tagihan ditutup.

- Pembayaran sukses bersamaan: pembatalan ditolak.
- Gateway tidak pasti: pembatalan_diproses; hold tetap; jangan menampilkan batal sukses.

### UC11 Bayar tagihan

#### SK11 Bayar tagihan

Aktor: Penyewa.

Prasyarat: Tagihan milik penyewa belum lunas; tagihan awal memerlukan hold sah; tagihan bulanan memerlukan sewa berjalan.

Hasil: Sukses diverifikasi server melunasi satu tagihan; kuitansi sekali; tagihan awal membuat sewa terjadwal, hunian aktif pada tanggal mulai.

- Pending/ditutup pengguna: belum lunas, bisa lanjut token yang sama.
- Timeout buat token: rekonsiliasi order_id sebelum membuat attempt baru.
- Deny/failure/expire/cancel: attempt terminal; retry bila tagihan dan hold masih berlaku.
- Webhook palsu/duplikat/terlambat/tidak berurutan: validasi, deduplikasi dan rekonsiliasi.
- Sukses setelah hold dilepas: catat pembayaran dan kasus refund, jangan membuat alokasi ganda.

### UC12 Ajukan keluar kos

#### SK12 Ajukan keluar kos

Aktor: Penyewa.

Prasyarat: Sewa aktif; pengguna adalah penghuni terkait.

Hasil: Pengajuan keluar tersimpan; hunian, alokasi kamar, dan tagihan berjalan tetap ada sampai keluar efektif.

- Pemberitahuan kurang 30 hari: minta persetujuan pengecualian pemilik; tanpa persetujuan tidak efektif.
- Pengajuan aktif duplikat ditolak/reuse; penolakan pemilik tidak mengakhiri sewa.

### UC13 Kelola penghuni dan deposit

#### SK13 Kelola penghuni dan deposit

Aktor: Pemilik Kos.

Prasyarat: Pemilik mengelola sewa kosnya sendiri; keputusan keluar/tunggakan memiliki alasan dan bukti.

Hasil: Keputusan keluar menjadwalkan akhir; keluar fisik efektif menyelesaikan sewa; keputusan deposit dan transfer dicatat terpisah. Tidak ada deposit tidak memerlukan refund; nominal kembali nol dicatat selesai_tanpa_transfer.

- Ditolak: sewa tetap berjalan.
- Tunggakan hanya dapat diputus sesuai ambang kebijakan; tidak langsung membebaskan kamar.
- Refund deposit tidak boleh melebihi deposit; potongan wajib beralasan; keputusan belum berarti transfer berhasil.
- Deposit tidak ada: lewati pengembalian. Nominal kembali nol karena seluruh deposit dipotong secara sah: selesai_tanpa_transfer, bukan transfer uang yang dibuat-buat.

### UC14 Lihat notifikasi

#### SK14 Lihat notifikasi

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Pengguna memiliki sesi aktif; hanya notifikasi penerima sendiri.

Hasil: Daftar notifikasi ditampilkan; penandaan baca tidak mengubah transaksi asal.

- Daftar kosong; ID notifikasi orang lain ditolak; email gagal tetap menyisakan notifikasi dalam aplikasi.

### UC15 Lihat riwayat dan laporan

#### SK15 Lihat riwayat dan laporan

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Sesi aktif; lingkup data mengikuti peran dan kepemilikan.

Hasil: Riwayat/laporan benar menurut transaksi dan ledger; ekspor dengan filter dan lingkup yang sama.

- Tidak ada data: keadaan kosong.
- Ekspor data orang lain ditolak; belum dicairkan tidak ditulis sudah diterima pemilik.
- Pendapatan, deposit titipan, refund, tunggakan dan okupansi dibedakan.

### UC16 Kelola ulasan

#### SK1601 Beri ulasan

Aktor: Penyewa.

Prasyarat: Sewa milik penyewa benar-benar selesai; satu ulasan per sewa.

Hasil: Ulasan rating 1 sampai 5 tersimpan; rata-rata menghitung hanya ulasan terlihat.

- Sewa belum selesai, rating salah, atau ulasan duplikat: ditolak; tidak memengaruhi rating.

#### SK1602 Moderasi ulasan

Aktor: Admin.

Prasyarat: Admin aktif; ulasan dilaporkan/ditandai melanggar ketentuan.

Hasil: Ulasan disembunyikan/dihapus logis dengan alasan; agregasi rating mengecualikannya.

- Tanpa alasan atau versi stale: ditolak; riwayat audit tetap tersimpan.

### UC17 Kelola pengaduan

#### SK1701 Ajukan pengaduan

Aktor: Penyewa, Pemilik Kos.

Prasyarat: Pengaju merupakan pihak dalam pemesanan/transaksi terkait.

Hasil: Pengaduan diproses tersimpan dengan bukti privat; penerimaan bukan keputusan refund.

- Bukan pihak transaksi atau bukti tidak sah: ditolak.
- Unggah gagal: pengajuan belum lengkap; bersihkan berkas yatim; akses bukti privat.

#### SK1702 Tangani pengaduan

Aktor: Admin.

Prasyarat: Admin aktif; pengaduan diproses tersedia; akses bukti diaudit.

Hasil: Status diproses/selesai/ditolak sesuai hasil; klarifikasi, alasan dan tindak lanjut tersimpan.

- Bukti belum cukup: tetap diproses, minta klarifikasi.
- Ditolak wajib alasan; selesai wajib hasil; perubahan keuangan memerlukan prosedur refund terpisah.

### UC18 Verifikasi akun

#### SK1801 Verifikasi identitas

Aktor: Penyewa, Pemilik Kos.

Prasyarat: Sesi aktif; pengguna memilih Lengkapi akun melalui pengaturan atau sebelum pengajuan.

Hasil: Bukti identitas atau HP terverifikasi tersimpan; akun tetap dapat login bila belum lengkap.

- Hasil tidak sah atau layanan gagal: kembalikan kegagalan tanpa efek sukses.

#### SK1802 Verifikasi OTP

Aktor: Penyewa, Pemilik Kos.

Prasyarat: Sesi aktif; pengguna memilih Lengkapi akun melalui pengaturan atau sebelum pengajuan.

Hasil: Bukti identitas atau HP terverifikasi tersimpan; akun tetap dapat login bila belum lengkap.

- Hasil tidak sah atau layanan gagal: kembalikan kegagalan tanpa efek sukses.

### UC19 Urutkan berdasarkan jarak

#### SK19 Urutkan berdasarkan jarak

Aktor: Pengunjung, Penyewa.

Prasyarat: Dipanggil oleh use case dasar pada kondisi yang dinyatakan.

Hasil: Hasil dikembalikan ke use case dasar.

- Hasil tidak sah atau layanan gagal: kembalikan kegagalan tanpa efek sukses.


## 6 Sequence diagram (SQ)

Diagram dikelompokkan menurut UC induk; akhiran 01, 02, 03 membedakan skenario dalam use case yang sama. Judul ditempatkan pada halaman yang sama dengan gambar.

### SQ01 Daftar akun

![SQ01 Daftar akun](uml/SQ01.svg)

### SQ02 Masuk akun

![SQ02 Masuk akun](uml/SQ02.svg)

### SQ03 Keluar akun

![SQ03 Keluar akun](uml/SQ03.svg)

### SQ0401 Ubah profil

![SQ0401 Ubah profil](uml/SQ0401.svg)

### SQ0402 Ganti kata sandi

![SQ0402 Ganti kata sandi](uml/SQ0402.svg)

### SQ05 Reset kata sandi

![SQ05 Reset kata sandi](uml/SQ05.svg)

### SQ06 Kelola pengguna

![SQ06 Kelola pengguna](uml/SQ06.svg)

### SQ07 Kelola kos

![SQ07 Kelola kos](uml/SQ07.svg)

### SQ08 Verifikasi kos

![SQ08 Verifikasi kos](uml/SQ08.svg)

### SQ09 Cari dan lihat kos

![SQ09 Cari dan lihat kos](uml/SQ09.svg)

### SQ1001 Ajukan pemesanan

![SQ1001 Ajukan pemesanan](uml/SQ1001.svg)

### SQ1002 Tanggapi pemesanan

![SQ1002 Tanggapi pemesanan](uml/SQ1002.svg)

### SQ1003 Batalkan pemesanan

![SQ1003 Batalkan pemesanan](uml/SQ1003.svg)

### SQ11 Bayar tagihan

![SQ11 Bayar tagihan](uml/SQ11.svg)

### SQ12 Ajukan keluar kos

![SQ12 Ajukan keluar kos](uml/SQ12.svg)

### SQ13 Kelola penghuni dan deposit

![SQ13 Kelola penghuni dan deposit](uml/SQ13.svg)

### SQ14 Lihat notifikasi

![SQ14 Lihat notifikasi](uml/SQ14.svg)

### SQ15 Lihat riwayat dan laporan

![SQ15 Lihat riwayat dan laporan](uml/SQ15.svg)

### SQ1601 Beri ulasan

![SQ1601 Beri ulasan](uml/SQ1601.svg)

### SQ1602 Moderasi ulasan

![SQ1602 Moderasi ulasan](uml/SQ1602.svg)

### SQ1701 Ajukan pengaduan

![SQ1701 Ajukan pengaduan](uml/SQ1701.svg)

### SQ1702 Tangani pengaduan

![SQ1702 Tangani pengaduan](uml/SQ1702.svg)

### SQ1801 Verifikasi identitas

![SQ1801 Verifikasi identitas](uml/SQ1801.svg)

### SQ1802 Verifikasi OTP

![SQ1802 Verifikasi OTP](uml/SQ1802.svg)

### SQ19 Urutkan berdasarkan jarak

![SQ19 Urutkan berdasarkan jarak](uml/SQ19.svg)

## 7 Activity diagram (AD)

Diagram dikelompokkan menurut UC induk; akhiran 01, 02, 03 membedakan skenario dalam use case yang sama. Judul ditempatkan pada halaman yang sama dengan gambar.

Decision adalah belah ketupat berisi pertanyaan dengan cabang berlabel. Merge adalah belah ketupat kosong yang menggabungkan jalur alternatif dan memiliki satu panah keluar. Setiap diagram berikut memakai satu initial node dan satu activity final node. Jalur penolakan langsung menuju akhir, bukan melanjutkan tindakan yang berhasil.

### AD01 Daftar akun

![AD01 Daftar akun](uml/AD01.svg)

### AD02 Masuk akun

![AD02 Masuk akun](uml/AD02.svg)

### AD03 Keluar akun

![AD03 Keluar akun](uml/AD03.svg)

### AD0401 Ubah profil

![AD0401 Ubah profil](uml/AD0401.svg)

### AD0402 Ganti kata sandi

![AD0402 Ganti kata sandi](uml/AD0402.svg)

### AD05 Reset kata sandi

![AD05 Reset kata sandi](uml/AD05.svg)

### AD06 Kelola pengguna

![AD06 Kelola pengguna](uml/AD06.svg)

### AD07 Kelola kos

![AD07 Kelola kos](uml/AD07.svg)

### AD08 Verifikasi kos

![AD08 Verifikasi kos](uml/AD08.svg)

### AD09 Cari dan lihat kos

![AD09 Cari dan lihat kos](uml/AD09.svg)

### AD1001 Ajukan pemesanan

![AD1001 Ajukan pemesanan](uml/AD1001.svg)

### AD1002 Tanggapi pemesanan

![AD1002 Tanggapi pemesanan](uml/AD1002.svg)

### AD1003 Batalkan pemesanan

![AD1003 Batalkan pemesanan](uml/AD1003.svg)

### AD11 Bayar tagihan

![AD11 Bayar tagihan](uml/AD11.svg)

### AD12 Ajukan keluar kos

![AD12 Ajukan keluar kos](uml/AD12.svg)

### AD13 Kelola penghuni dan deposit

![AD13 Kelola penghuni dan deposit](uml/AD13.svg)

### AD14 Lihat notifikasi

![AD14 Lihat notifikasi](uml/AD14.svg)

### AD15 Lihat riwayat dan laporan

![AD15 Lihat riwayat dan laporan](uml/AD15.svg)

### AD1601 Beri ulasan

![AD1601 Beri ulasan](uml/AD1601.svg)

### AD1602 Moderasi ulasan

![AD1602 Moderasi ulasan](uml/AD1602.svg)

### AD1701 Ajukan pengaduan

![AD1701 Ajukan pengaduan](uml/AD1701.svg)

### AD1702 Tangani pengaduan

![AD1702 Tangani pengaduan](uml/AD1702.svg)

### AD1801 Verifikasi identitas

![AD1801 Verifikasi identitas](uml/AD1801.svg)

### AD1802 Verifikasi OTP

![AD1802 Verifikasi OTP](uml/AD1802.svg)

### AD19 Urutkan berdasarkan jarak

![AD19 Urutkan berdasarkan jarak](uml/AD19.svg)

## 8 Relasi antar tabel (RAT)

Satu skema lengkap berikut memuat seluruh 30 tabel bisnis, seluruh kolom dan 36 relasi foreign key dari implementasi MySQL/MariaDB Laravel. database/schema/mysql.sql berisi DDL aktual; tabel teknis migrations dikelola Laravel. ENUM ditampilkan ringkas pada diagram; pilihan nilai dan constraint lengkap tersedia dalam SQL. Kolom generated menjaga keunikan percobaan pembayaran dan pengajuan keluar yang sedang berjalan. Daftar relasi menjelaskan jumlah baris terkait: 1 berarti satu wajib; 0..1 berarti opsional; 0..* berarti nol sampai banyak. Kardinalitas anak menjadi 0..1 ketika kolom FK mempunyai UNIQUE tunggal. Kode Rxx di baris FK mengacu pemetaan FK anak ke PK induk.

![RATPAPIKOS: skema relasional fisik](uml/RATPAPIKOS.svg)

### Kamus data dan constraint

#### audit_log

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pelaku_id | BIGINT(20) UNSIGNED | FK | NULL | pengguna.id |
| aksi | TEXT | Atribut | NOT NULL | - |
| objek | TEXT | Atribut | NOT NULL | - |
| alasan | TEXT | Atribut | NULL | - |
| created_at | DATETIME | Atribut | NOT NULL | - |
#### bukti_pengaduan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pengaduan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengaduan.id |
| storage_key_privat | TEXT | Atribut | NOT NULL | - |
| jenis | TEXT | Atribut | NOT NULL | - |
| ukuran_byte | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
#### buku_besar

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| percobaan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | percobaan_pembayaran.id |
| event_key | VARCHAR(191) | Atribut | NOT NULL | - |
| akun | ENUM | Atribut | NOT NULL | - |
| debit | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| kredit | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |

UNIQUE: event_key, akun.
#### deposit

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| sewa_id | BIGINT(20) UNSIGNED | FK | NOT NULL | sewa.id |
| nominal_diterima | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |

UNIQUE: sewa_id.
#### event_pembayaran

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| percobaan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | percobaan_pembayaran.id |
| dedupe_key | VARCHAR(191) | Atribut | NOT NULL | - |
| status_gateway | TEXT | Atribut | NOT NULL | - |
| received_at | DATETIME | Atribut | NOT NULL | - |
| applied_at | DATETIME | Atribut | NULL | - |
| valid_signature | TINYINT(1) | Atribut | NOT NULL | - |

UNIQUE: dedupe_key.
#### foto_kos

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| kos_id | BIGINT(20) UNSIGNED | FK | NOT NULL | kos.id |
| tipe_kamar_id | BIGINT(20) UNSIGNED | FK | NULL | tipe_kamar.id |
| url | TEXT | Atribut | NOT NULL | - |
| urutan | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
#### kasus_refund

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| percobaan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | percobaan_pembayaran.id |
| alasan | TEXT | Atribut | NOT NULL | - |
| nominal | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| reference | VARCHAR(191) | Atribut | NULL | - |
| bukti_privat | TEXT | Atribut | NULL | - |

UNIQUE: reference.
#### kos

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pemilik_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengguna.id |
| nama | TEXT | Atribut | NOT NULL | - |
| alamat | TEXT | Atribut | NOT NULL | - |
| kecamatan | TEXT | Atribut | NOT NULL | - |
| tipe | ENUM | Atribut | NOT NULL | - |
| deskripsi | TEXT | Atribut | NOT NULL | - |
| peraturan | TEXT | Atribut | NOT NULL | - |
| kontak | TEXT | Atribut | NOT NULL | - |
| lat | DECIMAL(10,7) | Atribut | NOT NULL | - |
| lng | DECIMAL(10,7) | Atribut | NOT NULL | - |
| verifikasi | ENUM | Atribut | NOT NULL | - |
| terlihat | TINYINT(1) | Atribut | NOT NULL | - |
| alasan_verifikasi | TEXT | Atribut | NULL | - |
| versi | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| archived_at | DATETIME | Atribut | NULL | - |
| kelurahan | VARCHAR(100) | Atribut | NOT NULL | - |
| fasilitas_umum_json | TEXT | Atribut | NULL | - |
#### kuitansi

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| tagihan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | tagihan.id |
| percobaan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | percobaan_pembayaran.id |
| nomor | VARCHAR(191) | Atribut | NOT NULL | - |
| issued_at | DATETIME | Atribut | NOT NULL | - |

UNIQUE: nomor.

UNIQUE: tagihan_id.
#### notifikasi

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| penerima_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengguna.id |
| event_key | VARCHAR(191) | Atribut | NOT NULL | - |
| pesan | TEXT | Atribut | NOT NULL | - |
| tautan_objek | TEXT | Atribut | NULL | - |
| sent_at | DATETIME | Atribut | NOT NULL | - |
| read_at | DATETIME | Atribut | NULL | - |

UNIQUE: penerima_id, event_key.
#### outbox

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| event_key | VARCHAR(191) | Atribut | NOT NULL | - |
| jenis | TEXT | Atribut | NOT NULL | - |
| payload_json | TEXT | Atribut | NOT NULL | - |
| created_at | DATETIME | Atribut | NOT NULL | - |
| processed_at | DATETIME | Atribut | NULL | - |
| attempts | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |

UNIQUE: event_key.
#### pemesanan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| penyewa_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengguna.id |
| tipe_kamar_id | BIGINT(20) UNSIGNED | FK | NOT NULL | tipe_kamar.id |
| kode | VARCHAR(191) | Atribut | NOT NULL | - |
| idempotency_key | VARCHAR(191) | Atribut | NOT NULL | - |
| tanggal_mulai | DATE | Atribut | NOT NULL | - |
| harga_snapshot | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| deposit_snapshot | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| komisi_basis_poin | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| tenggat_konfirmasi | DATETIME | Atribut | NOT NULL | - |
| tenggat_bayar | DATETIME | Atribut | NULL | - |
| alasan | TEXT | Atribut | NULL | - |
| versi | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |

UNIQUE: idempotency_key.

UNIQUE: kode.
#### pencairan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pemilik_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengguna.id |
| percobaan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | percobaan_pembayaran.id |
| nominal | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| reference | VARCHAR(191) | Atribut | NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| paid_at | DATETIME | Atribut | NULL | - |
| bukti_privat | TEXT | Atribut | NULL | - |

UNIQUE: reference.
#### pengaduan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pemesanan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pemesanan.id |
| pengaju_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengguna.id |
| keterangan | TEXT | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| catatan_hasil | TEXT | Atribut | NULL | - |
| versi | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
#### pengajuan_keluar

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| sewa_id | BIGINT(20) UNSIGNED | FK | NOT NULL | sewa.id |
| tanggal_pengajuan | DATETIME | Atribut | NOT NULL | - |
| tanggal_usulan | DATE | Atribut | NOT NULL | - |
| alasan | TEXT | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| pengecualian_h30 | TINYINT(1) | Atribut | NOT NULL | - |
| tanggal_efektif | DATE | Atribut | NULL | - |
| catatan_pemilik | TEXT | Atribut | NULL | - |
| sewa_berjalan_id | BIGINT(20) UNSIGNED | Atribut | NULL | - |

UNIQUE: sewa_berjalan_id.
#### pengembalian_deposit

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| deposit_id | BIGINT(20) UNSIGNED | FK | NOT NULL | deposit.id |
| nominal_kembali | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| nominal_potongan | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| alasan_potongan | TEXT | Atribut | NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| bukti_privat | TEXT | Atribut | NULL | - |
| transferred_at | DATETIME | Atribut | NULL | - |

UNIQUE: deposit_id.
#### pengguna

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| nama | TEXT | Atribut | NOT NULL | - |
| email | VARCHAR(191) | Atribut | NOT NULL | - |
| hp | VARCHAR(191) | Atribut | NULL | - |
| password_hash | TEXT | Atribut | NOT NULL | - |
| peran | ENUM | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| nik_ciphertext | TEXT | Atribut | NULL | - |
| nik_lookup_hash | VARCHAR(191) | Atribut | NULL | - |
| created_at | DATETIME | Atribut | NOT NULL | - |
| hp_verified_at | TIMESTAMP | Atribut | NULL | - |

UNIQUE: email.

UNIQUE: hp.

UNIQUE: nik_lookup_hash.
#### pengiriman_notifikasi

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| notifikasi_id | BIGINT(20) UNSIGNED | FK | NOT NULL | notifikasi.id |
| kanal | ENUM | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| attempts | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |

UNIQUE: notifikasi_id, kanal.
#### percobaan_pembayaran

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| tagihan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | tagihan.id |
| order_id | VARCHAR(191) | Atribut | NOT NULL | - |
| idempotency_key | VARCHAR(191) | Atribut | NOT NULL | - |
| nominal | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| gateway_transaction_id | VARCHAR(191) | Atribut | NULL | - |
| snap_token | TEXT | Atribut | NULL | - |
| expires_at | DATETIME | Atribut | NOT NULL | - |
| needs_reconciliation | TINYINT(1) | Atribut | NOT NULL | - |
| tagihan_berjalan_id | BIGINT(20) UNSIGNED | Atribut | NULL | - |

UNIQUE: gateway_transaction_id.

UNIQUE: idempotency_key.

UNIQUE: order_id.

UNIQUE: tagihan_berjalan_id.
#### reservasi_kamar

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pemesanan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pemesanan.id |
| status | ENUM | Atribut | NOT NULL | - |
| expires_at | DATETIME | Atribut | NOT NULL | - |
| released_at | DATETIME | Atribut | NULL | - |

UNIQUE: pemesanan_id.
#### rincian_tagihan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| tagihan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | tagihan.id |
| jenis | ENUM | Atribut | NOT NULL | - |
| nominal | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |

UNIQUE: tagihan_id, jenis.
#### sesi

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pengguna_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengguna.id |
| token_hash | VARCHAR(191) | Atribut | NOT NULL | - |
| expires_at | DATETIME | Atribut | NOT NULL | - |
| revoked_at | DATETIME | Atribut | NULL | - |

UNIQUE: token_hash.
#### sewa

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pemesanan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pemesanan.id |
| status | ENUM | Atribut | NOT NULL | - |
| tanggal_mulai | DATE | Atribut | NOT NULL | - |
| tanggal_akhir_disepakati | DATE | Atribut | NULL | - |
| tanggal_keluar_aktual | DATE | Atribut | NULL | - |
| alasan_akhir | TEXT | Atribut | NULL | - |
| ambang_tunggakan_hari | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |

UNIQUE: pemesanan_id.
#### tagihan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pemesanan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pemesanan.id |
| sewa_id | BIGINT(20) UNSIGNED | FK | NULL | sewa.id |
| jenis | ENUM | Atribut | NOT NULL | - |
| periode | VARCHAR(191) | Atribut | NOT NULL | - |
| nominal | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| due_at | DATETIME | Atribut | NOT NULL | - |
| paid_at | DATETIME | Atribut | NULL | - |

UNIQUE: pemesanan_id, jenis, periode.
#### tindak_lanjut_pengaduan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pengaduan_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengaduan.id |
| pelaku_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengguna.id |
| catatan | TEXT | Atribut | NOT NULL | - |
| created_at | DATETIME | Atribut | NOT NULL | - |
#### tipe_kamar

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| kos_id | BIGINT(20) UNSIGNED | FK | NOT NULL | kos.id |
| nama | VARCHAR(191) | Atribut | NOT NULL | - |
| fasilitas_json | TEXT | Atribut | NOT NULL | - |
| kapasitas | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| harga_bulanan | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| deposit | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| archived_at | DATETIME | Atribut | NULL | - |

UNIQUE: kos_id, nama.
#### token_akun

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pengguna_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengguna.id |
| jenis | ENUM | Atribut | NOT NULL | - |
| token_hash | VARCHAR(191) | Atribut | NOT NULL | - |
| expires_at | DATETIME | Atribut | NOT NULL | - |
| used_at | DATETIME | Atribut | NULL | - |
| attempts | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |

UNIQUE: token_hash.
#### ulasan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| sewa_id | BIGINT(20) UNSIGNED | FK | NOT NULL | sewa.id |
| rating | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |
| teks | TEXT | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| alasan_moderasi | TEXT | Atribut | NULL | - |
| versi | BIGINT(20) UNSIGNED | Atribut | NOT NULL | - |

UNIQUE: sewa_id.
#### verifikasi_identitas

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| id | BIGINT(20) UNSIGNED | PK | NOT NULL | - |
| pengguna_id | BIGINT(20) UNSIGNED | FK | NOT NULL | pengguna.id |
| provider | TEXT | Atribut | NOT NULL | - |
| mode | ENUM | Atribut | NOT NULL | - |
| status | ENUM | Atribut | NOT NULL | - |
| reference | TEXT | Atribut | NULL | - |
| verified_at | DATETIME | Atribut | NULL | - |
#### kos_tersimpan

| Kolom | Tipe | Kunci | Nullability | Referensi |
|---|---|---|---|---|
| pengguna_id | BIGINT(20) UNSIGNED | PK/FK | NOT NULL | pengguna.id |
| kos_id | BIGINT(20) UNSIGNED | PK/FK | NOT NULL | kos.id |
| created_at | TIMESTAMP | Atribut | NOT NULL | - |
