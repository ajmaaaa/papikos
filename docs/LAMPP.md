# Menjalankan PAPIKOS dengan LAMPP

LAMPP/XAMPP Linux biasanya dipasang pada `/opt/lampp`. Pemasangannya dan konfigurasi layanan sistem membutuhkan hak administrator. Workspace ini belum memiliki instalasi tersebut; aplikasi telah diuji menggunakan MariaDB lokal. Laravel 12 dan dependensi Composer disiapkan untuk PHP 8.2.12.

1. Pasang XAMPP Linux dari Apache Friends menggunakan installer resmi. Periksa versi PHP dan ekstensi yang diminta README.
2. Jalankan MySQL/MariaDB LAMPP. Jika layanan database lain sudah memakai port 3306, atur LAMPP pada port yang tersedia seperti 3307 dan isi `DB_PORT` sesuai konfigurasi. Jangan menghentikan database lain sebelum memastikan penggunaannya.
3. Buat database `papikos` dengan charset `utf8mb4` dan akun aplikasi. Isi koneksi pada `.env`. Lakukan setup dengan PHP LAMPP:

```sh
/opt/lampp/bin/php artisan migrate
npm run build
/opt/lampp/bin/php artisan serve --host=127.0.0.1 --port=8000
```

Untuk demo di database lokal kosong, jalankan `/opt/lampp/bin/php artisan db:seed --class=PapikosDemoSeeder`. Jika Composer dijalankan menggunakan PHP LAMPP, panggil `/opt/lampp/bin/php /path/ke/composer install`. Direktori `storage` dan `bootstrap/cache` harus dapat ditulis oleh proses PHP.
Foto kos dan berkas privat tidak memerlukan `storage:link`. Pada instalasi lama, jalankan migrasi lalu lepaskan symlink bawaan `public/storage`.

Untuk Apache LAMPP, aktifkan `mod_rewrite`, izinkan `.htaccess`, lalu tambahkan VirtualHost pada konfigurasi Apache yang dimuat. Gunakan direktori `public`:

```apache
<VirtualHost *:80>
    ServerName papikos.local
    DocumentRoot "/home/ajmaaa/Downloads/PAPIKOS/public"
    <Directory "/home/ajmaaa/Downloads/PAPIKOS/public">
        AllowOverride All
        Require all granted
        Options -Indexes +FollowSymLinks
    </Directory>
</VirtualHost>
```

Tambahkan `127.0.0.1 papikos.local` pada `/etc/hosts`, set `APP_URL=http://papikos.local` untuk lokal, kemudian muat ulang Apache. Apache memerlukan izin melewati direktori home proyek. Alternatif lokal yang lebih sederhana adalah `artisan serve` di atas dengan database LAMPP.

Scheduler lokal: `/opt/lampp/bin/php artisan schedule:work`. Scheduler server melalui cron:

```cron
* * * * * cd /home/ajmaaa/Downloads/PAPIKOS && /opt/lampp/bin/php artisan schedule:run >> /dev/null 2>&1
```

Backup otomatis memakai `/opt/lampp/bin/mysqldump` bila tersedia. Sesuaikan variabel `MYSQLDUMP_BINARY` dan `MYSQL_BINARY` apabila lokasi utilitas berbeda. Untuk akses dari internet, siapkan HTTPS, kredensial produksi, dan konfigurasi layanan eksternal sesuai README.
