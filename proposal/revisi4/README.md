# PAPIKOS Revisi 4

Mulai dari hasil/LAPORAN_REVISI.pdf atau hasil/LAPORAN_REVISI.docx.
Kebutuhan dan teks dokumen: Times New Roman 12 pt. Diagram asli atlas/SVG: 16 px = 12 pt. Gambar Word adalah pratinjau yang dapat diperkecil; gunakan atlas untuk ukuran teks asli.

Urutan laporan: analisis kebutuhan → use case → sequence (SQ, nama berkas SD) → activity (AD) → RAT.
Urutan draw.io/atlas: UCD lengkap + empat tampilan domain, 25 SQ, 25 AD, satu RAT. Total 56 halaman diagram.
Registrasi, login, logout, profil, ganti sandi dan reset terpisah. Tidak ada aktor Pengguna Terdaftar. Registrasi include identitas/OTP; pengurutan jarak extend pencarian secara bersyarat. Decision menunjukkan pilihan eksklusif; tidak ada fork paralel untuk pilihan layanan.
RAT adalah skema relasional fisik 29 tabel: semua kolom, tipe, PK/FK, NULL/NOT NULL, 34 pemetaan FK dan kardinalitas. Kode Rxx pada FK merujuk daftar relasi pada gambar. Jumlah FK aktual tercatat di VALIDASI.json.

Artefak: hasil/ATLAS_DIAGRAM.pdf, hasil/DIAGRAM_LENGKAP.drawio, hasil/KEBUTUHAN_REVISI.docx, hasil/TRACEABILITY.csv, hasil/VALIDASI.json. Sumber: uml/*.puml, uml/*.svg, katalog-use-case.json, kamus-data.json dan schema.sql. UCD/RAT memakai layout.py dan AD memakai activity_layout.py untuk tata letak final; render PlantUML saja tidak mempertahankan layout manual.

Rebuild: python generate.py; render uml/*.puml memakai PlantUML; python activity_layout.py; node tidy.mjs; python build.py; node check-layout.mjs; node render.mjs; python finalize.py. Browser headless membutuhkan izin sesuai sandbox lingkungan.
