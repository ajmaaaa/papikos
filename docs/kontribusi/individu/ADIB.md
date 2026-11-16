# Log Kontribusi Minggu 6

Nama: Adib Farhan Sihombing

NIM: 2401020090

Project: PAPIKOS

---

## 1. Pembagian Tugas Saya

Saya bertanggung jawab pada modul **Pengelolaan Kos**, meliputi:

1. Form tambah/edit kos: nama, alamat, tipe, peraturan, fasilitas, harga, deposit, tipe kamar
2. Foto kos, lokasi/koordinat, kapasitas kamar, dan pengarsipan kos
3. Verifikasi kos oleh admin serta diagram pengelolaan kos (SK07, SK08, SQ07, SQ08, AD07, AD08)

---

## 2. Kegiatan Minggu 6

### 2.1 Menyiapkan lingkungan tes dan build (commit `5cc3aec`, 2026-10-18)

- Membuat `tests/Feature/KosManagementTest.php` (397 baris, 10 tes)
- Cakupan tes: simpan kos baru, upload foto, validasi field wajib, nama tipe kamar duplikat, kepemilikan lintas pemilik, konflik versi, batas kapasitas vs alokasi, pengarsipan, persetujuan admin, penolakan tanpa alasan
- Semua 10 tes lulus: `Tests: 10 passed (53 assertions)`
- `npm run build` berhasil: 1923 modul, tanpa error

### 2.2 Perbaikan tampilan form kos pada layar 360 px (commit `cbf28d5`, 2026-10-18)

- File: `src/components/owner/KosFormModal.jsx` (18 insertion, 13 deletion)
- Tab bar: tambah `overflow-x-auto` dan `shrink-0` agar dapat digeser di mobile
- Tombol hapus foto: hapus `opacity-0 group-hover:opacity-100` sehingga selalu terlihat di layar sentuh
- Footer form: ubah ke `flex-wrap` agar tidak terpotong di lebar sempit
- Input koordinat lat/lng: tinggi dinaikkan dari `h-9` ke `h-11` (44 px, sesuai target sentuh minimum)
- Input harga/deposit/kapasitas tipe kamar: tinggi dari `h-9` ke `h-10` (40 px)
- Tinjauan kode; belum diuji visual di browser karena browser tidak dapat dijalankan di lingkungan ini [CEK]

### 2.3 Melengkapi panel verifikasi admin (commit `dfb6d42`, 2026-10-18)

- File: `src/pages/AdminDashboardPage.jsx` (12 insertion, 1 deletion)
- Tambah tampilan deposit (`rt.depositAmount`) di daftar tipe kamar pada kartu verifikasi (FR11)
- Tambah tampilan koordinat `lat`/`lng` numerik 6 desimal di header kartu verifikasi (FR11)
- Tambah peringatan merah *"⚠ Koordinat belum diisi"* jika `lat`/`lng` null
- Validasi alasan penolakan wajib di klien (`<textarea required>`) dan server (`verifyKos`) sudah ada sebelumnya — tidak diubah

### 2.4 Implementasi FR12: hanya perubahan material yang memicu verifikasi ulang (commit `5353977`, 2026-10-18)

- File: `app/Http/Controllers/MarketplaceController.php` (19 insertion, 4 deletion di fungsi `saveKos`)
- Field material yang memicu reset ke `menunggu`: nama, alamat, kecamatan, tipe, koordinat (lat/lng), tambah/hapus tipe kamar, perubahan harga atau deposit per tipe kamar
- Field non-material (tidak memicu verifikasi ulang): deskripsi, peraturan, kontak, kelurahan, foto, fasilitas, kapasitas
- Notifikasi admin (`BusinessEvents::notify`) hanya dikirim saat `$materialChanged` bernilai benar
- File: `tests/Feature/KosManagementTest.php` (88 insertion) — tambah tes 11 dan 12:
  - Tes 11: edit deskripsi+kontak pada kos terverifikasi → status tetap `terverifikasi`, `terlihat = true`
  - Tes 12: naikkan harga pada kos terverifikasi → status kembali `menunggu`, `terlihat = false`
- Semua 12 tes lulus: `Tests: 12 passed (74 assertions)`

### 2.5 Penyesuaian teks diagram SK08 (commit `2bb23dc`, 2026-10-18)

- File: `build-laporan/sumber/LAPORAN_PAPIKOS.md` (1 insertion, 1 deletion)
- Baris 398, kalimat "Hasil" SK08 diperbarui:
  - Tambah: *"langsung tayang"* (sesuai kode `verifyKos` yang selalu set `terlihat = true` saat disetujui)
  - Tambah: *"admin meninjau lokasi (koordinat), tipe kamar (harga, deposit, kapasitas), dan foto sebelum memutuskan"* (sesuai penambahan di Langkah 3)
- File SVG diagram (`SQ07.svg`, `SQ08.svg`, `AD07.svg`, `AD08.svg`) tidak diubah karena berformat biner render; sumber PlantUML tidak tersedia di repositori [CEK]

### 2.6 Tinjauan konsistensi ketersediaan kamar (tanpa commit, 2026-10-18)

- Memeriksa view `ketersediaan`, `BookingService::availability()`, `StatePresenter`, `DetailPage`, `OwnerDashboardPage`, dan `KosFormModal`
- Kesimpulan: tidak ada perbedaan formula antar komponen; semua `availableRooms` bersumber dari satu view
- Temuan: teks deskriptif di `DetailPage` dan `KosFormModal` menyebut "penghuni aktif" padahal formula juga mengurangi sewa terjadwal dan hold; belum diperbaiki, menunggu keputusan [CEK]
- Lima pertanyaan diajukan ke Vito dan telah dijawab (V1–V5); tidak ada perubahan kode yang diperlukan dari modul saya berdasarkan jawaban tersebut

---

## 3. File yang Diubah Minggu Ini

| File | Commit | Keterangan |
|---|---|---|
| `tests/Feature/KosManagementTest.php` | `5cc3aec`, `5353977` | Dibuat baru (10 tes), lalu +2 tes (tes 11–12) |
| `src/components/owner/KosFormModal.jsx` | `cbf28d5` | Perbaikan tampilan 360 px |
| `src/pages/AdminDashboardPage.jsx` | `dfb6d42` | Deposit, koordinat, peringatan di panel verifikasi |
| `app/Http/Controllers/MarketplaceController.php` | `5353977` | Logika perubahan material FR12 |
| `build-laporan/sumber/LAPORAN_PAPIKOS.md` | `2bb23dc` | Perbaikan teks SK08 |

---

## 4. Hasil Pengujian

| Waktu | Perintah | Hasil |
|---|---|---|
| Commit `5cc3aec` | `php artisan test --filter=KosManagementTest` | 10 passed, 53 assertions |
| Commit `5353977` | `php artisan test --filter=KosManagementTest` | 12 passed, 74 assertions |
| Commit `cbf28d5` | `npm run build` | ✓ 1923 modules, 1.82s |
| Commit `dfb6d42` | `npm run build` | ✓ 1923 modules |
| Commit `5353977` | `npm run build` | ✓ built in 1.32s |

---

## 5. Fokus Berikutnya

- Perbaikan teks deskriptif ketersediaan di `DetailPage` dan `KosFormModal` (temuan #1 Langkah 6) jika disetujui
- Penambahan tampilan batas minimum kapasitas di form edit kos (temuan #3 Langkah 6) jika disetujui
- Mengikuti keputusan tim tentang definisi occupancy rate (V5)
