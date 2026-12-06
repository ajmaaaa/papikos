# Arsip Proposal dan Sumber Diagram PAPIKOS

> **Kode proposal terbaru tidak ada di folder ini.** Versi terbaru (6 Desember 2026) ada di [`build-laporan/`](../build-laporan/):
>
> | Berkas | Isi |
> |---|---|
> | [`build-laporan/sumber/LAPORAN_PAPIKOS.md`](../build-laporan/sumber/LAPORAN_PAPIKOS.md) | Teks proposal/laporan (Markdown) |
> | [`build-laporan/sumber/uml/`](../build-laporan/sumber/uml/) | Kode 52 diagram (UCD, SQ, AD, RAT) dalam format SVG yang diedit langsung |
> | [`build-laporan/sumber/laporan.css`](../build-laporan/sumber/laporan.css) | Gaya halaman (Times New Roman 12 pt, A4) |
> | [`build-laporan/build.py`](../build-laporan/build.py), `markdown_html.py`, `render.mjs` | Pembangun PDF dan DOCX; cara pakai di [`build-laporan/README.md`](../build-laporan/README.md) |
>
> Hasil build ada di [`laporan/LAPORAN_PAPIKOS.pdf`](../laporan/LAPORAN_PAPIKOS.pdf) dan `.docx`. Untuk memperbaiki diagram, edit SVG di `build-laporan/sumber/uml/`; daftar diagram yang perlu disesuaikan ada di [`CATATAN_PERUBAHAN.md`](../CATATAN_PERUBAHAN.md) bagian 4.

Folder ini hanya **arsip** dokumen proposal/perancangan versi sebelumnya (revisi terakhir 12 Oktober 2026) beserta kode sumber diagramnya dalam PlantUML (`.puml`) dan draw.io. Isinya disalin dari folder kerja lokal `docs/` (yang tidak dilacak Git) tanpa diubah.

## Isi

| Folder | Isi |
|---|---|
| `dokumen-awal/` | Analisis kebutuhan awal, daftar kebutuhan fungsional/non-fungsional revisi, dan PDF *Laporan Design Sistem Project Kos Kelompok 2* |
| `revisi/` | Revisi 2 (11 Oktober 2026): 55 sumber PlantUML (`uml/*.puml`), skrip Python/Node pembangun laporan, kamus data, katalog use case, skema SQL, PDF laporan dan atlas diagram |
| `revisi3/` | Revisi 3: 12 use case, 26 sumber PlantUML, skrip pembangun dan skema |
| `revisi4/` | Revisi 4: 56 sumber PlantUML, skrip tata letak dan validasi, `KEBUTUHAN.md`, PDF laporan dan atlas |
| `revisi5/` | Revisi 5: 51 sumber PlantUML (`uml/`) dan 26 versi presentasi (`presentation-uml/`), skrip pembangun, RAT MySQL, `KEBUTUHAN.md`, `LAPORAN_PAPIKOS.md` |
| `hasil/` | Paket hasil akhir revisi 5: 26 sumber PlantUML, `DIAGRAM_LENGKAP.drawio`, `LAPORAN_PAPIKOS.md`, kamus data, katalog use case, ketertelusuran (`TRACEABILITY.csv`), skema SQL, serta PDF laporan, atlas, dan pembagian tugas |

Jenis berkas yang disertakan: `.puml`, `.drawio`, `.py`, `.mjs`, `.md`, `.json`, `.sql`, `.csv`, dokumen kebutuhan `.docx`, dan PDF final. Hasil render (`.png`, `.svg`, `.html`), halaman atlas per gambar, berkas Word laporan yang besar, arsip ZIP, dan cache Python tidak disertakan karena bisa dibangun ulang dari sumbernya.

## Membangun ulang diagram

Sumber diagram memakai PlantUML:

```sh
java -Djava.awt.headless=true -jar plantuml.jar -tsvg proposal/revisi5/uml/*.puml
```

Skrip pembangun ditulis untuk lokasi lama `docs/<revisi>/`. Beberapa perintah dan tautan di dalamnya masih menyebut `docs/...` (misalnya `revisi/finalize_artifacts.py`, `revisi5/finalize.py` yang menulis ke `docs/hasil`). Jalankan dari salinan di `docs/` atau sesuaikan jalurnya terlebih dahulu. Folder revisi saling merujuk sebagai saudara (`revisi5/generate.py` membaca `../revisi4`), jadi struktur folder ini perlu dipertahankan.

## Catatan

- Isi folder ini menggambarkan rancangan **sebelum** perubahan 6 Desember 2026 (CAPTCHA, verifikasi KTP/NIK, foto lewat URL, dan sebagainya). Perbedaannya dengan aplikasi sekarang dicatat di [`CATATAN_PERUBAHAN.md`](../CATATAN_PERUBAHAN.md).
