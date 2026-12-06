from pathlib import Path
import json,re,xml.etree.ElementTree as ET
from vector_tools import md_to_html,svg_to_drawio
BASE=Path(__file__).resolve().parent;ROOT=BASE.parent.parent
cat=json.loads((BASE/'katalog-use-case.json').read_text())
dictionary=json.loads((BASE/'kamus-data.json').read_text())
ordered=([BASE/'uml'/'UCD-PAPIKOS.svg']+sorted((BASE/'uml').glob('UCD-0*.svg'))+
 sorted((BASE/'uml').glob('SD-*.svg'))+sorted((BASE/'uml').glob('AD-*.svg'))+[BASE/'uml'/'RAT-PAPIKOS.svg'])
for p in ordered:
 if 'Syntax Error' in p.read_text():raise RuntimeError('Syntax error '+p.name)
draw=ET.Element('mxfile',host='app.diagrams.net',type='device')
for p in ordered:svg_to_drawio(p,draw)
ET.ElementTree(draw).write(BASE/'hasil'/'DIAGRAM_LENGKAP.drawio',encoding='utf-8',xml_declaration=True)

old=(BASE.parent/'revisi'/'LAPORAN_DASAR.md').read_text()
prd=(ROOT/'PRD.md').read_text()
req=prd[prd.index('## 7. Functional Requirements'):prd.index('## 9. Traceability')]
req=re.sub(r'^### 7\.\d+ (.*)$',r'### \1',req,flags=re.M)
req=req.replace('## 7. Functional Requirements (lengkap)','### Kebutuhan fungsional (FR-01 sampai FR-49)').replace('## 8. Non-Functional Requirements (lengkap)','### Kebutuhan non-fungsional (NFR-01 sampai NFR-29)')
req=re.sub(r'^### 8\.\d+ (.*)$',r'### \1',req,flags=re.M)
text=old.split('## 1.')[0].replace('Revisi 2','Revisi 4')
text+='''## 1. Tujuan, ruang lingkup, dan urutan laporan

PAPIKOS mempertemukan pencari dan pemilik kos di Tanjungpinang. Analisis kebutuhan disajikan lebih dahulu, diikuti aturan bisnis, use case, sequence diagram (SQ; kode berkas SD), activity diagram (AD), dan relasi antar tabel (RAT). Diagram dikelompokkan berdasarkan jenis; sequence dan activity tidak diselang-selingkan.

Registrasi, login, logout, ubah profil, ganti sandi, dan reset sandi mempunyai tujuan dan kondisi tersendiri. Katalog berisi 22 tujuan utama serta tiga perilaku pendukung: verifikasi identitas, verifikasi OTP, dan urutkan berdasarkan jarak. Masing-masing mempunyai spesifikasi, satu SQ, dan satu AD. Satu UCD lengkap dilengkapi empat tampilan domain dari model yang sama untuk membaca asosiasi lebih mudah; satu RAT lengkap memuat 29 tabel.

Teks laporan, tabel dan judul memakai Times New Roman 12 pt. Teks diagram pada atlas PDF/SVG berukuran 16 px, setara 12 pt pada skala asli. Gambar pada Word merupakan pratinjau yang dapat mengecil; atlas ukuran asli menjadi acuan membaca diagram. Pembesaran tidak mengurangi ketajaman SVG dan PDF vektor.

## 2. Analisis kebutuhan

Kebutuhan fungsional diurutkan FR-01 sampai FR-49; kebutuhan non-fungsional NFR-01 sampai NFR-29. Nomor kebutuhan dipertahankan agar keterlacakan terhadap sumber tetap utuh. Satu FR dapat dipenuhi beberapa use case; pemisahan FR-06 ke profil, ganti sandi dan reset tidak mengubah nomor FR.

'''+req
text+='''
## 3. Aktor dan batas sistem

| Aktor | Tanggung jawab |
|---|---|
| Pengunjung | Registrasi, reset sandi, dan pencarian publik. |
| Penyewa | Login dan layanan akun, mencari kos, memesan, membayar, mengajukan keluar, memberi ulasan dan pengaduan. |
| Pemilik Kos | Login dan layanan akun, mengelola kos, menanggapi pesanan, penghuni dan deposit, laporan dan pengaduan. |
| Admin | Login dan layanan akun, mengelola pengguna, verifikasi kos, moderasi, penanganan pengaduan dan laporan. |
| Midtrans | Sistem eksternal yang berinteraksi pada pembayaran. |

Aktor Pengguna Terdaftar dihapus. Hak layanan bersama dinyatakan melalui asosiasi langsung Penyewa, Pemilik Kos dan Admin. Pengunjung adalah peran sebelum autentikasi; Penyewa dan Pemilik Kos adalah peran bisnis, sehingga tidak perlu generalisasi yang hanya menyatakan status login. Admin tidak diregistrasikan lewat formulir publik.

UCD menyajikan sudut pandang layanan bisnis. Layanan identitas, gateway OTP, layanan pesan, peta dan media tampil sebagai partisipan eksternal pada SQ/AD yang relevan. Penjadwal dan worker tetap berada di dalam sistem, bukan aktor manusia. Aktor manusia dibagi di kiri dan kanan batas sistem; Midtrans berada di kanan.

## 4. Audit notasi dan tata letak

| Temuan revisi sebelumnya | Koreksi |
|---|---|
| Registrasi/login/logout/profil digabung dalam Kelola akun | UC-01 sampai UC-06 dipisahkan sesuai tujuan. |
| Banyak pilihan layanan bercabang lebar | Pilihan eksklusif memakai rangkaian decision dengan guard; tidak memakai fork untuk pilihan. |
| Pengguna Terdaftar membuat hierarki aktor membingungkan | Aktor tersebut dihapus; asosiasi peran langsung. |
| Tidak ada include/extend yang membantu menjelaskan perilaku | Registrasi include identitas dan OTP; pengurutan jarak extend pencarian jika dipilih. |
| AD dan SQ disajikan bergantian | Seluruh SQ berada pada bagian 7; seluruh AD pada bagian 8; RAT bagian 9. |
| Font dan ukuran berbeda-beda | Times New Roman 12 pt untuk dokumen dan 16 px untuk diagram ukuran asli. |
| Pertanyaan di diamond terlalu panjang | Diamond diperbesar, teks dibungkus, dan konektor menghindari bentuk/guard. |
| RAT hanya menonjolkan entitas dan sebagian atribut | Skema fisik menampilkan seluruh kolom, tipe, PK/FK, nullability dan pemetaan FK. |

Decision memilih tepat satu cabang yang guard-nya terpenuhi; merge menggabungkan jalur alternatif tanpa menunggu semuanya. Fork memulai jalur paralel, sedangkan join menyinkronkan jalur tersebut. Banyak panah keluar tanpa decision/fork yang sesuai dapat mengubah makna alur. Semua alur pilihan dalam dokumen ini bersifat eksklusif, bukan paralel.

Asosiasi aktor ke use case berupa garis penuh tanpa kepala panah. Include berupa garis putus-putus dengan panah terbuka dari use case dasar ke perilaku wajib yang disertakan. Extend berupa garis putus-putus dari perluasan ke use case dasar, dengan kondisi serta extension point. Login adalah prasyarat layanan terlindungi, bukan include yang harus dieksekusi ulang pada setiap layanan. Tidak semua simbol UML wajib dipakai; generalisasi aktor hanya digunakan bila pewarisan peran benar-benar diperlukan. [OMG UML 2.5.1](https://www.omg.org/spec/UML/2.5.1/PDF), [include IBM](https://www.ibm.com/docs/en/dma?topic=diagrams-include-relationships), [extend IBM](https://www.ibm.com/docs/en/dma?topic=diagrams-extend-relationships).

SQ menunjukkan urutan waktu dari atas ke bawah, lifeline putus-putus, activation bar, pesan sinkron, balasan putus-putus serta fragmen alt/opt. Aktivasi antarmuka dan layanan mencakup interaksi; aktivasi basis data dan layanan eksternal mencakup tiap permintaan. Activity memakai initial node, final node, aksi bersudut lengkung, swimlane, decision/merge dan guard. Guard Tidak mengakhiri tindakan ketika akses tidak sah.

RAT bukan nama diagram baku UML. Di sini RAT berarti skema relasional fisik: objeknya tabel dan kolom SQL, dengan PK/FK serta kardinalitas. ERD fisik dapat memakai bentuk serupa; kemiripan bentuk tidak otomatis membuat RAT salah. ERD konseptual menekankan entitas dan hubungan bisnis, sedangkan skema ini memetakan kolom FK nyata ke kunci induk. Garis penuh pada RAT berarti pemetaan FK, tanpa makna alur proses atau klaim identifying/non-identifying. [Model data fisik IBM](https://www.ibm.com/docs/en/ida/9.1.1?topic=modeling-physical-data-models).

## 5. Aturan bisnis, status, dan integritas

'''
# Preserve detailed rules and contracts, but omit stale use-case IDs/layout claims.
business=old[old.index('## 5. Aturan bisnis'):old.index('## 8. RAT')]
business=re.sub(r'^## (\d+)\. (.*)$',r'### \2',business,flags=re.M)
business=re.sub(r'^### 7\.(\d+) (.*)$',r'#### \2',business,flags=re.M)
text+=business
text+='\n## 6. Use case diagram dan spesifikasi\n\nUrutan nomor mengikuti akun, kos, pemesanan, pembayaran, hunian, layanan pendukung dan subperilaku. Empat tampilan domain menggunakan UC yang sama dengan diagram lengkap, bukan katalog terpisah.\n\n'
for p in ordered:
 if p.stem.startswith('UCD'):text+=f'![{p.stem}: Use Case Diagram](uml/{p.name})\n\n'
text+='| ID | Tujuan | Aktor utama | Kebutuhan | SQ | AD |\n|---|---|---|---|---|---|\n'
for c in cat:
 k=c['id'];text+=f'| {k} | {c["title"]} | {", ".join(c["actors"])} | {", ".join(f"FR-{f:02}" for f in c["fr"])} | SD-{k} | AD-{k} |\n'
text+='''
| Relasi | Arah | Makna |
|---|---|---|
| include | UC-01 ke UC-23 | Registrasi memanggil verifikasi identitas; kegagalan mengakhiri registrasi. |
| include | UC-01 ke UC-24 | Registrasi yang lolos identitas harus memverifikasi OTP sebelum akun aktif. |
| extend | UC-25 ke UC-10 | Urutkan berdasarkan jarak disisipkan pada extension point pengurutan hasil jika opsi jarak dipilih. |

'''
for c in cat:
 text+=f'### {c["id"]}. {c["title"]}\n\nPrasyarat: {c["pre"]}\n\nHasil: {c["post"]}\n\n'
 for a in c['alternatives']:text+='- '+a+'\n'
 text+='\n'
for prefix,number,label in [('SD',7,'Sequence diagram (SQ)'),('AD',8,'Activity diagram (AD)')]:
 text+=f'\n## {number}. {label}\n\nDiagram diurutkan UC-01 sampai UC-25; ID sama dengan katalog use case.\n'
 for c in cat:text+=f'\n### {prefix}-{c["id"]}. {c["title"]}\n\n![{prefix}-{c["id"]}: {c["title"]}](uml/{prefix}-{c["id"]}.svg)\n'
text+='''
## 9. Relasi antar tabel (RAT)

Satu skema lengkap berikut memuat seluruh 29 tabel, seluruh kolom dan seluruh relasi foreign key dari schema.sql. Angka di dekat ujung garis menjelaskan jumlah baris terkait: 1 berarti satu wajib; 0..1 berarti opsional; 0..* berarti nol sampai banyak. Kardinalitas anak menjadi 0..1 ketika kolom FK mempunyai UNIQUE tunggal tanpa kondisi parsial. Label kolom pada garis menunjukkan FK anak yang mengacu PK induk.

![RAT-PAPIKOS: skema relasional fisik](uml/RAT-PAPIKOS.svg)

### Kamus data dan constraint

'''
for e in dictionary:
 text+=f'#### {e["table"]}\n\n| Kolom | Tipe | Kunci | Nullability | Referensi |\n|---|---|---|---|---|\n'
 for c in e['columns']:
  f=next((f for f in e['fks'] if f['column']==c['name']),None)
  text+=f'| {c["name"]} | {c["type"]} | {"PK" if c["pk"] else "FK" if f else "Atribut"} | {"NOT NULL" if c["required"] or c["pk"] else "NULL"} | {f["target"]+"."+f["target_column"] if f else "-"} |\n'
 for u in e['unique']:text+='\nUNIQUE: '+', '.join(u['columns'])+(' (parsial: '+str(u['partial'])+')' if u['partial'] else '')+'.\n'
text+='\n## 10. Keterlacakan dan pemeriksaan\n\nTRACEABILITY.csv menghubungkan seluruh 49 FR ke UC, SQ dan AD. VALIDASI.json mencatat jumlah artefak, urutan, font, integritas FK dan pemeriksaan tata letak. Hasil tersebut adalah pemeriksaan dokumen/model, bukan pengujian integrasi aplikasi produksi.\n'
implementation=old[old.index('## 11. Status implementasi'):old.index('## 12.')]
implementation=re.sub(r'^## 11\.', '###',implementation,flags=re.M)
text+=implementation
text=text.replace('—',';').replace('→',' ke ').replace('↔',' dua arah ').replace('–',' sampai ')
(BASE/'LAPORAN_REVISI.md').write_text(text)
css='''*{box-sizing:border-box}html{background:white;color:black}body{max-width:1150px;margin:auto;padding:32px;font:12pt/1.5 "Times New Roman",serif}h1,h2,h3,h4,table,figcaption,li,a,code{font-family:"Times New Roman",serif;font-size:12pt}h1,h2,h3,h4{font-weight:bold;line-height:1.4;break-after:avoid}h2{margin-top:30px}p{text-align:justify}table{border-collapse:collapse;width:100%;margin:15px 0}th,td{border:1px solid black;padding:7px;vertical-align:top}tr{break-inside:avoid}figure{margin:24px 0;text-align:center}figure img{max-width:100%;height:auto}figcaption{margin:14px 0}a{color:black;overflow-wrap:anywhere}@page{size:A4;margin:20mm}@media print{body{max-width:none;padding:0}figure{break-before:page;break-after:page;margin:0}h2{break-before:page}}'''
for p in ordered:
 root=ET.parse(p).getroot();w=float(root.get('width').replace('px',''));h=float(root.get('height').replace('px',''))
 page='sheet'+p.stem.replace('-','')
 css+=f'@page {page}{{size:{w+100}px {h+160}px;margin:40px 50px 60px}}@media print{{figure#{p.stem}{{page:{page};width:{w}px}}figure#{p.stem} img{{width:{w}px;max-width:none;height:{h}px}}}}'
(BASE/'LAPORAN_REVISI.html').write_text('<!doctype html><html lang="id"><meta charset="utf-8"><title>PAPIKOS Revisi 4</title><style>'+css+'</style><body>'+md_to_html(text)+'</body></html>')
(BASE/'KEBUTUHAN.md').write_text('# Analisis Kebutuhan PAPIKOS - Revisi 4\n\n'+req)
print('Built report, ordered draw.io, requirements source.')
