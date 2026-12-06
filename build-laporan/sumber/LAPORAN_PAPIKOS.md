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

Registrasi dan login terpisah. Logout dan reset tetap memiliki kondisi sendiri; perubahan profil, ganti sandi, dan Tautkan Google disatukan pada tujuan pengelolaan akun setelah login. Katalog berisi 17 tujuan utama dan dua perilaku pendukung, total 19 use case. Operasi profil/sandi, pemesanan, ulasan dan pengaduan dijelaskan sebagai skenario dalam tujuan yang sama. OTP email saat login menjadi extension Login ketika fitur diaktifkan; verifikasi kontak tetap terpisah dan opsional. SQ dan AD dibuat per skenario yang memerlukan penjelasan tersendiri; UML tidak mewajibkan satu pasangan diagram untuk setiap oval. Satu UCD lengkap menyajikan seluruh use case dalam satu gambar; satu RAT lengkap memuat 30 tabel.

Teks laporan, tabel dan judul memakai Times New Roman 12 pt. Teks diagram pada SVG sumber berukuran 16 px, setara 12 pt pada skala asli. Gambar pada Word merupakan pratinjau yang dapat mengecil; PDF laporan dan SVG sumber menjadi acuan membaca diagram. Pembesaran tidak mengurangi ketajaman SVG dan PDF vektor.

## 2 Analisis kebutuhan

Kebutuhan fungsional diurutkan FR01 sampai FR49; kebutuhan non-fungsional NFR01 sampai NFR29 Nomor kebutuhan dipertahankan agar keterlacakan terhadap sumber tetap utuh. Satu FR dapat dipenuhi beberapa use case; profil/ganti sandi berada dalam Kelola profil dan sandi; reset tetap terpisah. Nomor FR tetap sama.

### Kebutuhan fungsional (FR01 sampai FR49)

### Autentikasi dan Akun (Fitur 1)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR01 | Registrasi akun | Sistem menyediakan registrasi singkat untuk Penyewa dan Pemilik Kos: nama, email unik, kata sandi dan peran, disertai CAPTCHA. Akun langsung aktif dan dapat login tanpa NIK, nomor HP, atau OTP aktivasi. | Wajib |
| FR02 | Tautkan akun Google | Pengguna dengan akun lokal aktif dapat menautkan akun Google dari Pengaturan Akun bila email Google terverifikasi sama dengan email akun. Proses memakai state dan PKCE; penautan tidak membuat akun baru, tidak mengganti email, dan satu identitas Google hanya boleh tertaut ke satu akun. Tautan yang ada dapat dipakai untuk login SSO. | Wajib |
| FR03 | Verifikasi kontak | OTP memverifikasi email atau nomor HP baru ketika pengguna mengganti kontak melalui Pengaturan Akun. OTP sekali pakai, berlaku 5 menit, memiliki batas percobaan dan jeda kirim ulang. Verifikasi kontak bersifat opsional dan terpisah dari syarat pengajuan pemesanan. | Penting |
| FR04 | Login | Pengguna masuk dengan email dan kata sandi disertai CAPTCHA. Bila OTP email diaktifkan, sesi baru dibuat hanya setelah kode 6 digit diverifikasi; kode sekali pakai, berlaku 5 menit, dengan batas percobaan dan jeda kirim ulang. Akun yang sudah menautkan Google dapat masuk melalui Google tanpa OTP; login Google tidak mendaftarkan atau menautkan akun otomatis. | Wajib |
| FR05 | Logout | Pengguna dapat keluar dari sistem dan sesi diakhiri. | Wajib |
| FR06 | Kelola profil dan kata sandi | Pengaturan akun menampilkan nama, email, HP, status verifikasi kontak, dan status tautan Google. Pengguna dapat mengubah profil dan sandi; perubahan email/HP baru berlaku setelah OTP kontak baru diverifikasi, dan perubahan email memutus tautan Google. Data NIK lama tidak ditampilkan atau diubah; peran tidak dapat diganti sendiri. Perubahan sandi mencabut sesi lama. | Wajib |
| FR07 | Kelola pengguna | Admin dapat melihat pengguna serta mengaktifkan/nonaktifkan akun dengan alasan dan audit. Penonaktifan mencabut sesi, tidak menghapus transaksi/hunian; admin terakhir tidak dapat dinonaktifkan. | Wajib |

### Pengelolaan Kos (Fitur 2)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR08 | Pendaftaran kos | Pemilik mengisi formulir data kos: nama kos, alamat lengkap, kecamatan/kelurahan, tipe (putra/putri/campur), deskripsi, peraturan kos, dan kontak. | Wajib |
| FR09 | Penentuan lokasi | Pemilik memilih lokasi kos pada peta digital atau memasukkan alamat, lalu mengonfirmasi koordinat lintang/bujur. Koordinat tersimpan digunakan untuk perhitungan jarak; kegagalan geocoding tidak boleh menghasilkan lokasi palsu. | Wajib |
| FR10 | Kelola tipe kamar dan harga | Setiap kos memiliki satu atau lebih tipe kamar berisi fasilitas, harga sewa per bulan, dan jumlah total kamar per tipe. | Wajib |
| FR11 | Unggah foto kos | Pemilik dapat mengunggah (maksimal 10 foto per kos), mengganti, dan menghapus foto kos dan kamar. Admin dapat meminta penggantian foto yang tidak layak saat proses verifikasi. | Wajib |
| FR12 | Ubah, nonaktifkan, dan hapus kos | Pemilik dapat mengubah kosnya, menonaktifkan visibilitas, atau mengarsipkan kos. Penghapusan ditolak selama ada pemesanan, hold, sewa, atau kewajiban berjalan. Riwayat tetap disimpan; perubahan material memerlukan verifikasi ulang. Nonaktif tidak menghentikan layanan penghuni. | Wajib |
| FR13 | Kelola ketersediaan kamar | Ketersediaan per tipe = kapasitas total dikurangi alokasi sewa terjadwal/aktif dan hold ditahan/direkonsiliasi. Nilai dihitung sistem, bukan diedit pemilik; kapasitas tidak boleh kurang dari alokasi + hold. Alokasi dilepas setelah keluar fisik efektif atau pembatalan terjadwal yang sah (BR26–BR32); hold dilepas setelah pembatalan/kedaluwarsa terkonfirmasi. | Wajib |
| FR14 | Verifikasi kos | Admin meninjau kos yang baru didaftarkan, lalu menyetujui (kos tayang) atau menolak disertai alasan. | Wajib |

### Pencarian dan Penelusuran Kos

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR15 | Menu telusur kos | Sistem menampilkan daftar kos yang telah tayang dan dapat ditelusuri melalui menu kategori (tipe kos, rentang harga, dan kecamatan). | Wajib |
| FR16 | Pencarian kata kunci | Penyewa dapat mencari kos berdasarkan nama kos, alamat, atau kawasan. | Wajib |
| FR17 | Filter dan pengurutan | Hasil pencarian dapat difilter (harga, tipe, fasilitas, ketersediaan) dan diurutkan (harga, terbaru, jarak, rating). | Wajib |
| FR18 | Pencarian jarak terdekat | Sistem mengurutkan berdasarkan jarak garis lurus Haversine dari koordinat pengguna dengan izin geolokasi atau titik acuan. Jarak ditampilkan dalam kilometer dengan satu desimal dan label jarak garis lurus; Leaflet/OpenStreetMap menyediakan tampilan peta, bukan API kalkulasi jarak otomatis. Jika izin ditolak, pengguna dapat memilih titik acuan. | Wajib |
| FR19 | Detail kos | Sistem menampilkan detail kos: foto, fasilitas, harga, peraturan, lokasi pada peta Leaflet/OpenStreetMap, ketersediaan kamar, kontak pemilik, serta rata-rata rating dan jumlah ulasan. Setelah login, pengguna dapat menyimpan/menghapus kos pilihan dan melihat Kos Tersimpan; pilihan disimpan per akun di database dan tetap ada setelah logout/login. | Wajib |

### Pemesanan dan Konfirmasi Ketersediaan (Fitur 3)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR20 | Pengajuan pemesanan | Penyewa aktif yang login memilih tipe kamar dan tanggal mulai tidak di masa lalu, lalu mengajukan untuk kos yang masih tayang dan memiliki kapasitas saat ini. Tidak ada syarat KTP, NIK, atau verifikasi HP. Pengajuan idempoten berstatus menunggu_konfirmasi; belum membuat tagihan atau menahan kamar. Harga, deposit, komisi, dan kebijakan disalin sebagai snapshot. | Wajib |
| FR21 | Konfirmasi ketersediaan | Pemilik kos terkait menerima/menolak pengajuan sebelum tenggat konfirmasi. Penerimaan mengecek ulang dan mengunci kapasitas agar persetujuan bersamaan tidak overbooking; penolakan menyimpan alasan. Lewat tenggat: kedaluwarsa otomatis melalui proses internal. | Wajib |
| FR22 | Status pemesanan | Status pemesanan: menunggu_konfirmasi, dikonfirmasi, pembatalan_diproses, ditolak, dibatalkan, kedaluwarsa, terbayar. Status sewa dipisahkan: terjadwal, aktif, selesai, dibatalkan. Status pengajuan keluar, tagihan, dan pembayaran disimpan terpisah; tidak ditumpuk pada satu kolom. | Wajib |
| FR23 | Pembatalan pemesanan | Sebelum bayar, penyewa membatalkan pemesanan miliknya secara gratis; attempt berjalan direkonsiliasi sebelum hold dilepas. Hasil ambigu tetap diproses, sukses bersamaan tidak diklaim batal. Setelah bayar, hanya sewa terjadwal sebelum tanggal mulai yang dapat dibatalkan melalui pratinjau/modal dan biaya berdasarkan snapshot (BR26–BR32), deposit penuh dan kasus refund untuk operator. | Wajib |
| FR24 | Penahanan kamar | Konfirmasi pemilik membuat satu hold kapasitas hingga tenggat pembayaran, secara atomik bersama tagihan awal dan status dikonfirmasi. Hold berubah menjadi alokasi saat pembayaran awal sukses. Pelepasan sebelum bayar menunggu kepastian unpaid; pembatalan terjadwal setelah bayar melepas reservasi dan alokasi dalam satu transaksi (BR31). Hold direkonsiliasi tetap dihitung dalam stok. | Wajib |

### Pembayaran dan Konfirmasi Penempatan (Fitur 4)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR25 | Tagihan awal | Setelah konfirmasi sah, sistem membuat satu tagihan awal berisi sewa bulan pertama dan deposit bila ada, berikut rincian dan batas pembayaran, dalam transaksi yang sama dengan hold. Nominal bersumber snapshot server; deposit hanya pada tagihan awal. | Wajib |
| FR26 | Pembayaran melalui web | Penyewa membuka tagihan dan klik Bayar. Server memvalidasi kepemilikan, nominal, status dan alokasi; membuat/menggunakan percobaan pembayaran dengan order_id unik lalu meminta token Snap Midtrans. Pengguna memilih metode pada Snap. Attempt aktif digunakan kembali; timeout direkonsiliasi sebelum retry baru. | Wajib |
| FR27 | Konfirmasi pembayaran | Konfirmasi dilakukan server lewat webhook tervalidasi dan/atau rekonsiliasi status Midtrans. Event dideduplikasi; nominal/order_id harus cocok; callback browser tidak melunasi tagihan. Pending belum lunas; status terminal gagal dapat dicoba ulang jika tagihan masih eligible. Refund/reversal dicatat sebagai koreksi terpisah. | Wajib |
| FR28 | Konfirmasi penempatan | Pembayaran awal terkonfirmasi melunasi tagihan dan mengubah hold menjadi satu alokasi sewa. Bila tanggal mulai belum tiba, sewa terjadwal; menjadi aktif pada tanggal mulai, tanpa menambah alokasi lagi. Pembayaran bulanan tidak membuat penghuni atau alokasi baru. Sukses setelah hold dilepas masuk penanganan refund tanpa overbooking. | Wajib |
| FR29 | Tagihan bulanan berulang | Penjadwal internal membuat satu tagihan bulanan unik per sewa dan periode selama sewa berjalan hingga akhir efektif. Percobaan pembayaran Midtrans dibuat ketika penyewa memilih Bayar, bukan otomatis untuk semua bulan. Deposit tidak ditagih ulang; tidak ada auto-debit tanpa persetujuan/integrasi khusus. | Wajib |
| FR30 | Bukti pembayaran | Setiap tagihan yang lunas menghasilkan satu kuitansi digital yang dapat dilihat/diunduh pemilik hak akses. Webhook ulang dan pembayaran bulanan tidak menggandakan kuitansi untuk tagihan yang sama. | Wajib |
| FR31 | Komisi dan pencairan dana pemilik | Setiap pembayaran sewa sukses dicatat pada ledger dengan komisi berdasarkan snapshot persentase sewa, tanpa komisi atas deposit. Deposit dicatat sebagai titipan terpisah. Hak pendapatan pemilik dan status pencairan menunggu/diproses/berhasil/gagal dibedakan; penerimaan Midtrans tidak otomatis berarti dana sudah diteruskan. Pencairan dilakukan operator secara manual dan dicatat dengan bukti; sewa terjadwal yang belum mulai tidak dapat dicairkan, sedangkan sewa aktif/selesai dapat dicairkan. Integrasi disbursement otomatis belum tersedia dan belum diverifikasi dengan penyedia nyata. | Penting |
| FR32 | Pengajuan keluar kos | Penyewa pada sewa aktif mengajukan tanggal keluar dengan pemberitahuan H-30 atau meminta pengecualian yang diputus terpisah oleh pemilik. Pengajuan menunggu dapat ditarik penyewa terkait (BR33). Persetujuan menjadwalkan akhir tanpa melepas kamar. Sewa selesai setelah tanggal efektif dan keluar fisik; periode tagihan pada/setelah akhir dihentikan, utang lama ditampilkan dan tetap tercatat. | Wajib |
| FR33 | Pengembalian deposit | Setelah keluar efektif, pemilik mencatat keputusan deposit: nominal kembali + potongan = deposit diterima; potongan wajib alasan. Pengembalian positif berstatus menunggu_transfer; dana baru disebut dikembalikan setelah bukti transfer/hasil nyata tercatat. Tanpa deposit proses dilewati; nominal kembali nol dicatat selesai_tanpa_transfer. Pengembalian deposit berbeda dari refund transaksi gateway. | Penting |
| FR34 | Penanganan tunggakan | Tagihan lewat jatuh tempo yang belum lunas menghasilkan status tunggakan pada laporan dan peringatan bertingkat. Pemutusan sewa hanya oleh pemilik setelah ambang kebijakan yang disepakati; keputusan menjadwalkan akhir, tidak langsung melepas hunian yang masih ditempati. Pelunasan memperbarui tunggakan tanpa membuat sewa baru. | Penting |

### Notifikasi Keberlanjutan (Fitur 5)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR35 | Notifikasi pemesanan | Pemilik menerima notifikasi pemesanan baru, dan Penyewa menerima notifikasi hasil konfirmasi ketersediaan. | Wajib |
| FR36 | Pengingat jatuh tempo | Sistem mengirim pengingat pembayaran sebelum jatuh tempo (misalnya H-3, H-1, dan hari H) serta pemberitahuan keterlambatan. | Wajib |
| FR37 | Notifikasi pembayaran | Penyewa dan Pemilik menerima notifikasi ketika pembayaran diterima, gagal, atau menunggu konfirmasi. | Wajib |
| FR38 | Notifikasi keberlanjutan sewa | Sistem memberi tahu pengajuan/penarikan/keputusan keluar, akhir sewa dan pembatalan terjadwal dengan nominal serta status refund faktual. Link menuju tab dashboard sesuai peran; event key per penerima mencegah duplikasi saat replay. Pengingat baru tidak dikirim untuk sewa selesai/dibatalkan; utang lama tetap tercatat. | Wajib |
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
| NFR09 | Privasi | Data pribadi pengguna (nomor HP, alamat, data identitas lama) hanya ditampilkan kepada pihak yang berkepentingan dalam transaksi. | Selaras dengan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi |
| NFR10 | Privasi | Data kontak dan data identitas lama tidak ditampilkan kepada pengguna lain. Kolom NIK lama dipertahankan untuk keamanan data, disimpan terenkripsi, dan tidak dipakai untuk registrasi atau pengajuan baru. | Enkripsi data NIK lama pada basis data; akses terbatas |
| NFR11 | Keamanan | Kunci API dan kredensial layanan eksternal disimpan di sisi server dan tidak ditampilkan pada kode sisi klien. | Konfigurasi server / variabel lingkungan |
| NFR12 | Keamanan | Webhook Midtrans diverifikasi signature, order_id, nominal dan status; event berulang/tidak berurutan tidak menghasilkan efek keuangan ganda. | Signature SHA512; deduplikasi; rekonsiliasi GET Status |
| NFR13 | Keandalan | Timeout layanan eksternal tidak ditafsirkan sebagai sukses/gagal pasti. Attempt pembayaran berstatus tidak_pasti direkonsiliasi; kegagalan Google atau pengiriman OTP email tidak membuat sesi, tidak menandai kontak terverifikasi, dan tidak mengizinkan penautan. | Retry terbatas, backoff dan penanganan hasil ambigu |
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
| NFR28 | Keandalan | Apabila kredensial Google atau pengiriman email OTP belum tersedia, sistem tetap dapat didemonstrasikan dengan fitur terkait nonaktif atau driver log tanpa mengganggu alur lain. | Konfigurasi server; `AUTH_EMAIL_OTP_ENABLED` dan kredensial Google opsional; driver OTP log untuk pengujian |
| NFR29 | Keuangan | Sewa, komisi, deposit, refund dan pencairan dicatat terpisah; entri koreksi tidak menimpa penerimaan sebelumnya. | Rupiah integer; pembulatan konsisten; ledger seimbang; payout berdasarkan bukti |


## 3 Aktor dan batas sistem

| Aktor | Tanggung jawab |
|---|---|
| Pengunjung | Registrasi, reset sandi, dan pencarian publik. |
| Penyewa | Login dan layanan akun, mencari kos, memesan, membayar, mengajukan keluar, memberi ulasan dan pengaduan. |
| Pemilik Kos | Login dan layanan akun, mengelola kos, menanggapi pesanan, penghuni dan deposit, laporan dan pengaduan. |
| Admin | Login dan layanan akun, mengelola pengguna, verifikasi kos, moderasi, penanganan pengaduan dan laporan. |
| Google | Penyedia identitas eksternal untuk login SSO akun yang sudah tertaut; tidak mendaftarkan akun baru. |
| Midtrans | Sistem eksternal yang berinteraksi pada pembayaran. |

Hak layanan bersama dinyatakan melalui asosiasi langsung Penyewa, Pemilik Kos dan Admin. Pengunjung adalah peran sebelum autentikasi; Penyewa dan Pemilik Kos adalah peran bisnis, sehingga tidak perlu generalisasi yang hanya menyatakan status login. Admin tidak diregistrasikan lewat formulir publik.

UCD menyajikan sudut pandang layanan bisnis. Google, gateway email OTP, layanan pesan, peta Leaflet/OpenStreetMap, dan penyimpanan media tampil sebagai partisipan eksternal pada SQ/AD yang relevan. Penjadwal dan worker tetap berada di dalam sistem, bukan aktor manusia. Aktor manusia dibagi di kiri dan kanan batas sistem; Midtrans berada di kanan.

## 4 Aturan bisnis, status, dan integritas

### Aturan bisnis yang menjadi acuan seluruh model

| Aturan | Ketentuan |
|---|---|
| BR01 | Akun publik hanya Penyewa/Pemilik; email unik. Registrasi singkat (nama, email, sandi, peran, CAPTCHA) langsung aktif untuk login dan menyimpan kos; tidak ada OTP aktivasi, NIK, atau HP wajib. Verifikasi email/HP bersifat opsional dan terpisah; NIK lama dipertahankan untuk keamanan data, bukan syarat. Tautan Google opsional, tidak membuat akun baru, dan hanya untuk akun dengan email terverifikasi yang sama. |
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
| BR22 | Payout pemilik bukan konsekuensi otomatis settlement dan tidak dilakukan otomatis oleh sistem. Operator mencatat transfer manual beserta referensi dan bukti. Payout hanya untuk sewa aktif atau selesai; sewa terjadwal yang belum mulai tidak dapat dicairkan. Pada sewa dibatalkan, hanya biaya batal yang dapat dicairkan bila alokasi pembatalan sudah diposting dan refund penyewa terkait berhasil, atau pembatalan tidak memerlukan refund. Deposit tetap titipan. Integrasi disbursement otomatis belum tersedia dan belum diverifikasi dengan penyedia nyata. |
| BR23 | Satu ulasan per sewa selesai. Rating 1 sampai 5; jumlah dan rerata hanya ulasan terlihat. Moderasi menyimpan alasan dan tidak menghilangkan audit. |
| BR24 | Pengaduan hanya pihak transaksi; bukti privat; keputusan beralasan dan versi diperiksa. Refund gateway, pengembalian deposit dan penyelesaian pengaduan merupakan proses berbeda. |
| BR25 | Event bisnis dan outbox disimpan satu transaksi; notifikasi setelah commit. Unique penerima/event mencegah ganda di aplikasi. Pengiriman kanal dapat minimal sekali; tepat sekali di provider tidak dijanjikan tanpa dukungan provider. |
| BR26 | Penyewa pemilik pemesanan dapat membatalkan sewa terjadwal yang sudah dibayar hanya sebelum tanggal mulai menurut Asia/Jakarta, sampai akhir H-1. Pada/setelah tanggal mulai atau ketika sewa aktif, pembatalan ditolak; gunakan pengajuan keluar. Pemeriksaan kelayakan mendahului masa tenang. |
| BR27 | Pembatalan terjadwal dalam masa tenang sejak tagihan awal `paid_at` bebas biaya, termasuk tepat pada batas durasi. Durasi adalah parameter `scheduled_cancellation.cooling_off_hours` (default usulan 48 jam), dihitung sebagai waktu berlalu; bukan dua tanggal kalender. |
| BR28 | Di luar masa tenang, biaya = sewa pertama (`harga_snapshot`) × basis poin / 10000, dibulatkan half-up ke rupiah dengan aritmetika integer. Tingkat mengikuti parameter `scheduled_cancellation.tiers`: contoh default H ≥ 7 gratis, H-3–H-6 1000 bps (10%), H-1–H-2 2500 bps (25%). H dihitung dari selisih tanggal kalender Asia/Jakarta. Nilai default bukan keputusan tarif final tim. |
| BR29 | Pembatalan terjadwal mengembalikan deposit penuh. Total kembali = sewa pertama − biaya batal + deposit; deposit tidak menjadi dasar biaya batal. Deposit termasuk dalam satu kasus refund pembatalan, bukan pengembalian deposit keluar fisik terpisah. |
| BR30 | Kebijakan pembatalan beserta versinya disimpan dalam `pemesanan.kebijakan_pembatalan_snapshot` saat pengajuan. Perubahan konfigurasi tidak mengubah snapshot lama. Pemesanan lama tanpa snapshot memakai konfigurasi saat pembatalan; kebijakan dan hasil kemudian dibekukan dalam snapshot. `commission_on_fee` default usulan false; bila diaktifkan, komisi dihitung dari biaya batal dan dialokasikan ke akun komisi pada ledger pembatalan. |
| BR31 | Pembatalan berbayar mengunci tipe kamar → pemesanan → data turunan dan menghitung ulang biaya. Satu transaksi mengubah pemesanan/sewa menjadi dibatalkan, melepas reservasi, menyimpan snapshot hasil, audit, outbox dan satu kasus refund `ditinjau` bila nominal kembali positif; transaksi yang sama memposting alokasi pembatalan sehingga saldo `utang_pemilik`, `komisi`, dan `deposit_titipan` sesuai nominal yang dipertahankan, `refund_dibayar` dicatat sebesar total kembali, dan selisih masuk `koreksi`. Kapasitas kembali karena hanya sewa terjadwal/aktif dihitung. Replay tidak menggandakan efek. Scheduler membaca ulang status di bawah lock yang sama; sewa dibatalkan tidak boleh diaktifkan atau ditagih lagi. |
| BR32 | UI menampilkan tingkat, biaya, pengembalian sewa, deposit penuh dan total melalui pratinjau server sebelum konfirmasi modal. Membuka/menutup modal tidak membatalkan. Token pratinjau dikirim saat konfirmasi berbayar; jalur sebelum bayar tidak memerlukan token. Bila token berubah, tampilkan pratinjau baru dan minta konfirmasi ulang. Kasus refund belum berarti dana terkirim; operator mencatat keputusan, referensi, dan bukti transfer nyata. Refund sebagian dihitung dan dialokasikan saat pembatalan; dukungan refund per metode Midtrans dan integrasi disbursement otomatis belum diverifikasi. Payout atas biaya batal mengikuti BR22. |
| BR33 | Permintaan pengecualian H-30 penyewa (`pengecualian_diminta`) berbeda dari persetujuan pemilik (`pengecualian_h30`); pemilik tetap memberi keputusan dan alasan. Penyewa hanya dapat menarik pengajuan keluar miliknya yang masih menunggu pada sewa aktif, menggunakan ID pengajuan yang tepat. Penarikan mengubah status menjadi ditarik, mengaudit dan memberi notifikasi pemilik sekali; sewa, tanggal akhir dan tagihan tidak diubah. |

Parameter final yang belum diberikan;tarif komisi, jumlah deposit, batas konfirmasi, batas bayar, ambang tunggakan, batas retry dan kebijakan potongan;dibuat dapat dikonfigurasi. Angka 5% dan 24 jam pada prototipe adalah contoh, bukan keputusan baru. Semua perubahan parameter memiliki versi dan berlaku terhadap snapshot baru. Usulan teknis hari terakhir bulan dan pembulatan half-up dicatat agar pengujian dapat deterministik.

Parameter pembatalan pada `config/papikos.php` berikut adalah default usulan untuk pengujian dan dapat disepakati ulang tim. Persentase ditulis sebagai basis poin; 10000 bps setara 100%.

| Parameter konfigurasi / environment | Default usulan | Arti |
|---|---|---|
| `scheduled_cancellation.version` | 1 | Versi kebijakan dalam snapshot. |
| `scheduled_cancellation.cooling_off_hours` / `PAPIKOS_CANCELLATION_COOLING_OFF_HOURS` | 48 jam | Gratis sampai tepat batas durasi sejak `paid_at`. |
| `scheduled_cancellation.tiers[0].min_days` / `PAPIKOS_CANCELLATION_FREE_MIN_DAYS` | 7 hari | Batas bawah tingkat gratis; `fee_bps` tingkat ini 0. |
| `scheduled_cancellation.tiers[1].min_days` / `PAPIKOS_CANCELLATION_MID_MIN_DAYS` | 3 hari | Batas bawah tingkat menengah. |
| `scheduled_cancellation.tiers[1].fee_bps` / `PAPIKOS_CANCELLATION_MID_FEE_BPS` | 1000 bps (10%) | Biaya tingkat menengah terhadap sewa pertama. |
| `scheduled_cancellation.tiers[2].min_days` | 1 hari | Cakupan H-1 wajib; batas eligibility, bukan opsi environment. |
| `scheduled_cancellation.tiers[2].fee_bps` / `PAPIKOS_CANCELLATION_LATE_FEE_BPS` | 2500 bps (25%) | Biaya tingkat dekat tanggal mulai. |
| `scheduled_cancellation.commission_on_fee` / `PAPIKOS_CANCELLATION_COMMISSION_ON_FEE` | false | Tanpa komisi atas biaya batal; bila diaktifkan, komisi dialokasikan ke ledger. |

Parameter tenggat lain tetap `confirmation_hours` (default 24 jam), `payment_hours` (default 24 jam), dan `arrears_days` (default 30 hari). H-30 pengajuan keluar adalah aturan berjalan yang masih memakai nilai 30 dalam `LeaseService`, belum parameter konfigurasi; jangan disamakan dengan `arrears_days`. Perubahan batas pemberitahuan keluar memerlukan keputusan tim dan implementasi tersendiri.

### Model status dan transisi

| Objek | Status | Transisi penting / kondisi |
|---|---|---|
| Akun | tertunda (data lama), aktif, nonaktif | Registrasi baru langsung aktif; status tertunda tidak dibuat oleh alur registrasi baru; admin mengubah aktif/nonaktif; nonaktif mencabut sesi. |
| Verifikasi kos | draft, menunggu, terverifikasi, ditolak | Draft/perbaikan  ke  menunggu  ke  terverifikasi/ditolak; visibilitas dan arsip terpisah. |
| Pemesanan | menunggu_konfirmasi, dikonfirmasi, pembatalan_diproses, ditolak, dibatalkan, kedaluwarsa, terbayar | Menunggu → dikonfirmasi dengan hold+tagihan; dikonfirmasi → terbayar setelah pelunasan awal. Sebelum bayar → dibatalkan setelah kepastian unpaid; terbayar → dibatalkan hanya melalui BR26–BR32. |
| Hold | ditahan, direkonsiliasi, dikonversi, dilepas | Ditahan/direkonsiliasi memakan kapasitas; dikonversi membentuk satu alokasi. Pelepasan sebelum bayar menunggu kepastian unpaid; pembatalan terjadwal juga mengubah reservasi dikonversi → dilepas. |
| Sewa | terjadwal, aktif, selesai, dibatalkan | Terjadwal → aktif pada tanggal mulai; terjadwal → dibatalkan sebelum tanggal mulai melalui BR26–BR32; aktif → selesai setelah akhir efektif+keluar fisik. Dibatalkan tidak dihitung sebagai alokasi dan tidak memenuhi syarat ulasan sewa selesai. Tidak ada transisi aktif → dibatalkan. |
| Tagihan | belum_lunas, lunas, ditutup, dipersengketakan | Attempt gagal tidak otomatis menutup tagihan bulanan. Refund/reversal memberi status sengketa/koreksi sesuai jenis kasus dan utang baru yang benar. |
| Attempt | dibuat, tidak_pasti, pending, settlement, capture, deny, cancel, expire, failure, refund, partial_refund, chargeback, partial_chargeback | Dibuat mendahului gateway; tidak_pasti memerlukan rekonsiliasi; hanya sukses sah melunasi; koreksi tidak menghapus penerimaan sebelumnya. |
| Pengajuan keluar | menunggu, disetujui, ditolak, ditarik | Menunggu → disetujui/ditolak oleh pemilik atau → ditarik oleh penyewa terkait pada sewa aktif. Replay penarikan ID yang sama tidak mengubah pengajuan lain. Disetujui menyimpan tanggal efektif; kamar belum dilepas. |
| Kasus refund pembatalan | ditinjau, disetujui, diproses, berhasil, gagal, ditolak | Modul hunian membuat ditinjau dan memposting alokasi pembatalan; status operator mencatat keputusan dan hasil transfer nyata. Alokasi refund sebagian dihitung saat pembatalan. Keputusan belum berarti dana terkirim. |
| Deposit kembali | menunggu_transfer, diproses, berhasil, gagal, selesai_tanpa_transfer | Nominal positif: keputusan  ke  menunggu_transfer; bukti transfer  ke  berhasil. Nominal kembali nol: selesai_tanpa_transfer dengan alasan faktual. |
| Pencairan | menunggu, diproses, berhasil, gagal | Memerlukan operator dan bukti transfer aktual, terpisah dari payment gateway; hanya sewa aktif/selesai atau biaya batal dengan syarat BR22. |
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

Sebelum pembayaran, pembatalan tanpa attempt berjalan langsung membatalkan, menutup tagihan belum lunas bila ada dan melepas hold. Bila ada attempt dibuat/tidak_pasti/pending, server memblokir checkout baru dan masuk pembatalan_diproses. Server memeriksa/menutup gateway sesuai status. Tidak ada transaksi database yang dibiarkan terbuka sepanjang panggilan jaringan: perubahan sementara dipersistenkan, hasil jaringan kemudian diaplikasikan pada transaksi baru dengan pemeriksaan versi. Gateway sukses bersamaan menang atas permintaan pembatalan sebelum bayar; klien harus memuat ulang status dan tidak menganggap permintaan itu sukses. Timeout/hasil ambigu tetap mempertahankan kapasitas dalam direkonsiliasi dan mengantre pemeriksaan. Hanya kepastian tidak dibayar memungkinkan penutupan tagihan dan pelepasan hold. Scheduler membaca ulang status, tenggat dan attempt di bawah lock agar kandidat lama tidak menimpa keputusan baru. [Cancel](https://docs.midtrans.com/reference/cancel-transaction) dan [Expire](https://docs.midtrans.com/reference/expire-transaction) digunakan sesuai status dan dukungan metode.

Setelah pembayaran, jalur pembatalan terjadwal terpisah mengikuti BR26–BR32. Pratinjau `GET /api/bookings/{id}/cancel-preview` membaca data tanpa perubahan bisnis. UI mengonfirmasi melalui `POST /api/bookings/{id}/cancel` dengan `quoteToken`; server menghitung ulang di bawah lock. Jika token yang dikirim tidak cocok, tidak ada pembatalan dan pengguna harus mengonfirmasi pratinjau terbaru. Tagihan awal tetap lunas, deposit tidak dipotong, dan hasil pembatalan disimpan untuk riwayat penyewa/pemilik. Ini bukan panggilan refund gateway otomatis.

Pembatalan terjadwal memposting alokasi di ledger dalam transaksi yang sama: saldo `utang_pemilik`, `komisi`, dan `deposit_titipan` disesuaikan ke nominal yang dipertahankan, `refund_dibayar` dicatat sebesar total kembali, dan selisihnya masuk `koreksi`. Bila sebagian hak pemilik sudah dicairkan, kelebihan dicatat sebagai recovery/koreksi, bukan dihapus. Kasus refund `ditinjau` dibuat bila total kembali positif; operator mencatat keputusan, referensi, dan bukti transfer nyata. Payout atas biaya batal hanya dapat dicatat setelah alokasi pembatalan ada dan refund penyewa berhasil (atau tidak ada refund). Dukungan refund per metode Midtrans dan integrasi disbursement otomatis belum diverifikasi dengan penyedia nyata. Tunggakan terhadap deposit juga belum diputuskan: pemilik melihat daftar/total tunggakan dan audit menyimpan snapshot; keluar fisik tidak menghapus utang atau memotong deposit otomatis.

Pembayaran terlambat tidak diselesaikan dengan mengubah data menjadi seolah-olah tidak ada dana. Kasus mencatat nominal, attempt, alasan, keputusan, reference, hasil dan audit. Refund ditinjau oleh operator/admin yang berwenang; kemampuan refund bergantung metode dan fasilitas akun merchant. Keputusan belum sama dengan berhasil transfer.

#### Contoh rekonsiliasi keuangan

Contoh rancangan menggunakan sewa Rp1.000.000, deposit Rp500.000 dan komisi ilustratif 5%. Tagihan awal Rp1.500.000, komisi sewa Rp50.000, hak sewa pemilik Rp950.000 dan titipan deposit Rp500.000. Ledger mencatat debit kas gateway Rp1.500.000 dan kredit tiga akun tersebut yang jumlahnya sama. Pembayaran bulan berikutnya Rp1.000.000 tanpa deposit baru. Pencairan Rp950.000 baru berstatus berhasil setelah bukti faktual. Besaran 5% hanya ilustrasi hitung; konfigurasi final mengikuti keputusan proyek.


### Alur akun dan kos pilihan

Registrasi meminta nama, email, sandi, peran, dan CAPTCHA; akun langsung aktif tanpa NIK, HP, atau OTP aktivasi. Login memakai email dan sandi; bila OTP email diaktifkan, sesi baru dibuat setelah kode 6 digit diverifikasi. Akun yang sudah menautkan Google dapat masuk melalui Google tanpa OTP, sedangkan akun belum tertaut tidak didaftarkan atau ditautkan otomatis. Penautan Google dilakukan dari Pengaturan Akun dengan email Google terverifikasi yang sama, memakai state dan PKCE. Perubahan email/HP diverifikasi terpisah melalui OTP kontak dan tidak menjadi syarat pemesanan. Kos Tersimpan disimpan per akun pada database dan tetap ada setelah logout/login; Dashboard Pengajuan & Hunian menampilkan seluruh pengajuan dan statusnya.

## 5 Use case diagram dan spesifikasi

UCD memakai maksimal dua oval per baris. Asosiasi aktor berupa satu segmen langsung ke oval; tidak memakai jalur siku atau bus bersama. Diagram lengkap memuat 19 use case. 

![UCDPAPIKOS: Use Case Diagram](uml/UCDPAPIKOS.svg)

| ID | Tujuan | Aktor utama | Kebutuhan | SQ | AD |
|---|---|---|---|---|---|
| UC01 | Registrasi akun | Pengunjung | FR01 | SQ01 | AD01 |
| UC02 | Login | Penyewa, Pemilik Kos, Admin | FR04 | SQ02 | AD02 |
| UC03 | Logout | Penyewa, Pemilik Kos, Admin | FR05 | SQ03 | AD03 |
| UC04 | Kelola profil dan sandi | Penyewa, Pemilik Kos, Admin | FR06, FR02, FR03 | SQ0401, SQ0402, SQ1801 | AD0401, AD0402, AD1801 |
| UC05 | Reset kata sandi | Pengunjung | FR06 | SQ05 | AD05 |
| UC06 | Kelola pengguna | Admin | FR07 | SQ06 | AD06 |
| UC07 | Kelola kos | Pemilik Kos | FR08, FR09, FR10, FR11, FR12, FR13 | SQ07 | AD07 |
| UC08 | Verifikasi kos | Admin | FR14 | SQ08 | AD08 |
| UC09 | Cari dan lihat kos | Pengunjung, Penyewa | FR15, FR16, FR17, FR18, FR19, FR46 | SQ09 | AD09 |
| UC10 | Kelola pemesanan | Penyewa, Pemilik Kos | FR20, FR21, FR22, FR23, FR24, FR25, FR35 | SQ1001, SQ1002, SQ1003 | AD1001, AD1002, AD1003 |
| UC11 | Bayar tagihan | Penyewa | FR26, FR27, FR28, FR29, FR30, FR31, FR37 | SQ11 | AD11 |
| UC12 | Ajukan dan tarik pengajuan keluar kos | Penyewa | FR32, FR38 | SQ12 | AD12 |
| UC13 | Kelola penghuni dan deposit | Pemilik Kos | FR13, FR32, FR33, FR34, FR38 | SQ13 | AD13 |
| UC14 | Lihat notifikasi | Penyewa, Pemilik Kos, Admin | FR35, FR36, FR37, FR38, FR39 | SQ14 | AD14 |
| UC15 | Lihat riwayat dan laporan | Penyewa, Pemilik Kos, Admin | FR31, FR40, FR41, FR42, FR43, FR44 | SQ15 | AD15 |
| UC16 | Kelola ulasan | Penyewa, Admin | FR45, FR46, FR47 | SQ1601, SQ1602 | AD1601, AD1602 |
| UC17 | Kelola pengaduan | Penyewa, Pemilik Kos, Admin | FR48, FR49 | SQ1701, SQ1702 | AD1701, AD1702 |
| UC18 | Verifikasi OTP login | Penyewa, Pemilik Kos, Admin | FR04 | SQ1802 | AD1802 |
| UC19 | Urutkan berdasarkan jarak | Pengunjung, Penyewa | FR18 | SQ19 | AD19 |

| Relasi | Arah | Makna |
|---|---|---|
| extend | UC18 ke UC02 saat OTP email aktif | OTP email menjadi faktor kedua untuk login kata sandi; sesi baru hanya dibuat setelah kode diverifikasi. Login Google yang sudah tertaut tidak memakai OTP. |
| extend | UC05 ke UC02 | Reset disisipkan pada extension point pemulihan akses ketika pengguna memilih Lupa sandi. |
| extend | UC19 ke UC09 | Urutkan berdasarkan jarak disisipkan pada extension point pengurutan hasil jika opsi jarak dipilih. |

Tautkan Google bukan use case tersendiri; skenario berjalan dari Pengaturan Akun dan dijelaskan sebagai bagian UC04 (SK1801, SQ1801, AD1801). Verifikasi kontak email/HP juga berjalan dari UC04 dan terpisah dari pemesanan.

### UC01 Registrasi akun

#### SK01 Daftar akun

Aktor: Pengunjung.

Prasyarat: Belum memiliki akun; peran yang dipilih hanya Penyewa atau Pemilik Kos.

Alur: Isi nama, email, kata sandi, peran, dan CAPTCHA; server memeriksa format serta keunikan email.

Hasil: Akun aktif dan dapat langsung login serta menyimpan kos; tidak ada NIK, HP, OTP aktivasi, atau pembuatan akun melalui Google.

- CAPTCHA salah, format tidak valid, atau email sudah dipakai: tampilkan kesalahan dan jangan membuat akun.

### UC02 Login

#### SK02 Masuk akun

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Memiliki akun aktif.

Alur: Masukkan email, kata sandi, dan CAPTCHA. Bila OTP email diaktifkan, server mengirim kode 6 digit ke email akun dan belum membuat sesi; kode diverifikasi sekali pakai dalam 5 menit dengan batas 5 percobaan dan jeda kirim ulang 60 detik. Tombol Google hanya berhasil untuk akun yang sudah tertaut dan memakai email Google terverifikasi yang sama.

Hasil: Sesi baru dibuat hanya setelah kredensial valid dan, bila diaktifkan, kode OTP benar; login Google tidak memakai OTP.

- Kredensial salah, akun nonaktif, percobaan login terkunci, atau kode salah/kedaluwarsa: tidak ada sesi baru.
- Email OTP gagal dikirim: tidak ada sesi; tantangan dapat dikirim ulang setelah jeda.
- Google membawa email berbeda, akun belum tertaut, atau state/PKCE tidak valid: masuk ditolak; tidak ada pendaftaran atau penautan otomatis.

### UC03 Logout

#### SK03 Keluar akun

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Ada sesi atau cookie sebelumnya.

Hasil: Sesi dicabut; cookie dihapus; permintaan terlindungi berikutnya ditolak.

- Sesi sudah habis: operasi tetap aman dan hasilnya tetap keluar.

### UC04 Kelola profil dan sandi

#### SK0401 Ubah profil

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Sesi aktif; pengguna membuka Pengaturan Akun.

Alur: Ubah nama, email, atau HP. Perubahan email/HP mengirim OTP ke kontak baru dan belum mengganti kontak sebelum kode benar; perubahan email memutus tautan Google setelah terverifikasi.

Hasil: Profil tersimpan; status verifikasi kontak dan tautan Google ditampilkan. NIK lama tidak diubah atau ditampilkan.

- Data tidak sah, email/HP sudah dipakai, atau OTP gagal: tampilkan penolakan; kontak lama tetap berlaku.

#### SK1801 Tautkan Google

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Sesi aktif; akun lokal aktif; Google dikonfigurasi; email Google terverifikasi sama dengan email akun; akun belum tertaut ke identitas Google lain.

Alur: Dari Pengaturan Akun pilih Tautkan Google; server membuat state dan PKCE, lalu mengalihkan ke Google. Callback memeriksa state, verifier, sesi, email, dan subject; bila cocok, `google_subject` unik disimpan dan audit `tautkan_google` dicatat.

Hasil: Akun tertaut dan dapat memakai login Google; tidak ada OTP atau pembuatan akun baru.

- Email berbeda, akun sudah tertaut ke Google lain, state/verifier/sesi tidak cocok, atau subject sudah dipakai: tautkan gagal tanpa mengubah akun.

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

Prasyarat: Sesi Penyewa aktif; kos publik; tanggal tidak di masa lalu; kapasitas saat ini ada.

Hasil: Pemesanan menunggu konfirmasi dengan tenggat pemilik; snapshot harga, deposit, komisi dan kebijakan pembatalan disimpan; belum menahan kamar dan belum membuat tagihan.

- Kapasitas habis atau listing berubah: tolak.
- Kirim ulang request dengan idempotency key yang sama menghasilkan pemesanan yang sama.
- Sesi berakhir atau akun bukan Penyewa aktif: minta login; pengajuan belum dibuat. Riwayat seluruh status tersedia pada Pengajuan & Hunian.

#### SK1002 Tanggapi pemesanan

Aktor: Pemilik Kos.

Prasyarat: Pemesanan milik kos pemilik; masih menunggu dan belum lewat tenggat.

Hasil: Penerimaan menahan satu kapasitas dan membuat tagihan awal dalam transaksi yang sama; penolakan menyimpan alasan.

- Persetujuan bersamaan kamar terakhir: hanya satu commit berhasil.
- Tenggat lewat: kedaluwarsa; kapasitas hilang: tawarkan penolakan/tipe lain tanpa konfirmasi palsu.

#### SK1003 Batalkan pemesanan

Aktor: Penyewa.

Prasyarat: Pemesanan milik penyewa. Jalur sebelum bayar menerima status menunggu_konfirmasi/dikonfirmasi/pembatalan_diproses. Jalur setelah bayar memerlukan tagihan awal lunas yang sah, sewa terjadwal dan tanggal Asia/Jakarta masih sebelum mulai (BR26).

Alur: Buka pratinjau server; modal menampilkan tingkat biaya, biaya batal, pengembalian sewa, deposit penuh dan total. Kembali/tutup tidak mengirim pembatalan. Konfirmasi jalur setelah bayar mengirim `quoteToken` pratinjau terkini; jalur sebelum bayar tidak memerlukan token. Server mengunci tipe kamar → pemesanan → turunan dan menghitung ulang.

Hasil sebelum bayar: Pembatalan gratis setelah dipastikan tidak sukses di gateway; hold dilepas dan tagihan belum lunas ditutup. Menunggu konfirmasi belum memiliki hold/tagihan untuk dilepas/ditutup.

Hasil setelah bayar: Pemesanan dan sewa dibatalkan, reservasi dilepas, kapasitas kembali, snapshot hasil/audit/outbox disimpan. Satu kasus refund ditinjau dibuat bila total kembali positif; tagihan lunas tidak diubah. Riwayat penyewa dan pemilik menampilkan nominal serta status proses operator, bukan klaim dana sudah terkirim.

- Biaya mengikuti snapshot, parameter masa tenang dan tingkat pada BR27–BR30; deposit selalu penuh.
- Biaya/token berubah: tampilkan pratinjau terbaru dan tunggu konfirmasi baru; transaksi pembatalan belum dijalankan.
- Sewa aktif atau pada/setelah tanggal mulai, bukti pembayaran tidak sah, kasus refund lain yang belum ditolak, atau akses penyewa lain: tolak tanpa mengubah alokasi.
- Scheduler dan pembatalan memakai lock yang sama. Bila aktivasi sudah menang, pembatalan ditolak; sewa dibatalkan tidak diaktifkan ulang.
- Pembayaran sukses saat rekonsiliasi jalur sebelum bayar: permintaan itu tidak diklaim berhasil; muat ulang dan gunakan pratinjau terjadwal bila masih memenuhi syarat.
- Gateway tidak pasti: pembatalan_diproses; hold tetap; jangan menampilkan batal sukses. Replay pemesanan sudah dibatalkan tidak menggandakan refund, audit atau notifikasi.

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

### UC12 Ajukan dan tarik pengajuan keluar kos

#### SK12 Ajukan keluar kos

Aktor: Penyewa.

Prasyarat: Sewa aktif; pengguna adalah penghuni terkait.

Hasil: Pengajuan keluar tersimpan beserta `pengecualian_diminta`; `pengecualian_h30` tetap false sampai keputusan pemilik. Hunian, alokasi kamar, dan tagihan berjalan tetap ada sampai keluar efektif.

- Pemberitahuan kurang H-30: penyewa harus meminta pengecualian; permintaan ditampilkan kepada pemilik dan mengisi awal centang pengecualian. Persetujuan beralasan tetap keputusan pemilik (BR33), bukan otomatis dari centang penyewa.
- Pengajuan aktif duplikat ditolak/reuse; penolakan pemilik tidak mengakhiri sewa.
- Penarikan: penyewa mengirim ID pengajuan terkait yang masih menunggu pada sewa aktif. Status menjadi ditarik, audit dan notifikasi `owner-tenants` dibuat sekali; sewa, alokasi, tanggal akhir dan tagihan tidak berubah. Pengajuan disetujui/ditolak, ID salah atau penyewa lain ditolak; replay penarikan ID yang sama tidak menarik pengajuan baru.
- Sewa terjadwal sebelum mulai menggunakan SK1003; pengajuan keluar hanya untuk sewa aktif.

### UC13 Kelola penghuni dan deposit

#### SK13 Kelola penghuni dan deposit

Aktor: Pemilik Kos.

Prasyarat: Pemilik mengelola sewa kosnya sendiri; keputusan keluar/tunggakan memiliki alasan dan bukti.

Hasil: Keputusan keluar menjadwalkan akhir; keluar fisik efektif menyelesaikan sewa; keputusan deposit dan transfer dicatat terpisah. Tidak ada deposit tidak memerlukan refund; nominal kembali nol dicatat selesai_tanpa_transfer.

- Ditolak: sewa tetap berjalan.
- Permintaan pengecualian penyewa ditampilkan terpisah dari keputusan; pemilik menyetujui pengecualian dan mengisi alasan bila tanggal sebelum batas H-30.
- Tunggakan hanya dapat diputus sesuai ambang kebijakan; tidak langsung membebaskan kamar.
- Sebelum konfirmasi keluar/deposit, tampilkan periode, jatuh tempo, nominal dan total tagihan belum lunas kepada pemilik. Keluar fisik menyimpan snapshot tunggakan dalam audit; utang tetap ada dan tidak dipotong otomatis dari deposit. Aturan perhitungan tunggakan terhadap deposit belum diputuskan tim.
- Scheduler tidak membuat tagihan periode pada/setelah tanggal akhir disepakati. Pengingat tagihan yang terkait sewa hanya untuk sewa terjadwal/aktif dengan pemesanan terbayar; sewa selesai/dibatalkan tidak menerima pengingat baru. Pengingat tagihan awal sebelum bayar tetap mengikuti status pemesanan yang berlaku. Kapasitas setelah keluar normal maupun pemutusan kembali setelah keluar fisik efektif, bukan saat persetujuan keluar.
- Refund deposit tidak boleh melebihi deposit; potongan wajib beralasan; keputusan belum berarti transfer berhasil.
- Deposit tidak ada: lewati pengembalian. Nominal kembali nol karena seluruh deposit dipotong secara sah: selesai_tanpa_transfer, bukan transfer uang yang dibuat-buat.

### UC14 Lihat notifikasi

#### SK14 Lihat notifikasi

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Pengguna memiliki sesi aktif; hanya notifikasi penerima sendiri.

Hasil: Daftar notifikasi ditampilkan; penandaan baca tidak mengubah transaksi asal.

- Daftar kosong; ID notifikasi orang lain ditolak; email gagal tetap menyisakan notifikasi dalam aplikasi.
- Link modul hunian dipetakan berdasarkan peran: `tenant-bookings` → Pengajuan & Hunian, `tenant-payments` → Pembayaran, `owner-bookings` → Pemesanan, `owner-tenants` → Penghuni. Event key stabil per penerima mencegah ganda saat replay; penarikan keluar dan pembatalan terjadwal mempunyai pesan faktual tersendiri.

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

### UC18 Verifikasi OTP login

#### SK1802 OTP Email Saat Login

Aktor: Penyewa, Pemilik Kos, Admin.

Prasyarat: Kredensial email dan kata sandi valid; `AUTH_EMAIL_OTP_ENABLED` aktif; belum ada sesi; akun aktif.

Alur: Setelah kata sandi dan CAPTCHA valid, server mengirim kode 6 digit ke email akun, menyimpan tantangan login 15 menit, dan belum membuat sesi. Pengguna memasukkan kode; server mengunci akun dan token, memeriksa kecocokan, kedaluwarsa, dan jumlah percobaan, lalu menandai kode terpakai sebelum membuat sesi.

Hasil: Sesi dibuat hanya setelah kode benar; kode sekali pakai, berlaku 5 menit, maksimal 5 percobaan, dan kirim ulang memiliki jeda 60 detik.

- Kode salah: percobaan bertambah; setelah batas tercapai kode tidak dapat dipakai.
- Kode kedaluwarsa, tantangan 15 menit lewat, sandi berubah, atau akun nonaktif: mulai login kembali; tidak ada sesi.
- Pengiriman email gagal: tidak ada sesi; kode dapat dikirim ulang setelah jeda.
- OTP tidak diminta untuk login Google akun yang sudah tertaut.

### UC19 Urutkan berdasarkan jarak

#### SK19 Urutkan berdasarkan jarak

Aktor: Pengunjung, Penyewa.

Prasyarat: Dipanggil oleh use case dasar pada kondisi yang dinyatakan.

Hasil: Hasil dikembalikan ke use case dasar.

- Hasil tidak sah atau layanan gagal: kembalikan kegagalan tanpa efek sukses.


## 6 Sequence diagram (SQ)

Diagram dikelompokkan menurut UC induk; akhiran 01, 02, 03 membedakan skenario dalam use case yang sama. Judul ditempatkan pada halaman yang sama dengan gambar. SQ1801 ditempatkan bersama UC04 karena Tautkan Google berjalan dari pengaturan akun; nomor tetap dipertahankan.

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

### SQ1801 Tautkan Google

![SQ1801 Tautkan Google](uml/SQ1801.svg)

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

### SQ1003 Batalkan pemesanan / sewa terjadwal

![SQ1003 Batalkan pemesanan / sewa terjadwal](uml/SQ1003.svg)

### SQ11 Bayar tagihan

![SQ11 Bayar tagihan](uml/SQ11.svg)

### SQ12 Ajukan dan tarik pengajuan keluar

![SQ12 Ajukan dan tarik pengajuan keluar](uml/SQ12.svg)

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

### SQ1802 OTP Email Saat Login

![SQ1802 OTP Email Saat Login](uml/SQ1802.svg)

### SQ19 Urutkan berdasarkan jarak

![SQ19 Urutkan berdasarkan jarak](uml/SQ19.svg)

## 7 Activity diagram (AD)

Diagram dikelompokkan menurut UC induk; akhiran 01, 02, 03 membedakan skenario dalam use case yang sama. Judul ditempatkan pada halaman yang sama dengan gambar. AD1801 ditempatkan bersama UC04 karena Tautkan Google berjalan dari pengaturan akun; nomor tetap dipertahankan.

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

### AD1801 Tautkan Google

![AD1801 Tautkan Google](uml/AD1801.svg)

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

### AD1003 Batalkan pemesanan / sewa terjadwal

![AD1003 Batalkan pemesanan / sewa terjadwal](uml/AD1003.svg)

### AD11 Bayar tagihan

![AD11 Bayar tagihan](uml/AD11.svg)

### AD12 Ajukan dan tarik pengajuan keluar

![AD12 Ajukan dan tarik pengajuan keluar](uml/AD12.svg)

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

### AD1802 OTP Email Saat Login

![AD1802 OTP Email Saat Login](uml/AD1802.svg)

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
| google_subject | VARCHAR(191) | Atribut | NULL | - |

UNIQUE: email.

UNIQUE: hp.

UNIQUE: nik_lookup_hash.

UNIQUE: google_subject.

`google_subject` bersifat opsional dan unik; nilainya hanya diisi melalui penautan Google dan disembunyikan dari serialisasi. Kolom NIK lama (`nik_ciphertext`, `nik_lookup_hash`) serta tabel `verifikasi_identitas` dipertahankan untuk keamanan data; keduanya tidak dipakai oleh registrasi atau pengajuan baru.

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
