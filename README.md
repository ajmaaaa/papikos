# PAPIKOS

Website pencarian dan pengelolaan kos Tanjungpinang. Laravel 12, React, dan MySQL/MariaDB. Tampilan mengikuti desain PAPIKOS; aturan bisnis mengikuti [laporan](laporan/LAPORAN_PAPIKOS.pdf).

## Menjalankan lokal

Butuh PHP 8.2 atau lebih baru dengan pdo_mysql, mbstring, openssl, fileinfo, dom, xml, zip, dan gd; Composer; Node.js 22.12+; MySQL/MariaDB. Composer dikunci pada kompatibilitas PHP 8.2.12 untuk LAMPP.

```sh
composer install
npm ci
cp .env.example .env
php artisan key:generate
```

Buat database MySQL/MariaDB bernama `papikos` dengan karakter `utf8mb4` dan akun database. Di `.env`, gunakan `DB_CONNECTION=mysql`, `DB_DATABASE=papikos`, serta alamat, port, nama pengguna, dan sandi server database.

Di MySQL dengan binary log aktif, jalankan migrasi memakai akun yang berwenang membuat trigger audit. Gunakan akun aplikasi biasa setelah migrasi selesai.

```sh
php artisan migrate
npm run build
php artisan serve --host=127.0.0.1 --port=8000
```

Buka http://127.0.0.1:8000. Di terminal kedua jalankan `php artisan schedule:work` agar tenggat pemesanan, tagihan bulanan, rekonsiliasi, dan notifikasi berjalan. Untuk mengembangkan tampilan, jalankan `npm run dev` bersama Laravel.

Data demo tidak dimuat oleh instalasi. Jika dibutuhkan, jalankan `php artisan db:seed --class=PapikosDemoSeeder` hanya pada database demo lokal yang kosong. Daftar akun demo ada di `database/reference/demo-listings.json`.
Untuk database tanpa data demo, buat akun admin pertama dengan `php artisan papikos:admin EMAIL NAMA NOMOR_HP`.

Workspace memakai **MySQL 8** di Docker (`papikos-mysql`), dengan database `papikos` pada `127.0.0.1:3307` dan volume persisten `papikos-mysql-data`. Untuk setup XAMPP, ikuti [panduan LAMPP](docs/LAMPP.md).

Foto kos diunggah sebagai JPG/PNG dan disimpan di `storage/app/private`. Foto tampil ke publik hanya setelah kos disetujui dan ditayangkan. Gunakan nomor WhatsApp khusus iklan pada formulir kos; nomor profil bukan kontak iklan. Jangan aktifkan `public/storage`: setelah migrasi foto pada instalasi lama, lepaskan symlink itu dengan `unlink public/storage` jika memang berupa symlink bawaan Laravel.

## Alur yang diterapkan

Daftar dengan nama, email, sandi, dan peran, atau lanjutkan dengan Google untuk memilih peran tanpa membuat sandi. Sebelum mengajukan sewa baru, lengkapi nama dan verifikasi nomor HP di profil. Foto profil opsional; NIK dan foto KTP tidak diminta. Kos tersimpan tetap tersedia per akun setelah keluar dan masuk kembali.

Urutan jarak memakai jarak garis lurus dari titik acuan atau lokasi perangkat. Pilih **Radius jarak** untuk membatasi daftar dan peta ke 1, 3, 5, atau 10 km. Pilihan awal **Tanpa batas**.

Pengajuan pemesanan tidak menahan kamar. Persetujuan pemilik membuat reservasi dan tagihan awal dengan snapshot harga, deposit, serta komisi. Pembayaran sah berasal dari status Midtrans yang diverifikasi server; kegagalan atau status tidak pasti tidak menciptakan kuitansi atau melepas reservasi secara sembarangan. Pembayaran awal mengaktifkan/menjadwalkan sewa; tagihan berikutnya hanya biaya bulanan. Pembatalan sewa terjadwal hanya sebelum tanggal mulai dan memakai snapshot kebijakan: gratis dalam masa tenang 48 jam, lalu biaya 0%/10%/25% dari sewa pertama menurut jarak hari; deposit kembali penuh dan pengembalian dicatat sebagai kasus refund operator. Jika `PAPIKOS_CANCELLATION_COMMISSION_ON_FEE=true`, komisi platform dihitung dari biaya batal; jika `false`, seluruh biaya batal menjadi hak pemilik. Alokasi ledger membalik hak pemilik/komisi dan menahan deposit sampai refund diproses; kekurangan akibat pencairan pemilik yang sudah terjadi dicatat sebagai `koreksi`. Setelah tanggal mulai, gunakan pengajuan keluar. Ambang kebijakan dapat diatur lewat `PAPIKOS_CANCELLATION_*` pada `.env`. Keluar kos memisahkan persetujuan, keluar fisik, keputusan deposit, dan bukti transfer. Pencairan pemilik dan refund dicatat operator dengan bukti, tanpa menganggap penerimaan pembayaran sebagai pencairan otomatis.

Konfirmasi pembatalan berbayar wajib menyertakan pratinjau biaya terbaru. Pencairan untuk sewa terjadwal ditahan hingga sewa aktif; operator masih dapat mencatat hak yang tersisa setelah sewa selesai. Untuk pembatalan, sisa hak atas biaya batal baru dapat dicairkan setelah refund penyewa berhasil atau jika tidak diperlukan.

Foto kos dan bukti transaksi disimpan secara privat. Hanya foto pada iklan yang disetujui dan tayang yang bisa dilihat pengunjung.

Admin dapat melihat kos yang diarsipkan pemilik melalui **Kelola Kos**, atau menurunkan iklan yang sudah disetujui dengan alasan wajib. Pemilik dan penyewa dengan pemesanan atau sewa berjalan langsung menerima notifikasi di aplikasi. Penurunan tidak membatalkan pemesanan, sewa, atau tagihan. Jika pembatasan dicabut, pemilik yang menentukan kapan iklan ditayangkan kembali.

Pemilik dapat mengajukan banding penurunan dari **Kos Saya**, dengan sanggahan dan bukti PDF/JPG/PNG opsional (maksimal 2 MB). Satu banding boleh menunggu keputusan per iklan. Bukti hanya bisa diunduh oleh pemilik pengaju dan admin. Admin meninjau alasan penurunan dan sanggahan di **Banding Kos**, lalu menyetujui atau menolak dengan catatan. Persetujuan mencabut pembatasan tanpa menayangkan iklan otomatis; jika ditolak, pemilik dapat mengajukan ulang.

Penyewa dapat menulis satu ulasan per sewa yang sudah selesai. Di **Moderasi Ulasan**, admin dapat menyembunyikan atau memulihkan ulasan dengan alasan. Rating publik hanya menghitung ulasan yang ditayangkan.

Lihat [PRD](PRD.md) untuk kebutuhan sistem dan [sumber laporan](build-laporan/sumber/LAPORAN_PAPIKOS.md) untuk skenario dan diagram. Kode proposal terbaru (teks Markdown dan 52 diagram SVG) ada di [build-laporan/sumber/](build-laporan/sumber/); versi proposal sebelumnya beserta kode PlantUML-nya diarsipkan di [proposal/](proposal/README.md).

## Layanan eksternal

Isi `MIDTRANS_SERVER_KEY` dan `MIDTRANS_CLIENT_KEY` sandbox. Webhook `/api/payments/midtrans/webhook` harus bisa diakses Midtrans melalui URL HTTPS publik. `MIDTRANS_PRODUCTION=false` untuk sandbox. Pembayaran tetap tidak tersedia sampai kredensial disiapkan.

**Google:** buat OAuth Client ID bertipe **Web application**. Daftarkan callback yang sama persis dengan `GOOGLE_REDIRECT_URI`, misalnya `http://127.0.0.1:8000/auth/google/callback`; isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET`. Jika Google membatasi aplikasi ke pengguna penguji, tambahkan akun Google yang dipakai untuk tes. Akun baru dapat memilih peran Penyewa atau Pemilik setelah Google memverifikasi emailnya. Jika email sudah terdaftar di PAPIKOS, masuk dulu dengan sandi dan pilih **Pengaturan Akun → Tautkan Google**; akun tidak digabung otomatis.

**OTP login dan email:** isi `RESEND_API_KEY` dan `MAIL_FROM_ADDRESS` dari domain pengirim yang sudah diverifikasi di Resend, atau atur `MAIL_MAILER=smtp` beserta kredensial SMTP. Setelah email teruji, set `AUTH_EMAIL_OTP_ENABLED=true` agar login sandi meminta kode email. Login Google menggunakan verifikasi Google dan tidak meminta kode kedua. Untuk uji lokal dengan `MAIL_MAILER=log`, kode email hanya masuk `storage/logs/laravel.log`; mode log tidak menerima OTP sebagai pengiriman produksi. Pengiriman reset sandi dan notifikasi email memakai konfigurasi pengirim yang sama. Jalankan `php artisan config:clear` setelah mengubah `.env`.

Email verifikasi, reset sandi, dan notifikasi sudah memakai desain PAPIKOS dengan versi teks biasa. Gunakan [`MAIL_FROM_NAME`](.env.example) untuk mengatur nama pengirim; tidak perlu membuat template di Resend.

OTP nomor HP terpisah dari login dan wajib untuk mengajukan sewa baru. `OTP_DRIVER=log` hanya untuk lokal. Untuk pengiriman nyata, gunakan `OTP_DRIVER=http` serta `OTP_API_URL` dan `OTP_API_KEY`; gateway menerima `phone` dan `message`. Gateway notifikasi WhatsApp tetap opsional.

## Menyiapkan server

Gunakan document root direktori `public`, bukan akar proyek. Set `APP_ENV=production`, `APP_DEBUG=false`, URL HTTPS, kredensial database tersendiri, dan mailer SMTP. Jangan jalankan seeder uji pada produksi. Administrator awal dibuat melalui `php artisan papikos:admin email nama nomorHP`; sandi dimasukkan privat di terminal. Jalankan `php artisan optimize` setelah konfigurasi selesai. Jalankan scheduler setiap menit melalui cron. Simpan `.env` dan `APP_KEY` secara privat; APP_KEY juga diperlukan untuk membaca data identitas dan backup.

`php artisan papikos:backup` membuat SQL konsisten, dikompresi dan dienkripsi pada `storage/app/private/backups`, dengan retensi 14 hari. Scheduler membuat backup pukul 03.00 WIB. Salin backup serta APP_KEY ke penyimpanan terpisah sesuai kebutuhan. Pemulihan manual: `php artisan papikos:restore nama.sql.gz.enc --confirm`; perintah ini menggantikan data database tujuan.

## Pemeriksaan

PHPUnit memakai MySQL dengan database terpisah bernama `papikos_test_auth` secara bawaan. Siapkan database kosong `papikos_test` atau `papikos_test_*` dan gunakan akun yang boleh menjalankan migrasi (termasuk trigger). Jangan arahkan tes ke `papikos`:

```sh
DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3307 DB_DATABASE=papikos_test_auth DB_USERNAME=akun_uji DB_PASSWORD=sandi_uji php artisan test
```

`node scripts/check-browser.mjs` memeriksa tampilan publik serta akun seed pada Laravel lokal yang berjalan. Skema aktual dibuat oleh [migrasi Laravel](database/migrations); [SQL skema](database/schema/mysql.sql) adalah snapshot referensi. Cara build laporan ada di [build-laporan/](build-laporan/README.md).
