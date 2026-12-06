from pathlib import Path
import json,re,csv,zipfile,xml.etree.ElementTree as ET,sqlite3
from docx import Document
from docx.shared import Inches,Pt,RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from pypdf import PdfReader,PdfWriter
from presentation_ids import display_ids
BASE=Path(__file__).resolve().parent;ROOT=BASE.parent.parent;OUT=ROOT/'docs'/'hasil';INTERNAL=BASE/'hasil'
cat=json.loads((BASE/'katalog-use-case.json').read_text())
ordered=[OUT/'atlas-pages'/'UCDPAPIKOS.pdf']+sorted((OUT/'atlas-pages').glob('SQ[0-9]*.pdf'))+sorted((OUT/'atlas-pages').glob('AD[0-9]*.pdf'))+[OUT/'atlas-pages'/'RATPAPIKOS.pdf']
writer=PdfWriter();group=None
for p in ordered:
 label='Use Case' if p.stem.startswith('UCD') else 'Sequence (SQ)' if p.stem.startswith('SQ') else 'Activity (AD)' if p.stem.startswith('AD') else 'Relasi Antar Tabel (RAT)'
 if label!=group:parent=writer.add_outline_item(label,len(writer.pages));group=label
 reader=PdfReader(p);assert len(reader.pages)==1
 writer.add_outline_item(p.stem,len(writer.pages),parent=parent);writer.add_page(reader.pages[0])
writer.add_metadata({'/Title':'Atlas Diagram PAPIKOS','/Subject':'UCD kemudian SQ kemudian AD kemudian RAT; Times New Roman 12 pt pada skala asli'})
with (OUT/'ATLAS_DIAGRAM.pdf').open('wb') as f:writer.write(f)

def document(md,out,diagrams=True):
 md=display_ids(md)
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
    
    if img[2].split('/')[-1].startswith(('UCD','RAT')):
     heading=doc.add_heading(img[1],3);heading.paragraph_format.page_break_before=True
    p=doc.add_paragraph();p.alignment=1;p.paragraph_format.keep_with_next=True;p.paragraph_format.line_spacing=1
    svg=BASE/'presentation-uml'/Path(img[2]).name;r=ET.parse(svg).getroot();w=float(r.get('width').replace('px',''));h=float(r.get('height').replace('px',''))
    p.add_run().add_picture(str(svg.with_suffix('.png')),width=Inches(min(6.77,7.25*w/h)))
    doc.add_paragraph('Sumber editable: DIAGRAM_LENGKAP.drawio. Diagram ukuran asli: ATLAS_DIAGRAM.pdf.')
   i+=1;continue
  if l.startswith('#'):
   n=len(l)-len(l.lstrip('#'));heading=doc.add_heading(l[n:].strip(),min(n,4))
   if re.match(r'^### (?:SQ|AD)\d',l):heading.paragraph_format.page_break_before=True
   i+=1;continue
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
 doc.core_properties.title='Perancangan Sistem PAPIKOS';doc.core_properties.author='Kelompok 6';doc.save(out)
document((BASE/'LAPORAN_PAPIKOS.md').read_text(),OUT/'LAPORAN_PAPIKOS.docx')
requirements=(BASE/'KEBUTUHAN.md').read_text()+'\n## Keterlacakan kebutuhan dan rancangan\n\nUrutan rancangan: kebutuhan, use case, SQ, AD, RAT. Registrasi/login terpisah; tidak ada aktor Pengguna Terdaftar.\n\n| UC | Tujuan | FR |\n|---|---|---|\n'
for c in cat:requirements+=f'| {c["id"]} | {c["title"]} | {", ".join(f"FR-{f:02}" for f in c["fr"])} |\n'
document(requirements,OUT/'ANALISIS_KEBUTUHAN.docx',False)
import shutil
shutil.copy2(OUT/'ANALISIS_KEBUTUHAN.docx',ROOT/'Analisis_Kebutuhan_PAPIKOS.docx')
with (OUT/'TRACEABILITY.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['FR','Use Case','Sequence (SQ)','Activity (AD)'])
 for fr in range(1,50):
  ids=[c['id'] for c in cat if fr in c['fr']];assert ids
  w.writerow([display_ids(v) for v in [f'FR-{fr:02}','; '.join(ids),'; '.join(v['sequence'] for c in cat if fr in c['fr'] for v in c['scenarios']),'; '.join(v['activity'] for c in cat if fr in c['fr'] for v in c['scenarios'])]])
db=sqlite3.connect(':memory:');db.executescript((ROOT/'database/reference/design.sql').read_text())
actual=[]
for row in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"):
 for fk in db.execute(f'PRAGMA foreign_key_list("{row[0]}")'):actual.append((row[0],fk[3],fk[2],fk[4]))
dictionary=json.loads((BASE/'kamus-data.json').read_text());expected=[(e['table'],f['column'],f['target'],f['target_column']) for e in dictionary for f in e['fks']]
assert set(actual)==set(expected)
req=(BASE/'KEBUTUHAN.md').read_text();assert set(re.findall(r'\bFR\d\d',req))=={f'FR{i:02}' for i in range(1,50)}
assert set(re.findall(r'\bNFR\d\d',req))=={f'NFR{i:02}' for i in range(1,30)}
layout=json.loads((INTERNAL/'LAYOUT-AUDIT.json').read_text())
assert len(layout)==len(ordered)
assert not any(r['textOverlaps'] or r['textEdgeIntersections'] or r.get('outsideNode',[]) for r in layout),'Layout findings must be fixed before packaging.'
assert all(r['sizes']==['16px'] and r['fonts']==['"Times New Roman"'] for r in layout)
activities=json.loads((INTERNAL/'ACTIVITY-GRAPH.json').read_text())
ucd=json.loads((INTERNAL/'UCD-GEOMETRY.json').read_text())
assert all(r['node_crossings']==0 and all(sum(bool(n) for n in row)<=2 for row in r['rows']) for r in ucd)
for r in ucd:
 edges=r['association_segments']
 for i,e in enumerate(edges):
  a=e['start'];b=e['end'];dx=b[0]-a[0];dy=b[1]-a[1]
  for other in edges[i+1:]:
   c=other['start'];d=other['end']
   if abs(dx*(c[1]-a[1])-dy*(c[0]-a[0]))<1e-6 and abs(dx*(d[1]-a[1])-dy*(d[0]-a[0]))<1e-6:
    dimension=0 if abs(dx)>abs(dy) else 1
    overlap=min(max(a[dimension],b[dimension]),max(c[dimension],d[dimension]))-max(min(a[dimension],b[dimension]),min(c[dimension],d[dimension]))
    assert overlap<1e-5,'UCD associations overlap on a shared segment.'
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
result=dict(revision=5,diagram_count=len(ordered),use_cases=19,main_goals=17,supporting_behaviours=2,sequence=25,activity=25,use_case_views=1,rat=1,tables=len(dictionary),foreign_keys=len(actual),fk_sql_match=True,all_49_fr_covered=True,all_29_nfr_present=True,order=['UCD','SQ','AD','RAT'],font='Times New Roman 12 pt; diagram originals 16 px',layout_findings=layout,scope='Document/model checks; not production integration testing.')
(INTERNAL/'VALIDASI.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
readme='''# Perancangan Sistem PAPIKOS

Laporan lengkap: LAPORAN_PAPIKOS.pdf atau LAPORAN_PAPIKOS.docx.
Analisis kebutuhan: ANALISIS_KEBUTUHAN.docx.

Susunan: analisis kebutuhan, aturan bisnis, satu Use Case Diagram lengkap, Sequence Diagram (SQ), Activity Diagram (AD), dan Relasi Antar Tabel (RAT).
Atlas dan draw.io memuat 52 diagram: 1 UCD lengkap, 25 SQ, 25 AD, dan 1 RAT.
Teks dokumen Times New Roman 12 pt. Diagram di atlas/SVG memakai ukuran asli; gambar Word merupakan pratinjau.

ATLAS_DIAGRAM.pdf menyediakan diagram ukuran asli. DIAGRAM_LENGKAP.drawio dapat diedit. Registrasi singkat; verifikasi identitas dan HP sebelum pengajuan. Kos Tersimpan terikat akun.
Sumber diagram ada di uml/, kebutuhan dan skenario ada di katalog-use-case.json, kamus data ada di kamus-data.json, dan skema database ada di schema.sql.
'''
(OUT/'README.md').write_text(readme)
prd=ROOT/'PRD.md';s=prd.read_text();s=re.sub(r'\n## 14\.[\s\S]*','',s)
s=re.sub(r'Baseline rancangan revisi \d+','Rancangan sistem',s)
s+='\n## 14. Rancangan sistem\n\nRegistrasi dan login terpisah. Satu UCD lengkap memuat 19 use case, dilengkapi SQ, AD dan RAT. Judul dan gambar diagram berada dalam satu halaman. Teks Times New Roman 12 pt. [Laporan PAPIKOS](docs/hasil/LAPORAN_PAPIKOS.md).\n';prd.write_text(s)
design=ROOT/'DESIGN.md';s=design.read_text().replace('docs/revisi5/LAPORAN_REVISI.md','docs/hasil/LAPORAN_PAPIKOS.md');design.write_text(s)
# Publish only presentation artifacts; checks and split UCD views stay internal.
for name in ['LAPORAN_PAPIKOS.md','LAPORAN_PAPIKOS.html','KEBUTUHAN.md','katalog-use-case.json','diagram-index.json','kamus-data.json','schema.sql']:
 content=(BASE/name).read_text()
 if name=='schema.sql':content=(ROOT/'database/schema/mysql.sql').read_text()
 if name.endswith('.html'):content=content.replace('presentation-uml/','uml/')
 (OUT/name).write_text(display_ids(content))
(OUT/'uml').mkdir(exist_ok=True)
for p in (BASE/'presentation-uml').iterdir():
 if p.suffix in ['.svg','.png','.puml','.json'] and (p.name.startswith(('SQ','AD')) or p.stem in ['UCDPAPIKOS','RATPAPIKOS']):shutil.copy2(p,OUT/'uml'/p.name)
for original in (BASE/'uml').iterdir():
 mapped=display_ids(original.name)
 if mapped!=original.name:
  old=OUT/'uml'/original.name;new=OUT/'uml'/mapped
  if old.exists() and new.exists():old.unlink()
  oldpage=OUT/'atlas-pages'/original.with_suffix('.pdf').name;newpage=OUT/'atlas-pages'/display_ids(original.with_suffix('.pdf').name)
  if oldpage.exists() and newpage.exists():oldpage.unlink()
for old in (OUT/'uml').glob('AD[0-9]*.puml'):
 if (OUT/'uml'/(old.stem+'.graph.json')).exists():old.unlink()
bundle=OUT/'PAKET_PAPIKOS.zip'
with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED) as z:
 for p in OUT.rglob('*'):
  if p.is_file() and p!=bundle and 'atlas-pages' not in p.parts:z.write(p,p.relative_to(OUT))
print('Prepared report, Word requirements, one complete UCD, 52-page atlas and presentation package.')
