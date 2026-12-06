# Catatan Perubahan PAPIKOS — 6 Desember 2026

Dokumen ini mencatat perubahan aplikasi yang dikerjakan setelah commit `412ed9f` (alokasi refund pembatalan terjadwal), dampaknya pada basis data dan konfigurasi, serta bagian laporan, PRD, dan diagram yang **belum** menyesuaikan perubahan tersebut.

Status: kode sudah diterapkan dan diuji. Diagram SQ/AD/UCD/RAT dan teks laporan baru sebagian disesuaikan (lihat Bagian 4).

## 1. Ringkasan

| Area | Sebelumnya | Sekarang |
|---|---|---|
| Registrasi dan login | Email + sandi + CAPTCHA hitungan; verifikasi KTP/NIK lewat layanan identitas | Dua cara: akun manual (email + sandi) atau Google. CAPTCHA dan verifikasi KTP/NIK dihapus. OTP email opsional untuk login sandi |
| Basis data | SQLite/MariaDB lokal | MySQL 8.0.46 (Docker `papikos-mysql`, port 3307, database `papikos`). Tes memakai database terpisah |
| Syarat pemesanan | Identitas (NIK) dan HP terverifikasi | Nama terisi dan nomor HP terverifikasi OTP. Registrasi tetap minimal |
| Foto kos | Input URL; berkas di disk publik | Unggah berkas; disimpan privat, ditayangkan hanya setelah kos terverifikasi dan tayang |
| Profil | Avatar Unsplash bawaan | Inisial; foto profil opsional yang disimpan privat |
| Admin | Verifikasi kos, pengguna, ulasan, sengketa | Ditambah **Kelola Kos** (penurunan sepihak) dan **Banding Kos** (gaya alur verifikasi peserta SALE) |
| Email | Teks biasa lewat mailer Laravel | Template HTML PAPIKOS + versi teks; dikirim lewat Resend API |
| Akses | `127.0.0.1:8000` | Jaringan lokal dan `https://papikos.meykyajmariadi.xyz` lewat Cloudflare Tunnel |

## 2. Perubahan rinci

### 2.1 Autentikasi dan akun

- **Registrasi manual** (`POST /api/auth/register`): nama, email, sandi, konfirmasi sandi, peran Penyewa/Pemilik. Tanpa CAPTCHA, NIK, HP, atau OTP aktivasi. `src/components/auth/CaptchaField.jsx` dihapus.
- **Masuk dengan Google** (`app/Services/GoogleSignIn.php`, `AuthController::googleStart/googleCallback/googleComplete`):
  - OAuth 2.0 dengan `state` sekali pakai + PKCE (S256), scope `openid email profile`, wajib `email_verified`.
  - Pengguna baru: setelah Google memverifikasi email, pengguna memilih peran Penyewa/Pemilik di `GoogleSignupModal.jsx`. Akun dibuat **tanpa kata sandi** (`password_hash` NULL). Peran admin tidak bisa dipilih.
  - Email yang sudah terdaftar sebagai akun manual **tidak digabung otomatis**. Pemilik akun masuk dengan sandi lalu memilih **Pengaturan Akun → Tautkan Google**; email Google harus sama.
  - Login Google tidak meminta OTP email.
- **OTP email login** (`AUTH_EMAIL_OTP_ENABLED`, bawaan `false`): bila aktif, login sandi baru membuat sesi setelah kode 6 digit dari email benar. Kode berlaku 5 menit, maksimal 5 percobaan, kirim ulang dibatasi.
- **Lupa kata sandi**: tautan berlaku 30 menit dan mencabut sesi lama setelah dipakai. Akun Google tanpa sandi **tidak** dibuatkan token atau email; respons tetap sama untuk semua email supaya keberadaan akun tidak bisa ditebak.
- **Akun Google** tidak dapat mengubah email di PAPIKOS dan tidak memiliki formulir ganti sandi.
- **Pembatasan percobaan** per jalur: login 30/menit, registrasi 10/10 menit, OTP 20/5 menit, kirim ulang OTP 2/menit, Google 10/menit, lupa sandi 5/15 menit.
- UI: ikon Google berwarna di tombol Google, ikon mata pada semua kolom sandi (tersembunyi = mata dicoret), pemisah "atau" antara dua metode, penjelasan berulang dan tombol simulasi peran dihapus.
- `app/Services/IdentityGateway.php` dan variabel `IDENTITY_*` dihapus. Kolom lama `nik_ciphertext`, `nik_lookup_hash`, dan tabel `verifikasi_identitas` **masih ada** di skema tetapi tidak dipakai alur baru.

### 2.2 Profil dan syarat pemesanan

- `app/Services/BookingProfile.php`: pemesanan baru ditolak bila nama kosong/nama bawaan Google (`Pengguna PAPIKOS`) atau nomor HP (`08…`/`62…`, 10–15 digit) belum terverifikasi.
- Bila pengguna menekan **Ajukan Pemesanan** dengan profil belum lengkap, formulir profil terbuka, OTP HP dikirim, lalu formulir pemesanan untuk kamar yang sama dibuka kembali.
- Foto profil (`AvatarController`, `GET/POST/DELETE /api/profile/avatar`): JPG/PNG/WebP maksimal 2 MB, digambar ulang (metadata hilang), disimpan di `storage/app/private`. Tanpa foto, avatar menampilkan inisial. Tombol unggah berupa ikon pensil di pojok avatar.

### 2.3 Pencarian, detail, dan galeri

- Filter **Radius jarak**: tanpa batas, 1, 3, 5, atau 10 km dari titik acuan/lokasi pengguna; berlaku pada daftar dan peta. Jarak tetap garis lurus Haversine, bukan rute jalan.
- Fasilitas pada filter diambil dari data kos yang tayang, bukan daftar statis.
- Galeri detail: desktop menampilkan maksimal 5 pratinjau; label **+N Foto Lainnya** dihitung dari foto yang belum tampil (foto kosong/duplikat tidak dihitung). Di HP hanya 1 pratinjau. Foto yang gagal dimuat menampilkan "Foto tidak tersedia".
- Penampil galeri: tombol panah kiri/kanan di keyboard, Esc untuk menutup, thumbnail aktif ikut digulir, fokus kembali ke pemicu.
- Data statis dihapus dari halaman publik: foto Unsplash cadangan, statistik/klaim palsu ("100% aktif", "identitas pemilik terjamin"), contoh isian bawaan di formulir kos. Label peta diselaraskan menjadi **Leaflet/OpenStreetMap** (sebelumnya "Satu Maps").

### 2.4 Foto kos dan privasi berkas

- Input URL foto diganti unggah berkas (`POST /api/media/photos`): JPG/PNG, maksimal 2 MB per berkas, maksimal 10 foto per kos. URL eksternal ditolak.
- Berkas disimpan di `storage/app/private/kos/{pemilik}/…`; metadata dibuang. Disajikan lewat `GET /api/media/kos/{owner}/{filename}` (`ListingPhotoController`):
  - publik hanya bila kos terverifikasi, tayang, tidak diarsipkan, dan tidak diturunkan admin;
  - pemilik dan admin dapat melihat foto yang masih ditinjau.
- Migrasi `2026_12_06_000004` memindahkan foto lama dari disk publik ke privat. Tautan `public/storage` dilepas; `/storage/*` tidak lagi melayani berkas.
- Bukti pengaduan, bukti pencairan/refund, kuitansi, foto profil, dan bukti banding hanya bisa diunduh pihak berwenang. Respons API memakai `Cache-Control: private, no-store`.

### 2.5 Admin: kelola kos, penurunan iklan, banding

- Tab **Kelola Kos (N)** menampilkan semua kos dengan pencarian dan filter status, termasuk yang diarsipkan pemilik.
- **Turunkan iklan** (`POST /api/kos/{id}/moderation`, `action=takedown|restore`, alasan wajib): iklan hilang dari pencarian dan tidak menerima pemesanan baru. Pemilik dan penyewa yang punya pemesanan/sewa berjalan menerima notifikasi. Pemesanan, sewa, tagihan, dan deposit yang sudah berjalan **tidak** dibatalkan. Pemilik tidak bisa mengubah atau menayangkan kos selama diturunkan. Kolom baru: `kos.takedown_at`, `kos.takedown_reason`.
- **Banding Kos** (diadaptasi dari alur Verifikasi Peserta SALE):
  - Pemilik mengajukan dari **Kos Saya** (`POST /api/kos/{id}/appeals`): alasan 20–1000 karakter, bukti opsional PDF/JPG/PNG maksimal 2 MB. Satu banding menunggu per iklan; versi penurunan harus cocok.
  - Admin meninjau alasan penurunan, sanggahan, dan bukti di tab **Banding Kos**, lalu menyetujui atau menolak dengan catatan (`POST /api/listing-appeals/{id}/decision`). Bukti diunduh lewat `GET /api/listing-appeals/{id}/evidence`.
  - Disetujui: pembatasan dicabut, tetapi iklan tidak otomatis tayang; pemilik menayangkannya sendiri. Ditolak: iklan tetap turun, pemilik boleh mengajukan ulang.
  - Tabel baru `banding_kos`. Notifikasi admin membuka tab `listing-appeals`.
- **Moderasi Ulasan**: admin menyembunyikan/memulihkan ulasan dengan alasan; rating publik hanya menghitung ulasan tayang. Tombol ulasan di detail kos kini membawa ID pemesanan yang benar.
- Tab admin menampilkan jumlah data; kolom alasan keputusan memakai cincin fokus di dalam kotak sehingga tidak terpotong.

### 2.6 Keuangan dan pembatalan

- Pembatalan sewa terjadwal yang sudah dibayar **wajib** mengirim `quoteToken` dari pratinjau biaya terbaru; tanpa token atau dengan token usang ditolak.
- `app/Services/PayoutEligibility.php`: pencairan ke pemilik hanya untuk sewa aktif/selesai; sewa dibatalkan hanya bila alokasi refund sudah dicatat dan kasus refund berhasil (atau tidak ada refund). Panel keuangan admin memakai aturan yang sama.
- Transaksi data uji (`PKSEED`) tidak dihitung sebagai pendapatan nyata di statistik admin.

### 2.7 Email dan notifikasi

- `resources/views/emails/transactional.blade.php`: template HTML hijau PAPIKOS untuk kode OTP, reset sandi (satu tombol, tanpa tautan cadangan), dan notifikasi, selalu disertai versi teks.
- `MessageDelivery`: bila `RESEND_API_KEY` terisi, email dikirim lewat `https://api.resend.com/emails`; bila kosong, memakai mailer Laravel (`MAIL_MAILER=log` lokal). Kegagalan dimasukkan ke `outbox` dan diulang `papikos:outbox` setiap menit (perlu `php artisan schedule:work`).
- Notifikasi toast: kanan bawah di desktop, di atas navigasi bawah di HP, ikon polos tanpa latar berwarna.
- Semua tautan notifikasi backend membuka tab dashboard yang sesuai, termasuk `admin-listing-appeals`.

### 2.8 Basis data, tes, dan server

- `config/database.php`/`config/queue.php`: bawaan `mysql`. Data lama (150 baris, 30 tabel) disalin ke MySQL 8 dengan pemeriksaan 36 foreign key; database lama tidak diubah.
- Di MySQL dengan binary log, migrasi yang membuat trigger audit membutuhkan akun berwenang (`log_bin_trust_function_creators=1`), lihat README.
- `phpunit.xml` memakai MySQL `papikos_test_auth`; `tests/TestCase.php` menolak menjalankan migrasi di database yang namanya tidak diawali `papikos_test`.
- `bootstrap/app.php`: proxy `127.0.0.1`/`::1` dipercaya supaya akses lewat Cloudflare Tunnel menghasilkan URL `https` dan IP pengunjung asli (penting untuk pembatasan percobaan).
- `routes/web.php`: rute SPA tidak melayani `/api`, `/storage`, maupun berkas tersembunyi (`/.env` → 404).

### 2.9 Migrasi baru

| Berkas | Isi |
|---|---|
| `2026_12_06_000001_add_google_account_link` | `pengguna.google_subject` (unik, nullable) |
| `2026_12_06_000002_allow_google_accounts_without_passwords` | `pengguna.password_hash` nullable |
| `2026_12_06_000003_add_profile_avatar` | `pengguna.avatar_path` |
| `2026_12_06_000004_move_listing_photos_to_private_storage` | Pindahkan foto kos lama ke disk privat |
| `2026_12_06_000005_add_listing_takedown` | `kos.takedown_at`, `kos.takedown_reason` |
| `2026_12_06_000006_create_listing_appeals` | Tabel `banding_kos` (kos, pemohon, alasan penurunan/banding, versi penurunan, bukti privat, status, peninjau, catatan admin, waktu) |

Jalankan `php artisan migrate` setelah menarik perubahan ini.

### 2.10 Variabel lingkungan

| Variabel | Keterangan |
|---|---|
| `DB_CONNECTION=mysql`, `DB_PORT`, `DB_DATABASE` | MySQL wajib; jangan arahkan tes ke database aplikasi |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | OAuth Client tipe Web application. Callback harus sama persis dengan yang didaftarkan di Google Console |
| `RESEND_API_KEY` | API key Resend (izin Sending access) |
| `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | Alamat dari domain yang terverifikasi di Resend |
| `AUTH_EMAIL_OTP_ENABLED` | `true` untuk mewajibkan OTP email pada login sandi |
| `APP_URL` | URL publik; menentukan tautan email dari proses latar |
| Dihapus | `IDENTITY_DRIVER`, `IDENTITY_API_URL`, `IDENTITY_API_KEY` |

## 3. Konfigurasi di luar repositori (tidak di-commit)

- `.env` lokal: MySQL, Google OAuth, Resend, `APP_URL=https://papikos.meykyajmariadi.xyz`, `GOOGLE_REDIRECT_URI=https://papikos.meykyajmariadi.xyz/auth/google/callback`, `MAIL_FROM_ADDRESS=noreply@papikos.meykyajmariadi.xyz`.
- **Cloudflare Tunnel** `papikos` (`~/.cloudflared/papikos.yml`) meneruskan `papikos.meykyajmariadi.xyz` ke `http://127.0.0.1:8000`. CNAME dibuat di zona `meykyajmariadi.xyz`. Aplikasi, database, dan scheduler tetap berjalan di laptop; jika laptop mati, situs ikut mati. Perintah: `php artisan serve --host=0.0.0.0 --port=8000`, `php artisan schedule:work`, `cloudflared tunnel --config ~/.cloudflared/papikos.yml run papikos`.
- **Resend**: domain `papikos.meykyajmariadi.xyz` (region Tokyo, return-path `send`, tracking mati) dengan record DKIM, MX, dan SPF di Cloudflare.
- **Google Console**: callback `https://papikos.meykyajmariadi.xyz/auth/google/callback` harus ditambahkan di Authorized redirect URIs.

## 4. Yang perlu disesuaikan pada laporan, PRD, dan diagram

Sumber diagram ada di `build-laporan/sumber/uml/`, teks laporan di `build-laporan/sumber/LAPORAN_PAPIKOS.md`. `build-laporan/build.py` saat ini mewajibkan **tepat 52 diagram** dan 50 judul SQ/AD; bila diagram ditambah, batas itu ikut diubah.

### 4.1 Diagram yang isinya sudah tidak sesuai

| Diagram | Kondisi sekarang di diagram | Yang harus diubah |
|---|---|---|
| `UCDPAPIKOS` | UC01 Registrasi manual saja; UC18 OTP email extend UC02; tidak ada use case penurunan/banding | Tambah registrasi lewat Google (dengan pilihan peran) pada UC01; tambah use case admin **Turunkan/Pulihkan iklan kos** dan use case pemilik **Ajukan banding kos** + admin **Tinjau banding**; UC09 mencakup filter radius |
| `SQ01` / `AD01` | Isi CAPTCHA; validasi CAPTCHA | Hapus CAPTCHA. Tambah cabang **Daftar dengan Google**: OAuth state+PKCE → email terverifikasi → pilih peran → akun tanpa sandi; email yang sudah terdaftar diarahkan masuk dengan sandi lalu tautkan |
| `SQ02` / `AD02` | `masuk(email, password, captcha)`; "akun belum tertaut tidak didaftarkan otomatis" | Hapus CAPTCHA. Cabang Google: akun tertaut → sesi; email baru → alur pilih peran (SQ01); email sudah terdaftar tanpa tautan → tolak dan arahkan tautkan |
| `SQ1802` / `AD1802` | Langkah 1–2 memuat CAPTCHA | Hapus CAPTCHA; gateway email = Resend; kegagalan kirim tidak membuat sesi |
| `SQ0401` / `AD0401` | "Isi nama sesuai KTP, NIK dan HP"; kelengkapan identitas | Hapus KTP/NIK. Isi: nama, HP (OTP HP), unggah/hapus foto profil privat; akun Google tidak dapat mengubah email |
| `SQ05` / `AD05` | Reset sandi umum | Tambah cabang: akun tanpa sandi (Google) tidak dibuatkan token, respons tetap sama; pengiriman lewat Resend, gagal → outbox diulang; tautan 30 menit |
| `SQ1001` / `AD1001` | Cek sesi penyewa, listing, tanggal, kapasitas | Tambah pemeriksaan **profil pemesanan** (nama + HP terverifikasi) sebelum simpan; cabang profil belum lengkap → buka profil, OTP HP, kembali ke formulir pemesanan. Listing yang diturunkan admin ditolak |
| `SQ07` / `AD07` | "Simpan data dan URL foto" | Ganti dengan unggah berkas (JPG/PNG ≤ 2 MB, ≤ 10 foto) ke penyimpanan privat; URL eksternal ditolak; kos yang diturunkan admin tidak bisa diubah/ditayangkan |
| `SQ08` / `AD08` | Verifikasi kos dan foto | Tambahkan bahwa admin melihat foto privat sebelum persetujuan; foto baru publik setelah terverifikasi dan tayang |
| `SQ09` / `AD09`, `SQ19` / `AD19` | Urutkan jarak saja | Tambah filter radius (tanpa batas/1/3/5/10 km) pada daftar dan peta; galeri dengan pratinjau dan label sisa foto |
| `SQ1602` / `AD1602` | Moderasi ulasan umum | Tegaskan alasan wajib, aksi sembunyikan/pulihkan, dan rating hanya dari ulasan tayang |
| `SQ1801` / `AD1801` | Sudah sesuai untuk penautan | Tidak perlu diubah kecuali menambah catatan bahwa registrasi Google kini ada di SQ01 |
| `RATPAPIKOS` | Tidak ada `avatar_path`, `takedown_at`, `takedown_reason`, `banding_kos`; `password_hash` NOT NULL | Tambah kolom/tabel tersebut dan relasi `banding_kos` → `kos`, `pengguna` (pemohon, peninjau); `password_hash` nullable. Tandai `nik_*` dan `verifikasi_identitas` sebagai warisan (atau hapus bila migrasinya ditambahkan) |

### 4.2 Diagram baru yang disarankan

| Kode usulan | Judul | Isi pokok |
|---|---|---|
| SQ/AD untuk turunkan iklan | Admin menurunkan/memulihkan iklan | Kunci baris kos, cek versi, simpan alasan, sembunyikan iklan, notifikasi pemilik + penyewa berjalan, audit |
| SQ/AD untuk banding kos | Pemilik mengajukan banding; admin memutuskan | Validasi versi penurunan dan satu banding menunggu, simpan bukti privat, notifikasi admin, keputusan dengan catatan, cabut pembatasan tanpa tayang otomatis |

Jika diagram baru ditambahkan, perbarui jumlah pada `build.py`, tabel use case di laporan, dan tabel ketertelusuran FR.

### 4.3 Teks laporan dan PRD

- `LAPORAN_PAPIKOS.md`: hapus semua penyebutan CAPTCHA (9 tempat) dan NIK/KTP pada alur akun; tambah Google sebagai metode registrasi; tambah filter radius, unggah foto privat, foto profil, penurunan iklan, banding kos, moderasi ulasan, Resend sebagai penyedia email, MySQL 8 sebagai basis data, dan cara akses lewat Cloudflare Tunnel (bagian lingkungan/implementasi).
- `PRD.md`: tambahkan kebutuhan fungsional penurunan iklan dan banding kos, filter radius, unggah foto (batas ukuran/jumlah), foto profil opsional, syarat HP terverifikasi sebelum pemesanan; perbarui baris layanan eksternal (Google, Resend, Leaflet/OpenStreetMap, Cloudflare Tunnel).
- `database/schema/mysql.sql` (snapshot referensi) belum memuat `pengguna.avatar_path` dan tabel `banding_kos`; ekspor ulang dari database hasil migrasi.
- Setelah sumber diperbarui, bangun ulang PDF/DOCX: `BROWSER_PATH=/usr/bin/brave build-laporan/.venv/bin/python build-laporan/build.py`.

## 5. Verifikasi yang dijalankan

- Sebelum commit ini: **139 tes Laravel lulus di MySQL** (1327 assertion), **23 tes frontend lulus** (tes browser memakai `PUPPETEER_EXECUTABLE_PATH=/usr/bin/brave`), dan `npm run build` berhasil.
- Pemeriksaan browser di Brave (desktop dan lebar HP): registrasi manual dan Google, ikon sandi, profil/avatar, pemesanan yang menunggu OTP HP, radius, galeri 16 foto dan keyboard, unggah foto → tinjau admin → tayang, penurunan iklan, banding ditolak → diajukan ulang → disetujui → tayang ulang, keuangan admin.
- Akses publik: `https://papikos.meykyajmariadi.xyz` membalas 200 lewat Cloudflare, aset memakai `https`, login admin dan sesi bertahan, callback Google memakai domain publik, `/.env` 404.
- Email: Resend menerima email reset ke alamat selain pemilik akun Resend setelah domain terverifikasi.

## 6. Hal terbuka dan risiko

- **Sandi admin demo** `admin@papikos.id` / `password123` masih aktif pada situs publik; segera ganti.
- **Midtrans** belum dikonfigurasi (`MIDTRANS_SERVER_KEY`/`CLIENT_KEY` kosong); pembayaran belum bisa diuji nyata. Webhook butuh URL publik `https://papikos.meykyajmariadi.xyz/api/payments/midtrans/webhook`.
- **OTP HP** masih `OTP_DRIVER=log` (kode hanya tercatat di log); perlu gateway SMS/WhatsApp untuk pengguna nyata.
- Penolakan dari Resend belum dicatat ke log (hanya masuk antrean ulang), sehingga penyebab gagal kirim sulit dilacak.
- Pengguna Google belum bisa membuat kata sandi sendiri; jika ingin login manual, perlu fitur **Buat kata sandi** di Pengaturan Akun.
- Cookie sesi belum bertanda `Secure` karena akses HTTP jaringan lokal masih dipakai.
- Branch remote `pencarian-dan-interaksi` belum ditinjau atau digabung.
