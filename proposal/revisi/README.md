# Paket revisi rancangan PAPIKOS

Revisi 2, 11 Oktober 2026. Seluruh diagram putih dengan teks/garis hitam.

- `hasil/LAPORAN_REVISI.pdf`: laporan lengkap dengan spesifikasi, audit dan diagram.
- `hasil/LAPORAN_REVISI.docx`: versi Word yang dapat diedit.
- `LAPORAN_REVISI.html`: laporan dengan gambar SVG yang dapat dibuka/perbesar.
- `hasil/ATLAS_DIAGRAM.pdf`: 55 diagram ukuran penuh dengan bookmark; gunakan ini untuk membaca diagram yang lebar/panjang.
- `hasil/DIAGRAM_LENGKAP.drawio`: 55 halaman objek vektor/teks native yang dapat diedit di diagrams.net.
- `uml/*.puml`: sumber UML semantik utama; `*.svg`/`*.png`: hasil render.
- `hasil/KEBUTUHAN_REVISI.docx`: salinan kebutuhan yang disinkronkan; file kebutuhan di root juga telah direvisi.
- `hasil/TRACEABILITY.csv`: pemetaan setiap FR ke UC/AD/SD.
- `katalog-use-case.json`: katalog 20 UC yang dipakai generator.
- `kamus-data.json` dan `schema.sql`: model relasi 29 tabel dan constraint referensi.
- `hasil/VALIDASI.json`: hasil pemeriksaan model; bukan bukti pengujian produksi.
- `referensi/`: metadata video dan salinan baseline sebelum revisi.

Jumlah: 4 UCD domain, 20 AD + 20 SD use case, 3 AD + 3 SD proses internal, 5 RAT. AUTO adalah proses internal, bukan use case baru. Semua 49 FR dan 29 NFR tetap tercakup. Video dipelajari melalui subtitle otomatis Indonesia, khususnya 01:19–01:21; sumber notasi UML dan kontrak Midtrans dijelaskan dalam laporan.

Draw.io merupakan konversi vektor hasil layout PlantUML: tiap bentuk/label dapat diedit, tetapi garis/arahan hasil konversi tidak mempunyai attachment semantik source/target. Untuk perubahan alur/relasi, edit PlantUML lalu render ulang. Untuk koreksi lokal posisi/teks, draw.io dapat dipakai langsung. Jangan mengedit output lalu menjalankan generator tanpa memindahkan perubahan ke sumber.

Rebuild, dengan Python 3 + python-docx + pypdf, Java, jar PlantUML 1.2026.8, serta Node/Puppeteer/Brave tersedia:

```sh
python3 docs/revisi/generate_support.py
python3 docs/revisi/synchronize_sources.py
java -Djava.awt.headless=true -jar /tmp/plantuml.jar -tsvg docs/revisi/uml/*.puml
python3 docs/revisi/build_artifacts.py
python3 docs/revisi/validate.py
node docs/revisi/render.mjs
python3 docs/revisi/finalize_artifacts.py
```

Script sinkronisasi mempertahankan backup awal; renderer dapat memerlukan izin browser di luar sandbox. Jar adalah dependency lokal yang diunduh, bukan kode aplikasi. Tidak ada perubahan kode prototipe React; celah implementasinya didokumentasikan secara eksplisit. PDF sumber lama tetap tersedia di folder docs.
