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

Buat database `papikos` dan akun database, lalu isi `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` pada `.env`.

```sh
php artisan migrate
php artisan db:seed
php artisan storage:link
npm run build
php artisan serve --host=127.0.0.1 --port=8000
```

Buka http://127.0.0.1:8000. Di terminal kedua jalankan `php artisan schedule:work` agar tenggat pemesanan, tagihan bulanan, rekonsiliasi, dan notifikasi berjalan. Untuk mengembangkan tampilan, jalankan `npm run dev` bersama Laravel.

Seeder hanya untuk lingkungan lokal dan tidak menimpa data yang sudah ada. Akun uji: `rian.pratama@mhs.umrah.ac.id` (penyewa), `haji.mansyur@gmail.com` (pemilik), `admin@papikos.id` (admin). Sandi lokal ketiganya `password123`; login tetap membutuhkan CAPTCHA. Registrasi dan login merupakan proses terpisah. Data identitas uji yang boleh dipakai ditampilkan pada formulir. OTP pengujian lokal tercatat pada `storage/logs/laravel.log`.

Workspace saat ini berjalan memakai database lokal `test_papikos` pada MariaDB port 3306. LAMPP belum terpasang pada `/opt/lampp`; petunjuk konfigurasi tersedia di [panduan LAMPP](docs/LAMPP.md).

## Alur yang diterapkan

Daftar awal cukup nama, email, sandi dan peran serta CAPTCHA. Setelah login, Simpan kos menyimpan pilihan di database per akun. Dashboard penyewa menyediakan Kos Tersimpan serta Pengajuan & Hunian. Pengaturan Akun menampilkan kelengkapan profil; sebelum pengajuan, isi nama sesuai KTP dan NIK, lalu verifikasi HP melalui OTP.

Pengajuan pemesanan tidak menahan kamar. Persetujuan pemilik membuat reservasi dan tagihan awal dengan snapshot harga, deposit, serta komisi. Pembayaran sah berasal dari status Midtrans yang diverifikasi server; kegagalan atau status tidak pasti tidak menciptakan kuitansi atau melepas reservasi secara sembarangan. Pembayaran awal mengaktifkan/menjadwalkan sewa; tagihan berikutnya hanya biaya bulanan. Pembatalan sewa terjadwal hanya sebelum tanggal mulai dan memakai snapshot kebijakan: gratis dalam masa tenang 48 jam, lalu biaya 0%/10%/25% dari sewa pertama menurut jarak hari; deposit kembali penuh dan pengembalian dicatat sebagai kasus refund operator. Jika `PAPIKOS_CANCELLATION_COMMISSION_ON_FEE=true`, komisi platform dihitung dari biaya batal; jika `false`, seluruh biaya batal menjadi hak pemilik. Alokasi ledger membalik hak pemilik/komisi dan menahan deposit sampai refund diproses; kekurangan akibat pencairan pemilik yang sudah terjadi dicatat sebagai `koreksi`. Setelah tanggal mulai, gunakan pengajuan keluar. Ambang kebijakan dapat diatur lewat `PAPIKOS_CANCELLATION_*` pada `.env`. Keluar kos memisahkan persetujuan, keluar fisik, keputusan deposit, dan bukti transfer. Pencairan pemilik dan refund dicatat operator dengan bukti, tanpa menganggap penerimaan pembayaran sebagai pencairan otomatis.

Foto kos diunggah ke penyimpanan publik; bukti pengaduan dan transfer memakai penyimpanan privat dengan akses berdasarkan peran dan transaksi. Laporan PDF/XLSX/CSV, moderasi ulasan, pengaduan, notifikasi, sesi, dan histori keuangan menggunakan data server.

## Layanan eksternal

Isi `MIDTRANS_SERVER_KEY` dan `MIDTRANS_CLIENT_KEY` sandbox. Webhook `/api/payments/midtrans/webhook` harus bisa diakses Midtrans melalui URL HTTPS publik. `MIDTRANS_PRODUCTION=false` untuk sandbox. Pembayaran tetap tidak tersedia sampai kredensial disiapkan.

`IDENTITY_DRIVER=testing` dan `OTP_DRIVER=log` dipakai lokal. Produksi membutuhkan adapter identitas resmi (`IDENTITY_DRIVER=http`, `IDENTITY_API_URL`, `IDENTITY_API_KEY`), gateway OTP (`OTP_DRIVER=http`, `OTP_API_URL`, `OTP_API_KEY`), SMTP, dan opsional gateway WhatsApp. Adapter identitas mengirim JSON `nik`/`nama` dengan bearer token dan membaca boolean `match` serta `reference`; adapter OTP/WhatsApp mengirim `phone`/`message`. Sesuaikan adapter dengan kontrak provider yang digunakan. Mode identitas uji dan OTP log tidak melengkapi profil untuk pengajuan di lingkungan produksi.

## Menyiapkan server

Gunakan document root direktori `public`, bukan akar proyek. Set `APP_ENV=production`, `APP_DEBUG=false`, URL HTTPS, kredensial database tersendiri, dan mailer SMTP. Jangan jalankan seeder uji pada produksi. Administrator awal dibuat melalui `php artisan papikos:admin email nama nomorHP`; sandi dimasukkan privat di terminal. Jalankan `php artisan optimize` setelah konfigurasi selesai. Jalankan scheduler setiap menit melalui cron. Simpan `.env` dan `APP_KEY` secara privat; APP_KEY juga diperlukan untuk membaca data identitas dan backup.

`php artisan papikos:backup` membuat SQL konsisten, dikompresi dan dienkripsi pada `storage/app/private/backups`, dengan retensi 14 hari. Scheduler membuat backup pukul 03.00 WIB. Salin backup serta APP_KEY ke penyimpanan terpisah sesuai kebutuhan. Pemulihan manual: `php artisan papikos:restore nama.sql.gz.enc --confirm`; perintah ini menggantikan data database tujuan.

## Pemeriksaan

`php artisan test` memakai SQLite terisolasi. Untuk pengujian MySQL gunakan database khusus pengujian yang boleh dihapus, lalu jalankan:

```sh
DB_CONNECTION=mysql DB_DATABASE=test_papikos_suite DB_USERNAME=akun_uji DB_PASSWORD=sandi_uji php artisan test
```

`node scripts/check-browser.mjs` memeriksa tampilan publik serta akun seed pada Laravel lokal yang berjalan. Sumber database aktual: migrasi Laravel dan [schema MySQL](database/schema/mysql.sql). PDF dan Word laporan berada di [laporan/](laporan/README.md). Cara build dan sumbernya dipisahkan dalam [build-laporan/](build-laporan/README.md); hasil audit dan riwayat pengerjaan tidak disertakan.
