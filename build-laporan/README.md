# Build laporan PAPIKOS

Folder ini berisi seluruh bahan untuk membangun laporan, terpisah dari hasil pada `../laporan/`. Build tidak membutuhkan Laravel, database, folder `docs/`, atau generator lama.

Dari root proyek, siapkan Node.js 22.12+, Python 3, dan browser Chromium/Chrome/Brave. Font Times New Roman perlu tersedia agar tata letak sama dengan laporan yang disertakan.

```sh
npm ci
python3 -m venv build-laporan/.venv
build-laporan/.venv/bin/pip install -r build-laporan/requirements.txt
build-laporan/.venv/bin/python build-laporan/build.py
```

Jika browser tidak terdeteksi otomatis, tentukan lokasinya:

```sh
BROWSER_PATH=/usr/bin/brave build-laporan/.venv/bin/python build-laporan/build.py
```

Hasil hanya `laporan/LAPORAN_PAPIKOS.pdf` dan `laporan/LAPORAN_PAPIKOS.docx`. Markdown, 52 SVG diagram, dan CSS berada pada `sumber/`; ubah bahan tersebut lalu jalankan build kembali. Gambar sementara dan HTML berada di `.build/` yang diabaikan Git. Python dependency `pypdf` digunakan untuk pemeriksaan PDF; `python-docx` untuk Word. Puppeteer menggunakan dependency dan lockfile aplikasi.

Untuk mengekspor ke folder lain:

```sh
build-laporan/.venv/bin/python build-laporan/build.py --output /tmp/laporan-papikos
```

PDF memakai ukuran halaman asli setiap diagram. Word memakai pratinjau gambar dan Times New Roman 12 pt. Judul SQ/AD tetap satu halaman dengan gambar. Registrasi singkat tanpa NIK/HP, login email dengan OTP opsional, penautan Google dari pengaturan akun, kos tersimpan, riwayat pengajuan, dan alur pemesanan tanpa syarat identitas sudah tercakup dalam sumber laporan.
