# DESIGN.md — Marketplace Kost Tanjungpinang

> Format token-spec + component-spec ini mengikuti pola dari repo populer `voltagent/awesome-design-md` (token warna/tipografi/spasi per brand, semantic description ala Stitch) dan `kelasdev/product-documentation` (DESIGN.md standar industri + anti-pattern list, referensi "Impeccable"). Referensi arah visual: pola desain listing/marketplace modern yang bersih dan padat informasi tapi tetap lega (kelas yang sama dengan produk seperti Airbnb, Mamikos, atau listing property modern lain) — bukan meniru satu brand secara identik, tapi mengambil prinsip: netral, kontras tinggi, tipografi kuat, whitespace disiplin.

Dipakai bersama [PRD.md](PRD.md) sebagai konteks tunggal saat generate UI di Stitch AI / coding agent.

---

## 1. Design Philosophy

| Prinsip | Penjelasan |
|---|---|
| Trust-first | Marketplace menyangkut uang & tempat tinggal — visual harus terasa aman, jelas, tidak norak. |
| Content-first | Foto kos, harga, dan lokasi adalah hal yang paling dicari pengguna — UI tidak boleh mengalihkan perhatian dari itu. |
| Scan-ability | Pengunjung tinggi & beragam ("siapa saja") → informasi harus bisa dipindai cepat tanpa membaca detail. |
| Disiplin, bukan dekoratif | Tidak ada elemen visual yang hanya "mempercantik" tanpa fungsi (no gradient, no ornamen, no icon warna-warni). |

## 2. Anti-Pattern Checklist (WAJIB dipatuhi sebelum UI dianggap selesai)

| # | Anti-pattern | Aturan pengganti |
|---|---|---|
| 1 | Warna tabrakan, palet tidak kontras | Maksimal 1 warna aksen + skala netral (§3). Semua kombinasi teks/bg wajib lolos kontras AA (≥4.5:1 teks biasa, ≥3:1 teks besar). |
| 2 | Gradient ungu / kebanyakan gradient | Tidak ada gradient dekoratif di mana pun. Semua permukaan solid flat. Penekanan pakai shadow tipis (§6), bukan gradient. |
| 3 | Badge: bg pudar tapi border solid warna-warni | Badge hanya 2 gaya (§7.3): *solid* atau *soft*, tidak pernah dicampur, tidak pernah pakai border berwarna beda dari bg. |
| 4 | Tata letak tidak rapi | Semua komponen menempel ke grid 12 kolom & skala spasi (§4). Tidak ada elemen di luar grid. |
| 5 | Font sembarangan | Maksimal 2 font family (§5), hierarki lewat weight/size, bukan ganti-ganti font. |
| 6 | Garis divider di dalam card/list | Pemisah antar-item di dalam card/list pakai spasi/whitespace, bukan garis. Divider hanya untuk pemisah antar-section besar. |
| 7 | Icon warna-warni | Semua icon monokrom, ikut `currentColor` dari teks sekitarnya. |
| 8 | Titik dekoratif (•) di depan heading/label | Tidak ada bullet dekoratif menempel di heading atau label icon. |
| 9 | Tanda pisah "—"/"--" di UI copy | Ganti dengan kalimat pendek terpisah atau titik dua. |
| 10 | Layout monoton & berantakan | Variasi ukuran section boleh (hero besar, list konsisten), tapi tetap dalam grid, bukan acak. |
| 11 | Label berlebihan | Satu elemen = satu label. Tidak ada duplikasi info (icon + label + tooltip yang bilang hal sama). |
| 12 | Label "eyebrow" di atas heading paling atas section | Heading pertama halaman langsung jadi judul utama, tanpa label kecil di atasnya kecuali breadcrumb yang memang fungsional. |

## 3. Color System

Skala 50–900 per warna (dipakai konsisten, bukan hex acak per komponen).

### 3.1 Neutral (dominan di seluruh UI)

| Token | Hex | Pemakaian |
|---|---|---|
| `--neutral-0` | `#FFFFFF` | Background utama, card di atas surface |
| `--neutral-50` | `#FAFAFA` | Background alternatif section |
| `--neutral-100` | `#F4F4F5` | Surface card, input bg |
| `--neutral-200` | `#E4E4E7` | Border tipis |
| `--neutral-400` | `#A1A1AA` | Placeholder, icon non-aktif |
| `--neutral-600` | `#71717A` | Teks sekunder, metadata |
| `--neutral-800` | `#27272A` | Teks utama alternatif |
| `--neutral-900` | `#18181B` | Heading, teks utama |

### 3.2 Accent (satu warna aksen saja — teal gelap, netral & profesional, bukan ungu)

| Token | Hex | Pemakaian |
|---|---|---|
| `--accent-50` | `#F0FDFA` | Background hover tipis pada item terpilih |
| `--accent-100` | `#CCFBF1` | Background badge soft aksen |
| `--accent-500` | `#0F766E` | CTA utama, link, ikon aktif |
| `--accent-600` | `#0B5C56` | Hover state CTA |
| `--accent-700` | `#084D48` | Active/pressed state CTA |

### 3.3 Semantic (status)

| Token | Hex | Arti |
|---|---|---|
| `--success-500` | `#15803D` | Tersedia, lunas, disetujui |
| `--success-100` | `#DCFCE7` | Background badge soft success |
| `--warning-500` | `#B45309` | Menunggu, menunggak |
| `--warning-100` | `#FEF3C7` | Background badge soft warning |
| `--danger-500` | `#B91C1C` | Ditolak, gagal, error |
| `--danger-100` | `#FEE2E2` | Background badge soft danger |

**Aturan kontras (checklist #1):** kombinasi teks di atas warna apa pun wajib dicek — teks putih hanya di atas warna 500–700, teks gelap (`--neutral-900`) hanya di atas warna 50–200.

## 4. Spacing, Grid & Breakpoints

**Skala spasi (4px base):** `4, 8, 12, 16, 24, 32, 48, 64, 96`

**Grid:** 12 kolom, gutter 24px, max container width 1280px (desktop), padding sisi 16px (mobile) / 24px (tablet) / 64px (desktop, sebagai margin di luar container).

**Breakpoints:**

| Nama | Lebar | Kolom aktif |
|---|---|---|
| Mobile | 360–767px | 4 kolom |
| Tablet | 768–1023px | 8 kolom |
| Desktop | ≥1024px | 12 kolom |

**Jarak antar-section vertikal:** minimal 64px (desktop) / 40px (mobile) — halaman harus terasa lega, bukan padat (lawan dari checklist #10).

## 5. Typography

**Font tunggal:** Inter (fallback: `system-ui, sans-serif`). Tidak ada font kedua — hierarki dibentuk dari size + weight (checklist #5).

| Level | Size / Line-height | Weight | Pemakaian |
|---|---|---|---|
| Display | 40px / 48px | 700 | Hero headline halaman utama |
| H1 | 32px / 40px | 700 | Judul halaman |
| H2 | 24px / 32px | 600 | Judul section |
| H3 | 18px / 26px | 600 | Judul card, nama kos di listing |
| Body-Large | 16px / 26px | 400 | Deskripsi penting, harga |
| Body | 15px / 24px | 400 | Teks utama |
| Small | 13px / 20px | 400 | Metadata, caption, timestamp |
| Label | 13px / 18px | 500 | Label form, badge |

Tidak ada all-caps kecuali kode status pendek (mis. "AKTIF", "LUNAS").

## 6. Elevation & Radius

| Token | Value | Pemakaian |
|---|---|---|
| `--radius-sm` | 8px | Input, badge, button kecil |
| `--radius-md` | 12px | Card |
| `--radius-lg` | 16px | Modal, sheet |
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Card default |
| `--shadow-md` | `0 4px 12px rgba(0,0,0,0.08)` | Card hover, dropdown |
| `--shadow-lg` | `0 12px 32px rgba(0,0,0,0.12)` | Modal |

Tidak ada shadow berwarna (mis. shadow tint aksen) — semua shadow netral hitam transparan tipis.

## 7. Komponen (detail + state)

### 7.1 Button

| Varian | Default | Hover | Active | Disabled |
|---|---|---|---|---|
| Primary | bg `accent-500`, teks putih | bg `accent-600` | bg `accent-700` | bg `neutral-200`, teks `neutral-400` |
| Secondary | border `neutral-200`, teks `neutral-900`, bg transparan | border `neutral-400` | bg `neutral-100` | teks `neutral-400` |
| Ghost | teks `accent-500`, tanpa bg/border | bg `accent-50` | bg `accent-100` | teks `neutral-400` |

Radius `--radius-sm`, padding 12px 20px (desktop), tinggi minimum 44px (mobile, aturan tap target §9). Satu CTA primer per layar/section.

### 7.2 Input & Form Field

- Label di atas input (bukan placeholder-as-label), 8px jarak label-ke-input.
- Border `neutral-200` default → `accent-500` saat fokus (ring 2px `accent-100`) → `danger-500` saat error, dengan pesan error di bawah field (bukan tooltip).
- Tinggi input 44px, radius `--radius-sm`, padding horizontal 12px.
- Jarak antar-field dalam satu form: 16px. Jarak antar-grup field: 32px (bukan garis pemisah — checklist #6).

### 7.3 Badge / Status Tag

Dua gaya saja, tidak pernah dicampur:
- **Solid** — bg warna 500 penuh, teks putih. Dipakai untuk status paling penting (mis. "Kedaluwarsa").
- **Soft** — bg warna 100 (tint 10%), teks & icon warna 500-700 yang sama, **tanpa border** (atau border transparan). Dipakai untuk status umum (tersedia, menunggu, tunggakan, dll).

Radius `--radius-sm`, padding 4px 10px, font Label.

### 7.4 Kartu Listing Kos

Struktur vertikal (bukan dipisah garis, dipisah margin 8px):

```
┌─────────────────────────────┐
│  [Foto kos, rasio 4:3]      │
│                               │
├─────────────────────────────┤  ← padding 16px mulai di sini
│  Nama Kos                    │  H3
│  Kecamatan, jarak 1.2 km     │  Body Small, neutral-600
│  [Badge: Putri] [Badge: AC]  │  Badge soft
│  Rp 850.000 /bulan           │  Body-Large, bold, neutral-900
│  ★ 4.8 (32 ulasan)           │  Small, icon monokrom
└─────────────────────────────┘
```

Card radius `--radius-md`, shadow `--shadow-sm` default → `--shadow-md` saat hover (tanpa mengubah warna border).

### 7.5 Navigasi

- Header sticky, tinggi 72px: logo kiri, search bar tengah (lebar 480px di desktop, full-width saat search page aktif di mobile), avatar/menu akun kanan.
- Tidak ada mega-menu berlapis. Kategori (tipe kos, wilayah) ditampilkan sebagai chip horizontal scrollable di bawah header pada halaman pencarian, bukan dropdown bertingkat.

### 7.6 Filter Panel (halaman pencarian)

- Desktop: sidebar kiri lebar 280px, tiap grup filter (harga, tipe, fasilitas) dipisah jarak vertikal 24px, bukan garis.
- Mobile: filter jadi bottom sheet full-width dipicu tombol "Filter" di atas hasil.

### 7.7 Tabs (dashboard pemilik/admin)

- Underline aktif setebal 2px warna `accent-500`, teks tab aktif `neutral-900` bold, tab non-aktif `neutral-600`. Tidak ada background pill berwarna untuk tab non-aktif.

### 7.8 Modal / Dialog

- Radius `--radius-lg`, shadow `--shadow-lg`, max-width 480px, padding 24px, overlay `rgba(0,0,0,0.4)` tanpa blur berlebihan.

### 7.9 Toast / Notifikasi Singkat

- Muncul dari atas-kanan, radius `--radius-sm`, ikon status monokrom + teks singkat, auto-dismiss 4 detik, warna latar sesuai semantic soft (§3.3).

### 7.10 Empty State

- Icon monokrom besar (48px) + heading singkat + 1 kalimat penjelasan + 1 CTA. Tidak ada ilustrasi berwarna-warni.

## 8. Layout Halaman Kunci (wireframe struktur)

### 8.1 Homepage

```
[ Header: logo | search bar | akun ]
[ Hero: headline singkat + search bar besar ]
[ H2: "Kos populer di Tanjungpinang" ]
[ Grid kartu listing 3 kolom (desktop) / 1 kolom (mobile) ]
[ H2: "Cari berdasarkan kecamatan" — chip wilayah ]
[ Footer: tautan bantuan, tentang, kontak ]
```

### 8.2 Halaman Pencarian / Hasil

```
[ Header ]
[ Search bar + filter chip aktif ]
[ Sidebar filter (280px) | Grid hasil (kartu listing, sort dropdown di atas) ]
[ Pagination di bawah, gaya angka + panah, tanpa garis divider antar-item ]
```

### 8.3 Detail Kos

```
[ Header ]
[ Galeri foto (grid 1 besar + 4 kecil, klik untuk lightbox) ]
[ Kolom kiri (8/12): nama kos, rating, deskripsi, fasilitas (grid icon+label), peraturan, peta lokasi ]
[ Kolom kanan (4/12, sticky): card harga + pilih tipe kamar + tombol "Pesan Kamar" ]
[ Section ulasan: rata-rata rating besar + daftar ulasan (card per ulasan, tanpa divider garis) ]
```

### 8.4 Dashboard Pemilik

```
[ Sidebar kiri: menu (Kos Saya, Pemesanan, Pembayaran, Laporan, Pengaduan) ]
[ Konten kanan: ringkasan kartu (jumlah kos aktif, pendapatan bulan ini, tunggakan) ]
[ Tabel/list di bawah sesuai menu terpilih ]
```

### 8.5 Dashboard Admin

```
[ Sidebar: Verifikasi Kos, Pengguna, Ulasan, Pengaduan, Statistik ]
[ Statistik ringkas atas (kartu angka besar) ]
[ Tabel antrean verifikasi / moderasi dengan aksi cepat (setuju/tolak) ]
```

## 9. Iconography & Imagery

- Icon set tunggal, stroke-based (mis. Lucide), monokrom, 20px (UI) / 24px (aksi utama).
- Foto kos: rasio konsisten (4:3 kartu, 16:9 hero detail), tanpa overlay gradient di atas foto, kompresi wajar agar sesuai NFR kinerja.

## 10. Accessibility

- Kontras teks minimal AA (4.5:1 body, 3:1 heading besar).
- Semua elemen interaktif bisa diakses keyboard, tab order logis mengikuti urutan visual.
- Alt text wajib untuk semua foto kos.
- Target sentuh minimal 44×44px di mobile untuk semua tombol/link.

## 11. Motion

- Transisi singkat 150–200ms ease-out untuk hover/fokus (warna, shadow). Tidak ada animasi masuk/keluar yang berlebihan (parallax, bounce) — marketplace ini soal kepercayaan & kecepatan, bukan showcase animasi.

## 12. Voice & Microcopy

- Bahasa Indonesia, langsung, tanpa jargon.
- Tidak memakai tanda pisah "—"/"--" (checklist #9) — pecah jadi kalimat pendek.
- Satu CTA per aksi, teks tombol kata kerja jelas (mis. "Pesan Kamar", bukan "Klik di sini").
