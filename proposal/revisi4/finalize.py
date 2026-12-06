from pathlib import Path
import json,re,csv,zipfile,xml.etree.ElementTree as ET,sqlite3
from docx import Document
from docx.shared import Inches,Pt,RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from pypdf import PdfReader,PdfWriter
BASE=Path(__file__).resolve().parent;ROOT=BASE.parent.parent;OUT=BASE/'hasil'
cat=json.loads((BASE/'katalog-use-case.json').read_text())
ordered=[OUT/'atlas-pages'/'UCD-PAPIKOS.pdf']+sorted((OUT/'atlas-pages').glob('UCD-0*.pdf'))+sorted((OUT/'atlas-pages').glob('SD-*.pdf'))+sorted((OUT/'atlas-pages').glob('AD-*.pdf'))+[OUT/'atlas-pages'/'RAT-PAPIKOS.pdf']
writer=PdfWriter();group=None
for p in ordered:
 label='Use Case' if p.stem.startswith('UCD') else 'Sequence (SQ)' if p.stem.startswith('SD') else 'Activity (AD)' if p.stem.startswith('AD') else 'Relasi Antar Tabel (RAT)'
 if label!=group:parent=writer.add_outline_item(label,len(writer.pages));group=label
 reader=PdfReader(p);assert len(reader.pages)==1
 writer.add_outline_item(p.stem,len(writer.pages),parent=parent);writer.add_page(reader.pages[0])
writer.add_metadata({'/Title':'PAPIKOS - Atlas Revisi 4','/Subject':'UCD kemudian SQ kemudian AD kemudian RAT; Times New Roman 12 pt pada skala asli'})
with (OUT/'ATLAS_DIAGRAM.pdf').open('wb') as f:writer.write(f)

def document(md,out,diagrams=True):
 doc=Document();sec=doc.sections[0];sec.page_width=Inches(8.27);sec.page_height=Inches(11.69)
 sec.top_margin=sec.bottom_margin=sec.left_margin=sec.right_margin=Inches(.75)
 for style in doc.styles:
  if style.type in [1,2,3]:
   style.font.name='Times New Roman';style.font.size=Pt(12);style.font.color.rgb=RGBColor(0,0,0)
   style._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'),'Times New Roman')
 doc.styles['Normal'].paragraph_format.line_spacing=1.5
 lines=md.splitlines();i=0
 while i<len(lines):
  l=lines[i]
  if not l.strip():i+=1;continue
  img=re.fullmatch(r'!\[([^\]]+)\]\(([^)]+)\)',l)
  if img:
   if diagrams:
    doc.add_page_break();p=doc.add_paragraph();p.alignment=1
    svg=BASE/img[2];r=ET.parse(svg).getroot();w=float(r.get('width').replace('px',''));h=float(r.get('height').replace('px',''))
    p.add_run().add_picture(str(svg.with_suffix('.png')),width=Inches(min(6.77,8.5*w/h)))
    doc.add_paragraph(img[1]);doc.add_paragraph('Pratinjau diagram; baca Times New Roman 12 pt pada ukuran asli di ATLAS_DIAGRAM.pdf. Sumber layout editable: DIAGRAM_LENGKAP.drawio.');doc.add_page_break()
   i+=1;continue
  if l.startswith('#'):
   n=len(l)-len(l.lstrip('#'));doc.add_heading(l[n:].strip(),min(n,4));i+=1;continue
  if l.startswith('|'):
   rows=[]
   while i<len(lines) and lines[i].startswith('|'):
    cells=[c.strip() for c in lines[i].strip('|').split('|')]
    if not all(re.fullmatch(r':?-+:?',c) for c in cells):rows.append(cells)
    i+=1
   table=doc.add_table(rows=0,cols=max(map(len,rows)));table.style='Table Grid'
   for j,row in enumerate(rows):
    cells=table.add_row().cells
    for cell,value in zip(cells,row):
     cell.text=value
     for p in cell.paragraphs:
      p.paragraph_format.line_spacing=1.15
      for run in p.runs:run.font.name='Times New Roman';run.font.size=Pt(12);run.bold=j==0
    pr=table.rows[-1]._tr.get_or_add_trPr();pr.append(OxmlElement('w:cantSplit'))
    if j==0:pr.append(OxmlElement('w:tblHeader'))
   continue
  if l.startswith('- '):doc.add_paragraph(l[2:],style='List Bullet');i+=1;continue
  buf=[l];i+=1
  while i<len(lines) and lines[i].strip() and not lines[i].startswith(('#','|','- ','![')):buf.append(lines[i]);i+=1
  doc.add_paragraph(' '.join(buf))
 # Explicit settings on every text run override template/table/theme defaults.
 for r in doc._element.iter(qn('w:r')):
  pr=r.find(qn('w:rPr'))
  if pr is None:pr=OxmlElement('w:rPr');r.insert(0,pr)
  fonts=pr.find(qn('w:rFonts'))
  if fonts is None:fonts=OxmlElement('w:rFonts');pr.append(fonts)
  for k in ['ascii','hAnsi','eastAsia','cs']:fonts.set(qn('w:'+k),'Times New Roman')
  size=pr.find(qn('w:sz'))
  if size is None:size=OxmlElement('w:sz');pr.append(size)
  size.set(qn('w:val'),'24')
 doc.core_properties.title='PAPIKOS - Revisi 4';doc.core_properties.author='Kelompok 6';doc.save(out)
document((BASE/'LAPORAN_REVISI.md').read_text(),OUT/'LAPORAN_REVISI.docx')
requirements=(BASE/'KEBUTUHAN.md').read_text()+'\n## Keterlacakan rancangan revisi 4\n\nUrutan rancangan: kebutuhan, use case, SQ, AD, RAT. Registrasi/login terpisah; tidak ada aktor Pengguna Terdaftar.\n\n| UC | Tujuan | FR |\n|---|---|---|\n'
for c in cat:requirements+=f'| {c["id"]} | {c["title"]} | {", ".join(f"FR-{f:02}" for f in c["fr"])} |\n'
document(requirements,OUT/'KEBUTUHAN_REVISI.docx',False)
import shutil
shutil.copy2(OUT/'KEBUTUHAN_REVISI.docx',ROOT/'Kebutuhan_Fungsional_dan_Non-Fungsional_Marketplace_Kost_Revisi.docx')
with (OUT/'TRACEABILITY.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['FR','Use Case','Sequence (SQ)','Activity (AD)'])
 for fr in range(1,50):
  ids=[c['id'] for c in cat if fr in c['fr']];assert ids
  w.writerow([f'FR-{fr:02}','; '.join(ids),'; '.join('SD-'+k for k in ids),'; '.join('AD-'+k for k in ids)])
db=sqlite3.connect(':memory:');db.executescript((BASE/'schema.sql').read_text())
actual=[]
for row in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"):
 for fk in db.execute(f'PRAGMA foreign_key_list("{row[0]}")'):actual.append((row[0],fk[3],fk[2],fk[4]))
dictionary=json.loads((BASE/'kamus-data.json').read_text());expected=[(e['table'],f['column'],f['target'],f['target_column']) for e in dictionary for f in e['fks']]
assert set(actual)==set(expected)
req=(BASE/'KEBUTUHAN.md').read_text();assert set(re.findall(r'FR-\d\d',req))=={f'FR-{i:02}' for i in range(1,50)}
assert set(re.findall(r'NFR-\d\d',req))=={f'NFR-{i:02}' for i in range(1,30)}
layout=json.loads((OUT/'LAYOUT-AUDIT.json').read_text())
assert len(layout)==56
assert not any(r['textOverlaps'] or r['textEdgeIntersections'] or r.get('outsideNode',[]) for r in layout),'Layout findings must be fixed before packaging.'
assert all(r['sizes']==['16px'] and r['fonts']==['"Times New Roman"'] for r in layout)
activities=json.loads((OUT/'ACTIVITY-GRAPH.json').read_text())
for c in activities:
 adj={n['id']:[] for n in c['nodes']}
 for e in c['edges']:adj[e['source']].append(e['target'])
 starts=[n['id'] for n in c['nodes'] if n['kind']=='start'];assert len(starts)==1
 seen=set();todo=starts[:]
 while todo:
  n=todo.pop()
  if n not in seen:seen.add(n);todo.extend(adj[n])
 assert len(seen)==len(c['nodes'])
 for n in c['nodes']:
  if n['kind']=='stop':assert not adj[n['id']]
  if n['kind']=='decision':
   edges=[e for e in c['edges'] if e['source']==n['id']];assert len(edges)==2 and all(e['guard'] for e in edges)
result=dict(revision=4,diagram_count=len(ordered),use_cases=25,main_goals=22,supporting_behaviours=3,sequence=25,activity=25,use_case_views=5,rat=1,tables=len(dictionary),foreign_keys=len(actual),fk_sql_match=True,all_49_fr_covered=True,all_29_nfr_present=True,order=['UCD','SQ','AD','RAT'],font='Times New Roman 12 pt; diagram originals 16 px',layout_findings=layout,scope='Document/model checks; not production integration testing.')
(OUT/'VALIDASI.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
readme='''# PAPIKOS Revisi 4

Mulai dari hasil/LAPORAN_REVISI.pdf atau hasil/LAPORAN_REVISI.docx.
Kebutuhan dan teks dokumen: Times New Roman 12 pt. Diagram asli atlas/SVG: 16 px = 12 pt. Gambar Word adalah pratinjau yang dapat diperkecil; gunakan atlas untuk ukuran teks asli.

Urutan laporan: analisis kebutuhan → use case → sequence (SQ, nama berkas SD) → activity (AD) → RAT.
Urutan draw.io/atlas: UCD lengkap + empat tampilan domain, 25 SQ, 25 AD, satu RAT. Total 56 halaman diagram.
Registrasi, login, logout, profil, ganti sandi dan reset terpisah. Tidak ada aktor Pengguna Terdaftar. Registrasi include identitas/OTP; pengurutan jarak extend pencarian secara bersyarat. Decision menunjukkan pilihan eksklusif; tidak ada fork paralel untuk pilihan layanan.
RAT adalah skema relasional fisik 29 tabel: semua kolom, tipe, PK/FK, NULL/NOT NULL, 34 pemetaan FK dan kardinalitas. Kode Rxx pada FK merujuk daftar relasi pada gambar. Jumlah FK aktual tercatat di VALIDASI.json.

Artefak: hasil/ATLAS_DIAGRAM.pdf, hasil/DIAGRAM_LENGKAP.drawio, hasil/KEBUTUHAN_REVISI.docx, hasil/TRACEABILITY.csv, hasil/VALIDASI.json. Sumber: uml/*.puml, uml/*.svg, katalog-use-case.json, kamus-data.json dan schema.sql. UCD/RAT memakai layout.py dan AD memakai activity_layout.py untuk tata letak final; render PlantUML saja tidak mempertahankan layout manual.

Rebuild: python generate.py; render uml/*.puml memakai PlantUML; python activity_layout.py; node tidy.mjs; python build.py; node check-layout.mjs; node render.mjs; python finalize.py. Browser headless membutuhkan izin sesuai sandbox lingkungan.
'''
readme=readme.replace('34 pemetaan FK',f'{len(actual)} pemetaan FK')
(BASE/'README.md').write_text(readme)
prd=ROOT/'PRD.md';s=prd.read_text();s=re.sub(r'\n## 14\. Baseline rancangan revisi 3[\s\S]*','',s);s=s.replace('Baseline rancangan revisi 3','Baseline rancangan revisi 4')
s+='\n## 14. Baseline rancangan revisi 4\n\nRegistrasi/login/logout/profil/ganti/reset sandi terpisah. Katalog 25 UC: 22 tujuan utama dan 3 subperilaku include/extend. Tanpa aktor Pengguna Terdaftar. Urutan dokumentasi: analisis kebutuhan, UCD, SQ, AD, RAT. Font Times New Roman 12 pt. [Laporan revisi 4](docs/revisi4/LAPORAN_REVISI.md).\n';prd.write_text(s)
design=ROOT/'DESIGN.md';s=design.read_text().replace('docs/revisi3/LAPORAN_REVISI.md','docs/revisi4/LAPORAN_REVISI.md').replace('UC-01 sampai UC-12','UC-01 sampai UC-25');design.write_text(s)
bundle=OUT/'PAKET_REVISI_PAPIKOS.zip'
with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED) as z:
 for p in BASE.rglob('*'):
  if p.is_file() and p!=bundle and '__pycache__' not in p.parts and 'atlas-pages' not in p.parts and not p.name.endswith('-review.png'):z.write(p,p.relative_to(BASE))
print(f'Finalized 56-page atlas, Word reports, requirement synchronization, validation and ZIP. {len(actual)} FKs verified against SQL.')
