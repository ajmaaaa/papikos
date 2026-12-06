# Tangkapan Layar UI/UX PAPIKOS

Tangkapan layar tampilan PAPIKOS terbaru (commit `199f337`, 6 Desember 2026) sebagai acuan desain UI dan UX. Semua layar diambil dari aplikasi yang berjalan di Brave, memakai database MySQL terpisah berisi data demo (`PapikosDemoSeeder`), bukan data pengguna asli.

| Folder | Ukuran layar | Keterangan |
|---|---|---|
| [`desktop/`](desktop/) | 1440 × 900 | Halaman penuh; modal diambil sebatas layar |
| [`mobile/`](mobile/) | 390 × 844, skala 2× | Halaman penuh; modal diambil sebatas layar |

Kedua folder memakai nama berkas yang sama.

## Daftar layar

| Berkas | Peran | Layar |
|---|---|---|
| `01-beranda` | Pengunjung | Beranda |
| `02-pencarian` | Pengunjung | Pencarian kos dengan filter, radius jarak, dan daftar |
| `03-detail-kos` | Pengunjung | Detail kos: galeri, fasilitas, tipe kamar, lokasi, ulasan |
| `04-galeri-foto` | Pengunjung | Penampil galeri foto |
| `05-masuk` | Pengunjung | Modal masuk (email + sandi, atau Google) |
| `06-lupa-kata-sandi` | Pengunjung | Modal atur ulang kata sandi |
| `07-daftar` | Pengunjung | Modal daftar akun (manual atau Google) |
| `10-penyewa-kos-tersimpan` | Penyewa | Dasbor: Kos Tersimpan |
| `10-penyewa-pengajuan-hunian` | Penyewa | Dasbor: Pengajuan & Hunian |
| `10-penyewa-tagihan-kuitansi` | Penyewa | Dasbor: Tagihan & Kuitansi |
| `10-penyewa-pengaduan` | Penyewa | Dasbor: Pengaduan & Bantuan |
| `11-pengaturan-akun` | Penyewa | Modal Pengaturan Akun (foto profil, data diri, Google, sandi) |
| `12-ajukan-pemesanan` | Penyewa | Modal pengajuan pemesanan kamar |
| `20-pemilik-laporan-keuangan` | Pemilik | Dasbor: Laporan & Keuangan |
| `20-pemilik-kos-saya` | Pemilik | Dasbor: Kos Saya |
| `20-pemilik-pemesanan-masuk` | Pemilik | Dasbor: Pemesanan Masuk |
| `20-pemilik-penghuni-aktif` | Pemilik | Dasbor: Penghuni Aktif |
| `20-pemilik-riwayat-transaksi` | Pemilik | Dasbor: Riwayat Transaksi |
| `21-form-kos` | Pemilik | Modal pendaftaran kos baru |
| `30-admin-ringkasan` | Admin | Ringkasan & Metrik, termasuk panel keuangan |
| `30-admin-verifikasi-kos` | Admin | Verifikasi Kos |
| `30-admin-kelola-kos` | Admin | Kelola Kos (penurunan iklan) |
| `30-admin-banding-kos` | Admin | Banding Kos |
| `30-admin-kelola-pengguna` | Admin | Kelola Pengguna |
| `30-admin-moderasi-ulasan` | Admin | Moderasi Ulasan |
| `30-admin-resolusi-sengketa` | Admin | Resolusi Sengketa |

## Catatan

- Data demo berisi beberapa pemesanan dan transaksi saja, jadi beberapa tab (misalnya Banding Kos dan Resolusi Sengketa) tampil dalam keadaan kosong.
- Pada dasbor penyewa, "Jatuh Tempo Tagihan" masih menampilkan tanggal mentah (`2026-11-06T16:59:59+00:00`). Ini kekurangan tampilan yang perlu dirapikan pada desain.
