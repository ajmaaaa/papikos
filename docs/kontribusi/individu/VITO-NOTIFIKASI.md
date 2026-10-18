# Inventaris notifikasi Pengajuan & Hunian — butir 2g

Tabel berikut mencatat pemicu yang tersedia setelah perbaikan 2g. Setiap `event_key` dasar di tabel mendapat akhiran `:{penerima_id}` oleh `BusinessEvents::notify()`. Semua pesan dibuat di dalam transaksi bisnis dan masuk outbox terlebih dahulu.

Notasi: `b` = ID pemesanan; `e` = ID pengajuan keluar; `s` = ID sewa; `d` = ID deposit; `i` = ID tagihan; `hari` = tanggal Asia/Jakarta. `{kode}`, `{tanggal}`, `{periode}`, `{alasan}` dan `{referensi}` adalah nilai transaksi. `H(...)` = SHA-256 dari JSON nilai yang disebutkan, dengan urutan tetap. Tujuan Navbar dijalankan melalui `src/lib/notificationNavigation.js`.

| Pemicu / sumber | event_key dasar | Penerima | Judul | Pesan | Link | Ditangani Navbar: sebelum → sesudah |
|---|---|---|---|---|---|---|
| Pengajuan pemesanan / BookingService::create | `booking:b:created` | Pemilik | Pengajuan pemesanan baru | `{nama penyewa} mengajukan pemesanan {nama kos}` | `owner-bookings` | Ya → Ya, tab Pemesanan |
| Pemilik menerima / BookingService::respond | `booking:b:accept` | Penyewa | Hasil pemesanan | `Pemesanan diterima. Tagihan awal tersedia sampai tenggat pembayaran.` | `tenant-bookings` | Hanya membuka dashboard → Ya, memilih tab Pengajuan |
| Pemilik menolak / BookingService::respond | `booking:b:reject` | Penyewa | Hasil pemesanan | `Pemesanan ditolak: {alasan}` | `tenant-bookings` | Hanya membuka dashboard → Ya, memilih tab Pengajuan |
| Pembatalan dengan pembayaran belum pasti / BookingService::cancel | `booking:b:pembatalan_diproses` | Penyewa; pemilik | Pembatalan sedang diperiksa | `Pembatalan pemesanan {kode} menunggu kepastian pembayaran. Kamar tetap ditahan sampai rekonsiliasi selesai.` | Penyewa: `tenant-bookings`; pemilik: `owner-bookings` | Pemicu belum ada → Ya, tab Pengajuan/Pemesanan sesuai peran |
| Pembatalan selesai / BookingService::release, termasuk hasil rekonsiliasi | `booking:b:dibatalkan` | Penyewa; pemilik | Pemesanan dibatalkan | `Pemesanan {kode} dibatalkan. Reservasi dilepas dan tagihan yang belum lunas ditutup.` | Penyewa: `tenant-bookings`; pemilik: `owner-bookings` | Tujuan pemilik keliru → Ya, tab sesuai peran |
| Tenggat konfirmasi/bayar habis / MaintenanceService → BookingService::release | `booking:b:kedaluwarsa` | Penyewa; pemilik | Pemesanan kedaluwarsa | `Pemesanan {kode} kedaluwarsa. Reservasi dilepas dan tagihan yang belum lunas ditutup.` | Penyewa: `tenant-bookings`; pemilik: `owner-bookings` | Tujuan pemilik keliru → Ya, tab sesuai peran |
| Pembayaran awal/bulanan diterima / PaymentService::receipt, dibaca saja | `paid:i` | Penyewa; pemilik | Pembayaran diterima | `Tagihan {periode} lunas. Kuitansi tersedia.` | `tenant-payments` | Tidak → Ya, penyewa: Tagihan; pemilik: Transaksi |
| Pembayaran terlambat setelah alokasi dilepas / PaymentService::receipt, dibaca saja | `paid:i` | Penyewa; pemilik | Pembayaran diterima | `Dana diterima dan memerlukan tindak lanjut refund; kamar tidak dialokasikan.` | `tenant-payments` | Tidak → Ya, tujuan mengikuti peran |
| Tagihan bulanan dibuat / MaintenanceService | `invoice:i:created` | Penyewa | Tagihan sewa bulanan | `Tagihan {periode} tersedia tanpa deposit berulang.` | `tenant-payments` | Tidak → Ya, tab Tagihan |
| Pengingat H-3, H-1, hari jatuh tempo / MaintenanceService | `invoice:i:reminder:{3,1,0}` | Penyewa | Pengingat pembayaran | `Tagihan {periode} jatuh tempo {YYYY-MM-DD HH:mm} WIB.` | `tenant-payments` | Tidak → Ya, tab Tagihan |
| Pengingat keterlambatan 1, 7, 30 hari / MaintenanceService | `invoice:i:reminder:{-1,-7,-30}` | Penyewa | Tagihan terlambat | `Tagihan {periode} jatuh tempo {YYYY-MM-DD HH:mm} WIB.` | `tenant-payments` | Tidak → Ya, tab Tagihan |
| Penyewa mengajukan keluar / LeaseService::request | `exit:e:requested` | Pemilik | Pengajuan keluar kos | `Penyewa mengusulkan keluar pada {tanggal}. Alokasi kamar tetap berlaku sampai keluar fisik.` | `owner-tenants` | Tidak → Ya, tab Penghuni |
| Penyewa menarik pengajuan / LeaseService::withdraw | `exit:e:withdrawn` | Pemilik | Pengajuan keluar ditarik | `Penyewa menarik pengajuan keluar tanggal {tanggal} untuk pemesanan {kode}. Sewa tetap aktif.` | `owner-tenants` | Tidak → Ya, tab Penghuni |
| Keluar disetujui / LeaseService::respond | `exit:e:accept` | Penyewa | Keputusan keluar kos | `Tanggal akhir disetujui: {tanggal}. Kamar baru dilepas setelah keluar fisik.` | `tenant-bookings` | Hanya dashboard → Ya, tab Pengajuan |
| Keluar ditolak / LeaseService::respond | `exit:e:reject` | Penyewa | Keputusan keluar kos | `Pengajuan ditolak: {alasan}` | `tenant-bookings` | Hanya dashboard → Ya, tab Pengajuan |
| Keluar fisik dikonfirmasi / LeaseService::confirm | `lease:s:ended` | Penyewa | Masa sewa selesai | `Kamar dilepas setelah keluar fisik. Keputusan deposit dan bukti pengiriman dana dicatat terpisah.` | `tenant-bookings` | Hanya dashboard → Ya, tab Pengajuan |
| Keputusan deposit, kembali > 0 / LeaseService::deposit | `deposit:d:decision:H({refund:int,deduction:int,reason:string})` | Penyewa | Keputusan deposit | `Pengembalian Rp {nominal format Indonesia} menunggu transfer.` | `tenant-bookings` | Hanya dashboard → Ya, tab Pengajuan |
| Keputusan deposit, kembali = 0 / LeaseService::deposit | `deposit:d:decision:H({refund:int,deduction:int,reason:string})` | Penyewa | Keputusan deposit | `Deposit dipotong sesuai keputusan; tidak ada transfer dana.` | `tenant-bookings` | Hanya dashboard → Ya, tab Pengajuan |
| Transfer deposit berhasil / LeaseService::transfer | `deposit:d:berhasil:{referensi}` | Penyewa | Hasil pengembalian deposit | `Transfer deposit berhasil. Referensi: {referensi}.` | `tenant-bookings` | Hanya dashboard → Ya, tab Pengajuan |
| Transfer deposit gagal / LeaseService::transfer | `deposit:d:gagal:H([referensi atau "",alasan])` | Penyewa | Hasil pengembalian deposit | `Transfer deposit gagal: {alasan}` | `tenant-bookings` | Hanya dashboard → Ya, tab Pengajuan |
| Peringatan pemilik / LeaseService::warning | `arrears:s:hari:warn` | Penyewa | Peringatan tunggakan | `Tagihan {periode} melewati jatuh tempo. Silakan lunasi tagihan.` | `tenant-payments` | Tidak → Ya, tab Tagihan |
| Penjadwalan/perubahan pemutusan / LeaseService::warning | `arrears:s:hari:terminate:H([tanggal,alasan])` | Penyewa | Jadwal akhir sewa | `Sewa dijadwalkan berakhir {tanggal}. Alasan: {alasan}. Kamar tetap dialokasikan sampai keluar fisik.` | `tenant-payments` | Tidak → Ya, tab Tagihan |

## Idempotensi dan batas cakupan

- `BusinessEvents` menambahkan ID penerima dan memakai constraint unik outbox. Worker memakai constraint unik notifikasi per penerima/event serta pengiriman per kanal. Tes memverifikasi pengulangan keduanya tanpa menggandakan notifikasi/pengiriman.
- Keputusan deposit yang sama memakai hash yang sama walaupun urutan parameter atau tipe angka input berbeda. Perubahan jadwal/alasan pemutusan dan alasan transfer gagal memiliki kunci berbeda agar pesan baru tidak hilang.
- Tautan lama `tenant-bookings` untuk pemilik tetap diarahkan ke Pemesanan. Tautan pembayaran `tenant-payments` dari PaymentService diarahkan ke Transaksi untuk pemilik; kode pembayaran tidak diubah.
- Pembatalan sewa terjadwal setelah pembayaran (2a) belum tersedia, sehingga belum mempunyai pemicu notifikasi. Aktivasi sewa terjadwal juga belum memicu notifikasi tersendiri. Pembuatan kasus refund di PaymentService tidak mengirim notifikasi tambahan di luar pesan pembayaran terlambat di atas.
- Butir 2d (penyaringan pengingat berdasarkan status sewa) tidak dikerjakan pada perubahan 2g ini. Pembaruan pengingat di sini hanya memperjelas zona waktu pesan.
- Pengiriman eksternal tidak dicoba. Tes worker menggunakan MessageDelivery mock.

## Verifikasi sesi 2g

- Sebelum perbaikan: lima tes PHP notifikasi gagal; satu tes idempotensi outbox/worker sudah lulus. Tes navigasi gagal karena modul navigasi belum tersedia.
- Setelah perbaikan: `php artisan test` — 40 tes lulus, 321 assertions.
- `node --test tests/frontend/notificationNavigation.test.mjs` — 8 tes lulus.
- `npm run build` — berhasil.
