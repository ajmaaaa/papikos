# Pertanyaan koordinasi Pengajuan & Hunian

## Butir 2a — pembatalan terjadwal dan koordinasi keuangan

**Status sekarang:** pembatalan lunas membutuhkan konfirmasi pratinjau terbaru. Ledger menyesuaikan hak pemilik, komisi dan titipan deposit; pencairan lama yang melebihi hak tersisa dicatat sebagai `koreksi`. Pencairan ditahan saat sewa terjadwal. Setelah pembatalan, sisa biaya batal hanya dapat dicairkan ketika refund berhasil atau tidak diperlukan. Refund dan pencairan dicatat operator dengan bukti; jalur per metode Midtrans belum diuji dengan provider.

**Catatan awal untuk Meyky (sebelum integrasi):**

Pembatalan terjadwal membuat satu `kasus_refund` berstatus `ditinjau` dengan nominal sewa pertama + deposit - biaya batal. Tidak ada transfer, posting ledger, atau perubahan status tagihan lunas. Deposit kembali penuh dalam nominal kasus tersebut dan tidak dibuka sebagai pengembalian deposit terpisah. Snapshot hasil menyimpan biaya, nominal kembali, kasus refund, dan usulan komisi bila diaktifkan.

Perlu ditinjau sebelum operator menyelesaikan refund: pembalikan `utang_pemilik`, `deposit_titipan`, dan komisi untuk refund sebagian; syarat payout hanya setelah sewa aktif; dana yang sudah dicairkan; pencegahan refund ganda dari gateway; dan dukungan refund per metode Midtrans. `FinanceController` saat ini hanya menjalankan alokasi balik otomatis untuk refund penuh. Opsi `commission_on_fee` mencatat nominal komisi usulan, belum mengalokasikannya di ledger. Titik integrasi diberi komentar `REVIEW MEYKY`; PaymentService, MoneyLedger, dan FinanceController tidak diubah.

## Butir 2d — tunggakan dan deposit

Untuk Meyky dan tim: apakah tunggakan boleh diperhitungkan terhadap deposit? Jika boleh, siapa yang menyetujui, apa batas dan urutan penyelesaiannya, serta bagaimana pencatatannya pada ledger dan bukti pengembalian?

Belum ada keputusan yang diterapkan. Modal pemilik menampilkan setiap tagihan belum lunas beserta periode, jatuh tempo, nominal, dan totalnya ketika mengelola keluar fisik maupun deposit. Konfirmasi keluar tetap dapat dilakukan dengan tunggakan. Tagihan lama tidak ditutup atau dihapus; snapshot ID tagihan dan total belum lunas dicatat pada audit keluar fisik. Nilai deposit dan ledger tidak berubah saat konfirmasi keluar, dan potongan pada form deposit tetap dimulai dari nol.

Pengingat baru hanya dibuat untuk pemesanan berjalan dan sewa terjadwal/aktif. Event pengingat yang sudah dibuat saat sewa aktif tetap menjadi riwayat; tidak dihapus. Kode pembayaran, ledger, dan kebijakan pemotongan deposit tidak diubah.

## Butir 2e — hasil verifikasi kapasitas

Lima kasus regresi langsung lulus dengan implementasi pelepasan yang ada. View `ketersediaan` dan pembacaan dengan lock memberikan jumlah alokasi/reservasi/kamar tersedia yang sama untuk keluar normal, pemutusan karena tunggakan, pembatalan sebelum bayar (langsung dan setelah rekonsiliasi), serta interleaving keluar fisik dengan scheduler. Replay konfirmasi keluar tidak membebaskan kapasitas yang sudah dipakai penyewa baru. Tidak ada reservasi `ditahan`/`direkonsiliasi` tersisa pada pemesanan yang selesai atau dibatalkan dalam alur yang diuji.

Tidak dilakukan perbaikan kode kapasitas atau migrasi untuk 2e karena tidak ditemukan kegagalan. Pembatalan yang diuji adalah pemesanan sebelum bayar; status sewa `dibatalkan` belum tersedia dan tetap termasuk pekerjaan 2a yang belum dikerjakan. Interleaving diuji secara deterministik di SQLite, bukan konkurensi row lock MySQL secara bersamaan.

Status sewa `dibatalkan` kemudian ditambahkan bersama alur pembatalan terjadwal di butir 2a.
