# Log kontribusi pengajuan dan hunian

Nama: Vito Hendriansyah
NIM: 2401020084
Project: PAPIKOS
Branch: `vito/pengajuan-hunian`

## 1. Lingkup tanggung jawab

Pengajuan dan riwayat pemesanan, keputusan pemilik, pembatalan, reservasi/alokasi kamar, hunian, tagihan bulanan, keluar kos, serta pemicu notifikasi dan diagram terkait. Lingkup tugas bukan bukti bahwa seluruh implementasi awal dikerjakan sendiri.

## 2. Kegiatan yang tercatat pada branch

Log ini menggantikan draf perkiraan Minggu 6. Isinya dibatasi pada sembilan commit perbaikan setelah `d68f932` sampai `4ebc0d6`, semuanya bertanggal 18 Oktober 2026 menurut riwayat Git. Riwayat kode dan dokumen bersama sebelum rentang ini tidak diatribusikan sebagai pekerjaan Vito dalam sesi perbaikan.

| Commit | Pekerjaan yang dapat ditelusuri | Bukti utama |
|---|---|---|
| `2795f4f` | Menyimpan permintaan pengecualian H-30 terpisah dari persetujuan pemilik, menampilkan permintaan dan mengisi awal centang pengecualian. Menambah migrasi baru dan menyelaraskan referensi skema. | LeaseService, StatePresenter, LeaseManagerModal, migrasi, serta tes pengajuan/keputusan dan default data lama. |
| `bac28c8` | Menambah endpoint dan tombol penarikan pengajuan keluar yang masih menunggu pada sewa aktif. Memeriksa penyewa/ID pengajuan, mencatat audit dan notifikasi pemilik, serta menjaga replay tidak memengaruhi pengajuan lain. | LeaseService::withdraw, route/controller, AppContext, dashboard penyewa, dan tes akses/status/replay. |
| `e7a3262` | Menghubungkan link notifikasi ke tab dashboard sesuai peran; merapikan pesan dan event key keputusan deposit, pemutusan dan hasil transfer. Menyusun inventaris pemicu notifikasi pada cakupan saat commit ini. | notificationNavigation.js, Navbar, service hunian, VITO-NOTIFIKASI.md, tes navigasi dan idempotensi event/outbox. |
| `3be9e39` | Memperbaiki pembacaan ulang tenggat/status/attempt scheduler di bawah lock dan respons pembatalan sebelum bayar setelah rekonsiliasi. Menambah kasus cabang pembatalan, replay dan interleaving scheduler. | MaintenanceService, handler pembatalan, serta tes di PapikosWorkflowTest. |
| `961d7f4` | Menampilkan rincian/total tunggakan saat keluar dan deposit; mencatat snapshot tunggakan pada audit keluar fisik; menghentikan pengingat baru pada sewa yang selesai. Tidak menutup utang atau memotong deposit otomatis. | LeaseManagerModal, LeaseService::confirm, MaintenanceService, tes backend/frontend, VITO-KOORDINASI-HUNIAN.md. |
| `0907a13` | Menambah lima kasus regresi kapasitas untuk keluar normal, pemutusan tunggakan, pembatalan sebelum bayar dan interleaving scheduler. Tidak mengubah implementasi kapasitas karena kasus yang diperiksa tidak membuktikan bug. | Penambahan tes room_release_* dan catatan hasil verifikasi kapasitas. |
| `6146ac2` | Memisahkan fungsi murni perhitungan biaya pembatalan terjadwal. Menambah tes seluruh batas tingkat hari, masa tenang tepat 48 jam dan sekitarnya, half-up, zona waktu, batas tanggal mulai, deposit penuh dan kebijakan input. | ScheduledCancellationCalculator dan ScheduledCancellationCalculatorTest. |
| `3611f0c` | Menambah migrasi status sewa dibatalkan dan snapshot kebijakan/hasil; pratinjau server, cancel berbayar, satu kasus refund ditinjau, pelepasan kapasitas, audit/notifikasi, serta perlindungan aktivasi scheduler. Memperbarui skema referensi dan menandai koordinasi REVIEW MEYKY. | BookingService, MaintenanceService, StatePresenter, config, migrasi, tes workflow dan migrasi SQLite. |
| `4ebc0d6` | Mengganti konfirmasi native pembatalan dengan modal pratinjau biaya. Menampilkan nominal/status refund di riwayat penyewa/pemilik dan meminta konfirmasi ulang bila biaya berubah. | CancelBookingModal, CancellationSummary, dashboard, AppContext, tes render dan tes interaksi browser dengan API tiruan. |

## 3. Batas bukti dan koordinasi

Commit mencatat perubahan kode dan tes; log ini tidak menganggap keberadaan tes sebagai bukti bahwa integrasi provider eksternal atau konkurensi MySQL nyata sudah diuji. Tes migrasi menggunakan SQLite; interleaving scheduler bersifat deterministik. Tes browser pembatalan memakai API tiruan. Tidak ada klaim transfer refund nyata, pengujian Midtrans per metode, atau deployment.

PaymentService, MoneyLedger dan FinanceController tidak diubah dalam sembilan commit di atas. Pembatalan terjadwal baru mencatat kasus refund untuk operator, tanpa transfer atau posting pembalikan ledger. Meyky perlu meninjau alokasi refund sebagian, deposit/komisi, syarat pencairan setelah sewa aktif, dana yang telanjur dicairkan, dukungan metode Midtrans dan pencegahan refund ganda. Opsi komisi biaya batal hanya mencatat nominal usulan. Aturan tunggakan terhadap deposit tetap pertanyaan tim; belum diterapkan pemotongan otomatis.

Angka masa tenang, tingkat biaya dan tenggat yang berstatus default konfigurasi adalah parameter usulan; bukan keputusan final kebijakan bisnis. Tidak ada klaim bahwa modul akun, pengelolaan kos, pencarian, pembayaran atau keuangan milik anggota lain diselesaikan oleh Vito.
