from pathlib import Path
import json,re,html,xml.etree.ElementTree as ET,shutil
from vector_tools import color,svg_to_drawio,md_to_html
BASE=Path(__file__).resolve().parent;OLD=BASE.parent/'revisi';ROOT=BASE.parent.parent
NS='{http://www.w3.org/2000/svg}'
cat=json.loads((BASE/'katalog-use-case.json').read_text())

# Apply a visible activity frame and boxed lane headings to the PlantUML geometry.
for p in (BASE/'uml').glob('*.svg'):
    raw=p.read_text()
    if 'Syntax Error' in raw:raise RuntimeError(p.name)
    raw=re.sub(r'#[0-9A-Fa-f]{3,8}\b',lambda m:color(m[0]),raw)
    if p.stem.startswith('AD-'):
        root=ET.fromstring(raw)
        vertical=[e for e in root.iter(NS+'line') if e.get('x1')==e.get('x2')]
        maximum=max(float(e.get('y2'))-float(e.get('y1')) for e in vertical)
        lanes=[e for e in vertical if float(e.get('y2'))-float(e.get('y1'))>=maximum*.95]
        if len(lanes)<2:raise RuntimeError('Missing lane boundaries '+p.name)
        left=min(float(e.get('x1')) for e in lanes);right=max(float(e.get('x1')) for e in lanes)
        top=min(float(e.get('y1')) for e in lanes);bottom=max(float(e.get('y2')) for e in lanes)
        frame=f'<g data-papikos="swimlane-frame"><rect x="{left}" y="{top}" width="{right-left}" height="{bottom-top}" fill="none" stroke="#000000" stroke-width="1.5"/><line x1="{left}" y1="{top+22}" x2="{right}" y2="{top+22}" stroke="#000000" stroke-width="1.5"/></g>'
        raw=raw.replace('</svg>',frame+'</svg>')
    p.write_text(raw)

draw=ET.Element('mxfile',{'host':'app.diagrams.net','type':'device','version':'26.0.0'})
svgs=sorted((BASE/'uml').glob('*.svg'))
for p in svgs:svg_to_drawio(p,draw)
ET.ElementTree(draw).write(BASE/'hasil'/'DIAGRAM_LENGKAP.drawio',encoding='utf-8',xml_declaration=True)

def clean(t):
    return t.replace('—',';').replace('–',' sampai ').replace('→','kemudian').replace('↔','beralih dua arah ke').replace('->','kemudian')

# Preserve the detailed business audit, while replacing the previous diagram organisation.
text=(OLD/'LAPORAN_DASAR.md').read_text().split('## 13.')[0]
text=text.replace('Revisi 2','Revisi 3').replace('revisi 2','revisi 3')
start=text.index('Revisi memusatkan model')
end=text.index('\nAlur inti:',start)
text=text[:start]+'''Revisi ini menyajikan satu use case diagram PAPIKOS berisi 12 tujuan utama dan satu RAT lengkap. Detail registrasi, login, logout dan perubahan profil menjadi skenario dalam tujuan Kelola akun. Pengajuan, tanggapan dan pembatalan merupakan variasi Kelola pemesanan. Pemberian dan moderasi ulasan serta pengajuan dan penanganan pengaduan tetap dibedakan menurut peran di dalam skenario masing-masing.

Setiap UC memiliki satu activity diagram dan satu sequence diagram dengan ID yang sama. Total artefak utama adalah 26 diagram: satu UCD, satu RAT, 12 AD dan 12 SD. Tidak ada pemecahan UCD/RAT menjadi beberapa tampilan utama. Pengiriman pesan, tagihan berkala dan rekonsiliasi tetap menjadi proses internal yang dijelaskan pada SD serta aturan bisnis.'''+text[end:]
start=text.index('Seluruh diagram memakai')
end=text.index('\n## 2.',start)
text=text[:start]+'''Seluruh diagram memakai latar putih, garis hitam dan tipografi yang sama. SD menggunakan kepala lifeline persegi panjang, garis kehidupan putus-putus, activation bar putih bertepi hitam, panah pesan sinkron berujung penuh, pesan asinkron berujung terbuka dan balasan putus-putus berujung terbuka. AD memakai aktivitas bersudut lengkung, initial node, activity final, decision/merge belah ketupat dan guard. Batas luar dan kotak nama swimlane ditampilkan dengan jelas.

Satu RAT memuat seluruh 29 tabel dan relasi FK. Untuk menjaga keterbacaan, tabel pada gambar menampilkan PK, seluruh FK dan atribut inti; kamus data memuat seluruh atribut beserta tipe dan constraint. Nomor dan simbol pada gambar digunakan untuk pemodelan, bukan sebagai pengganti kalimat penjelasan dalam laporan.'''+text[end:]
text=text.replace('AUTO-01 sampai AUTO-03','proses internal pendukung').replace('AUTO-01 s.d. AUTO-03','proses internal pendukung')
start=text.index('UC-04 dan UC-16')
end=text.index('\n## 4.',start)
text=text[:start]+'''Penyederhanaan dilakukan pada tingkat tujuan pengelolaan. Rincian tiap operasi disimpan sebagai skenario, bukan dihapus. Diagram bisnis menampilkan aktor manusia dan Midtrans yang terlibat langsung dalam pemesanan/pembayaran. Layanan identitas, OTP, pesan, peta dan media sebagai partisipan teknis ditampilkan pada SD yang relevan. Pembatasan sudut pandang aktor ini dijelaskan, sehingga diagram bisnis tidak dipenuhi komponen implementasi.

Pengguna Terdaftar adalah peran umum bagi Penyewa, Pemilik Kos dan Admin. Generalisasi pada diagram mengarahkan segitiga kosong ke peran umum; ketiga peran mewarisi layanan akun, notifikasi dan laporan sesuai izin masing-masing. Pengunjung tidak mewarisi akses pengguna terdaftar, tetapi dapat mengakses registrasi/reset dan pencarian publik.

Login menjadi prasyarat pada layanan terlindungi. Include hanya tepat untuk perilaku yang benar-benar selalu digunakan oleh use case induk; extend menggambarkan perluasan bersyarat. Rancangan ini tidak menambahkan hubungan tersebut hanya untuk memperbanyak simbol. Fork/join tidak dipakai pada alur serial. Pilihan dokumentasi satu pasangan AD/SD per UC menjaga keterlacakan dan bukan ketentuan jumlah diagram yang diwajibkan UML.'''+text[end:]
text=text.replace('Katalog 20 tujuan dalam empat domain','Katalog 12 tujuan dalam satu diagram')
text=text.replace('UC-01, UC-02, UC-03 dengan kontrak tersendiri','Skenario registrasi, masuk dan keluar pada UC-01 dipisahkan dengan kondisi')
text=text.replace('Dua puluh','Dua belas').replace('20 tujuan','12 tujuan').replace('20 UC','12 UC')
text=text.replace('Lima RAT mencakup relasi keseluruhan dan empat tampilan domain. Entitas yang muncul di beberapa tampilan adalah tabel yang sama, bukan duplikasi tabel.','Satu RAT menampilkan seluruh tabel dan semua FK. Entitas tidak diduplikasi dalam beberapa tampilan.')
text=text.replace('RAT dibagi menurut domain dan menyediakan tampilan relasi keseluruhan.','RAT lengkap disajikan dalam satu gambar.')
text=text.replace('AUTO adalah','Otomasi adalah')
text=text.replace('otomasi sebagai AUTO','otomasi sebagai proses internal').replace('antarfom','antarform')

# Replace the old screen IDs with the new business goal catalogue.
start=text.index('| UC | Layar yang tersedia')
end=text.index('\n## 11.',start)
ui={1:('Register, OTP, Login, Profile, ForgotPassword, Logout','Skenario terpisah; identitas/OTP, sesi dan token reset divalidasi.'),
2:('Admin pengguna','Peran admin, alasan status, perlindungan admin terakhir.'),
3:('Pemilik kos dan KosForm','Hak milik, kapasitas, lokasi/foto, revisi material dan arsip.'),
4:('Admin verifikasi','Tinjau versi, keputusan dan alasan penolakan.'),
5:('Beranda, pencarian, detail','Kos publik sah, filter, izin lokasi, rating terlihat dan keadaan kosong.'),
6:('BookingModal, pemesanan penyewa/pemilik','Ajukan, terima/tolak dan batal memiliki syarat serta hasil berbeda.'),
7:('Tagihan, Snap, kuitansi','Invoice per periode, token backend, webhook sah dan status server.'),
8:('MoveOutModal, penghuni, deposit','Pengajuan, keputusan, keluar efektif dan transfer deposit dipisahkan.'),
9:('Pusat notifikasi','Penerima sendiri, status baca dan pengiriman kanal terpisah.'),
10:('Riwayat, laporan pemilik, statistik admin','Lingkup peran, ledger, deposit dan payout faktual; ekspor aman.'),
11:('ReviewModal dan admin ulasan','Satu ulasan per sewa selesai; moderasi beralasan; rating terlihat.'),
12:('DisputeModal dan admin pengaduan','Pihak transaksi, bukti privat, klarifikasi, hasil dan alasan.')}
matrix='| UC | Layar yang tersedia / target | Perilaku yang diselaraskan |\n|---|---|---|\n'
for i,(screen,behaviour) in ui.items():matrix+=f'| UC-{i:02} | {screen} | {behaviour} |\n'
text=text[:start]+matrix+text[end:]
text=text.replace('pasangan 20 UC/AD/SD','pasangan 12 UC/AD/SD')
text=text.replace('sesuai pada hasil/VALIDASI.json','sesuai pada hasil/VALIDASI.json')
text=text.replace('Seluruh AD/SD tertaut dengan ID yang sama.','Seluruh AD/SD tertaut dengan ID yang sama.')

text+='''
## 13. Aturan notasi dan dasar pilihan penyajian

UML tidak mengharuskan satu proyek memiliki hanya satu gambar, dan tidak mengharuskan semua simbol muncul. Untuk kebutuhan laporan ini dipilih satu UCD dan satu RAT utama. Satu use case diagram tetap berisi beberapa use case; satu oval tidak dapat mewakili seluruh tujuan platform dengan jelas. Aktivitas dan SD mengikuti tingkat tujuan yang sama, sedangkan variasi operasi dibedakan melalui guard serta fragmen kondisi.

Acuan resmi yang diperiksa adalah OMG UML 2.5.1. Bagian 15.3.4 menjelaskan initial/final, fork/join dan decision/merge. Bagian 15.6.4 menjelaskan swimlane dengan nama dalam kotak. Bagian 17.2.4.4 menjelaskan execution specification berupa persegi panjang tipis di lifeline. Bagian 18.1 membahas use case. Balok eksekusi ditampilkan ketika partisipan sedang menjalankan perilaku, bukan hiasan pada setiap garis. [Spesifikasi UML 2.5.1](https://www.omg.org/spec/UML/2.5.1/PDF).

RAT merupakan model relasional, bukan salah satu jenis diagram UML. Notasi yang dipilih adalah crow's foot dengan kardinalitas dan optionalitas. Semua tabel memakai primary key surrogate; FK tidak menjadi bagian dari primary key anak. Oleh sebab itu relasi digambar non-identifying dengan garis putus-putus. Satu wajib, nol atau satu, dan nol atau banyak dijelaskan dalam legenda, sehingga garis tidak disalahartikan sebagai pesan atau arah proses. [Dokumentasi relasi MySQL Workbench](https://dev.mysql.com/doc/workbench/en/wb-relationship-tools.html).

Video yang diberikan ditinjau ulang melalui subtitle Indonesia pada bagian 01:19 sampai 01:21. Pembahasan fitur besar mendukung penyederhanaan tujuan; rincian antarlayar tidak diangkat menjadi oval baru. Video tidak dijadikan dasar klaim bahwa setiap proyek wajib hanya satu diagram atau semua notasi wajib muncul. [Video referensi](https://www.youtube.com/watch?v=J_5rAwpuYWw).

## 14. Use case diagram dan katalog

![Use Case Diagram PAPIKOS](uml/UCD-PAPIKOS.svg)

| ID | Tujuan utama | Aktor | Kebutuhan | Activity | Sequence |
|---|---|---|---|---|---|
'''
for c in cat:
    k=c['id'];text+=f'| {k} | {c["title"]} | {", ".join(c["actors"])} | {", ".join(f"FR-{n:02}" for n in c["fr"])} | AD-{k} | SD-{k} |\n'
text+='\n## 15. Spesifikasi, activity dan sequence\n'
for c in cat:
    k=c['id'];text+=f'\n### {k}. {c["title"]}\n\n'
    text+='Aktor: '+', '.join(c['actors'])+'.\n\n'
    for scenario in c['scenarios']:
        text+=f'#### {scenario["title"]}\n\nPrasyarat: {scenario["pre"]}\n\nHasil: {scenario["post"]}\n\n'
        for a in scenario['alternatives']:text+='- '+a+'\n'
        text+='\n'
    text+=f'![Activity Diagram {k}. {c["title"]}](uml/AD-{k}.svg)\n\n![Sequence Diagram {k}. {c["title"]}](uml/SD-{k}.svg)\n'
text+='\n## 16. Relasi antar tabel lengkap\n\nSeluruh 29 tabel dan semua relasi FK berada pada satu gambar berikut. Atribut yang tidak dicetak pada gambar tetap tercantum lengkap di kamus data.\n\n![Relasi Antar Tabel PAPIKOS](uml/RAT-PAPIKOS.svg)\n'
text+='\n## 17. Kamus data lengkap\n'
for e in json.loads((BASE/'kamus-data.json').read_text()):
    text+=f'\n### {e["table"]}\n\n| Kolom | Tipe | Kunci dan wajib |\n|---|---|---|\n'
    for c in e['columns']:
        fk=next((f for f in e['fks'] if f['column']==c['name']),None)
        key='PK' if c['pk'] else f'FK mengacu {fk["target"]}.{fk["target_column"]}' if fk else 'Atribut'
        text+=f'| {c["name"]} | {c["type"]} | {key}; {"wajib" if c["required"] or c["pk"] else "opsional"} |\n'
text+='\n## 18. Kebutuhan lengkap\n\n'
prd=(ROOT/'PRD.md').read_text()
text+=prd[prd.index('## 7. Functional Requirements'):prd.index('## 9. Traceability')].replace('## 7.','### 7.').replace('## 8.','### 8.').replace('### 7.1','#### 7.1')
text+='\n## 19. Hasil pemeriksaan\n\nRincian pemeriksaan terdapat pada hasil/VALIDASI.json. Pemeriksaan simbol, aktivasi, pasangan diagram, kardinalitas dan layout dilakukan terpisah dari skenario referensi transaksi. Hasil ini tidak dinyatakan sebagai pengujian aplikasi produksi.\n'
text=clean(text)
(BASE/'LAPORAN_REVISI.md').write_text(text)

css='''
*{box-sizing:border-box}html{background:white;color:black}body{max-width:1100px;margin:auto;padding:32px;font:11pt/1.5 "Times New Roman",serif}h1,h2,h3,h4{font-family:Arial,sans-serif;line-height:1.25}h1{font-size:24pt}h2{font-size:16pt;margin-top:32px}h3{font-size:13pt}h4{font-size:11pt}p{text-align:justify}table{width:100%;border-collapse:collapse;font:9pt/1.4 Arial,sans-serif;margin:15px 0}th,td{border:1px solid black;padding:6px;vertical-align:top}a{color:black}figure{margin:24px 0;text-align:center}figure img{max-width:100%;height:auto}figcaption{font:10pt Arial,sans-serif;margin:10px 0}li{margin:5px 0}
@page{size:A4;margin:17mm 16mm 19mm} @page diagram{size:A3 landscape;margin:15mm} @media print{body{max-width:none;padding:0;font-size:10.5pt}h2,h3,h4{break-after:avoid}tr{break-inside:avoid}figure{page:diagram;break-before:page;break-after:page;display:flex;flex-direction:column;justify-content:center;height:262mm;margin:0}figure img{max-width:390mm;max-height:245mm;object-fit:contain}figcaption{flex-shrink:0}a{overflow-wrap:anywhere}}
'''
# Technical diagram sheets keep the same native font size instead of shrinking onto A4.
for p in svgs:
    root=ET.fromstring(p.read_text());w=float(root.get('width').replace('px',''));h=float(root.get('height').replace('px',''))
    page='sheet'+re.sub('[^A-Za-z0-9]','',p.stem)
    css+=f'\n@page {page}{{size:{w+90}px {h+130}px;margin:30px 45px 55px}}'
    css+=f'\n@media print{{figure#{p.stem}{{page:{page};width:{w}px;height:auto;margin:0}}figure#{p.stem} img{{width:{w}px;max-width:none;max-height:none;height:{h}px}}}}'
(BASE/'LAPORAN_REVISI.html').write_text('<!doctype html><html lang="id"><meta charset="utf-8"><title>Laporan PAPIKOS Revisi 3</title><style>'+css+'</style><body>'+md_to_html(text)+'</body></html>')

# Sync references in source documents to the new catalogue, without renumbering requirements.
prd=re.sub(r'\n## 14\. Baseline UML[\s\S]*','',prd)
prd=prd.replace('Baseline rancangan revisi 2','Baseline rancangan revisi 3')
prd=clean(prd)+'''\n## 14. Baseline rancangan revisi 3

Satu use case diagram memuat 12 tujuan utama, UC-01 sampai UC-12. Setiap tujuan mempunyai satu AD dan satu SD. Satu RAT menampilkan seluruh tabel dan relasi FK; atribut lengkap tersedia di kamus data. Aktivasi SD, simbol decision/merge dan bingkai swimlane mengikuti notasi yang dijelaskan pada [laporan revisi 3](docs/revisi3/LAPORAN_REVISI.md). Semua 49 FR dan 29 NFR tetap tercakup.
'''
(ROOT/'PRD.md').write_text(prd)
design=(ROOT/'DESIGN.md').read_text().replace('UC-01 s.d. UC-20','UC-01 sampai UC-12').replace('docs/revisi/LAPORAN_REVISI.md','docs/revisi3/LAPORAN_REVISI.md')
(ROOT/'DESIGN.md').write_text(clean(design))

from docx import Document
from docx.oxml.ns import qn
source=ROOT/'Kebutuhan_Fungsional_dan_Non-Fungsional_Marketplace_Kost_Revisi.docx'
doc=Document(str(source));removing=False
for child in list(doc._element.body):
    content=''.join(child.itertext())
    if 'Baseline konsistensi rancangan revisi 2' in content:removing=True
    if removing and child.tag!=qn('w:sectPr'):doc._element.body.remove(child)
doc.add_page_break();doc.add_heading('Baseline konsistensi rancangan revisi 3',level=1)
doc.add_paragraph('Satu use case diagram, satu RAT lengkap, 12 activity dan 12 sequence. Skenario rinci berada dalam tujuan utama, bukan menjadi oval terpisah. Sequence menampilkan activation bar; activity memakai decision/merge belah ketupat dan swimlane berbingkai. Lihat docs/revisi3 untuk diagram, aturan bisnis dan validasi.')
table=doc.add_table(rows=1,cols=3);table.style='Table Grid'
for cell,label in zip(table.rows[0].cells,['ID','Tujuan','FR']):cell.text=label
for c in cat:
    for cell,value in zip(table.add_row().cells,[c['id'],c['title'],', '.join(f'FR-{n:02}' for n in c['fr'])]):cell.text=value
for p in doc.paragraphs:
    if any(ch in p.text for ch in ['—','→','->']):p.text=clean(p.text)
for t in doc.tables:
    for row in t.rows:
        for cell in row.cells:
            if any(ch in cell.text for ch in ['—','→','->']):cell.text=clean(cell.text)
doc.save(source);doc.save(BASE/'hasil'/'KEBUTUHAN_REVISI.docx')
print('Built framed diagrams, 26-page draw.io, report and synchronized requirements.')
