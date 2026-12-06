from pathlib import Path
import json,re,zipfile,xml.etree.ElementTree as ET
from docx import Document
from docx.shared import Inches,Pt,RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from pypdf import PdfReader,PdfWriter
BASE=Path(__file__).resolve().parent
out=BASE/'hasil'

# Full-size pages have searchable vector text and independent bookmarks.
writer=PdfWriter()
groups=[('Use Case', sorted((out/'atlas-pages').glob('UCD*.pdf'))),
        ('Relasi Antar Tabel', sorted((out/'atlas-pages').glob('RAT*.pdf'))),
        ('Use Case dan Alur', [out/'atlas-pages'/f'{k}-UC-{i:02}.pdf' for i in range(1,21) for k in ['AD','SD']]),
        ('Proses Internal', [out/'atlas-pages'/f'{k}-AUTO-{i:02}.pdf' for i in range(1,4) for k in ['AD','SD']])]
for label,pages in groups:
    parent=writer.add_outline_item(label,len(writer.pages))
    for p in pages:
        reader=PdfReader(p)
        if len(reader.pages)!=1:raise RuntimeError(f'Expected one full-size page: {p}')
        idx=len(writer.pages);writer.add_page(reader.pages[0]);writer.add_outline_item(p.stem,idx,parent=parent)
writer.add_metadata({'/Title':'Atlas Diagram PAPIKOS — Revisi 2','/Author':'Kelompok 6','/Subject':'20 UC, 20 AD, 20 SD, 3 proses internal, 5 RAT; hitam putih'})
with open(out/'ATLAS_DIAGRAM.pdf','wb') as f:writer.write(f)

doc=Document();sec=doc.sections[0]
sec.page_width=Inches(8.27);sec.page_height=Inches(11.69)
sec.top_margin=Inches(.7);sec.bottom_margin=Inches(.7);sec.left_margin=Inches(.7);sec.right_margin=Inches(.7)
normal=doc.styles['Normal'];normal.font.name='Times New Roman';normal.font.size=Pt(11);normal.font.color.rgb=RGBColor(0,0,0)
normal.paragraph_format.space_after=Pt(7)
normal.paragraph_format.line_spacing=1.15
for name in ['Title','Heading 1','Heading 2','Heading 3','Heading 4']:
    doc.styles[name].font.name='Arial';doc.styles[name].font.color.rgb=RGBColor(0,0,0)
    doc.styles[name].paragraph_format.keep_with_next=True
footer=sec.footer.paragraphs[0];footer.alignment=1
footer.add_run('PAPIKOS · Revisi 2 · ').font.size=Pt(9)
fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');footer._p.append(fld)

def hyperlink(p,label,target):
    link=OxmlElement('w:hyperlink');link.set(qn('r:id'),p.part.relate_to(target,RT.HYPERLINK,is_external=True))
    r=OxmlElement('w:r');props=OxmlElement('w:rPr');color=OxmlElement('w:color');color.set(qn('w:val'),'000000');props.append(color)
    u=OxmlElement('w:u');u.set(qn('w:val'),'single');props.append(u);r.append(props)
    text=OxmlElement('w:t');text.text=label;r.append(text);link.append(r);p._p.append(link)
def add_text(p,text):
    pos=0
    for m in re.finditer(r'\[([^\]]+)\]\(([^)]+)\)',text):
        p.add_run(text[pos:m.start()]);hyperlink(p,m[1],m[2]);pos=m.end()
    p.add_run(text[pos:])

lines=(BASE/'LAPORAN_REVISI.md').read_text().splitlines();i=0;last_break=False
while i<len(lines):
    l=lines[i]
    if not l.strip():i+=1;continue
    img=re.fullmatch(r'!\[([^\]]+)\]\(([^)]+)\)',l)
    if img:
        if not last_break:doc.add_page_break()
        p=doc.add_paragraph();p.alignment=1
        svg=BASE/img[2];root=ET.fromstring(svg.read_text());w=float(root.get('width').replace('px',''));h=float(root.get('height').replace('px',''))
        width=min(6.87,8.9*w/h)
        p.add_run().add_picture(str(svg.with_suffix('.png')),width=Inches(width))
        cap=doc.add_paragraph(img[1]);cap.alignment=1
        hint=doc.add_paragraph('Diagram ukuran penuh: ATLAS_DIAGRAM.pdf; sumber editable: '+svg.with_suffix('.puml').name)
        hint.paragraph_format.space_after=Pt(5);hint.runs[0].font.size=Pt(9)
        doc.add_page_break();last_break=True;i+=1;continue
    last_break=False
    if l.startswith('#'):
        n=len(l)-len(l.lstrip('#'));doc.add_heading(l[n:].strip(),level=min(n,4));i+=1;continue
    if l.startswith('|'):
        rows=[]
        while i<len(lines) and lines[i].startswith('|'):
            cells=[c.strip() for c in lines[i].strip('|').split('|')]
            if not all(re.fullmatch(r':?-+:?',c) for c in cells):rows.append(cells)
            i+=1
        t=doc.add_table(rows=0,cols=max(map(len,rows)));t.style='Table Grid'
        for j,row in enumerate(rows):
            cells=t.add_row().cells
            for cell,value in zip(cells,row):
                p=cell.paragraphs[0];add_text(p,value)
                for r in p.runs:r.font.size=Pt(8.5);r.bold=j==0
            trPr=t.rows[-1]._tr.get_or_add_trPr();cant=OxmlElement('w:cantSplit');trPr.append(cant)
            if j==0:header=OxmlElement('w:tblHeader');trPr.append(header)
        doc.add_paragraph();continue
    if l.startswith('- '):add_text(doc.add_paragraph(style='List Bullet'),l[2:]);i+=1;continue
    buf=[l];i+=1
    while i<len(lines) and lines[i].strip() and not lines[i].startswith(('#','|','- ','![')):buf.append(lines[i]);i+=1
    add_text(doc.add_paragraph(),' '.join(buf))
doc.core_properties.title='Perancangan Sistem Marketplace Kost Tanjungpinang — Revisi 2'
doc.core_properties.author='Kelompok 6'
doc.core_properties.subject='Analisis kebutuhan, audit, aturan bisnis, UML, RAT, dan keterlacakan'
doc.save(out/'LAPORAN_REVISI.docx')

# Per-FR traceability and an easy folder entry point.
cat=json.loads((BASE/'katalog-use-case.json').read_text())
trace='FR,Use Cases,Activity Diagrams,Sequence Diagrams\n'
for f in range(1,50):
    keys=[c['id'] for c in cat if f in c['fr']]
    trace+=','.join([f'FR-{f:02}','; '.join(keys),'; '.join('AD-'+k for k in keys),'; '.join('SD-'+k for k in keys)])+'\n'
(out/'TRACEABILITY.csv').write_text(trace)
readme='''# Paket revisi rancangan PAPIKOS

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
'''
(BASE/'README.md').write_text(readme)

# Portable archive: all report and source files, without intermediate per-page PDFs or generators' cache.
bundle=out/'PAKET_REVISI_PAPIKOS.zip'
with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED) as z:
    for p in sorted(BASE.rglob('*')):
        if not p.is_file() or p==bundle or 'atlas-pages' in p.parts or '__pycache__' in p.parts:continue
        z.write(p,Path('PAPIKOS-REVISI')/p.relative_to(BASE))
    for filename in ['PRD.md','DESIGN.md']:
        content=(BASE.parent.parent/filename).read_text().replace('docs/revisi/','')
        z.writestr('PAPIKOS-REVISI/'+filename,content)
print(f'Finalized Word report, 55-page atlas, traceability, README and portable ZIP ({bundle.stat().st_size} bytes).')
