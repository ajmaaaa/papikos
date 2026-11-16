#!/usr/bin/env python3
"""Build the report independently of Laravel, the database, and historical folders."""
from pathlib import Path
import argparse, re, shutil, subprocess, xml.etree.ElementTree as ET
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from markdown_html import md_to_html
from pypdf import PdfReader
BASE=Path(__file__).resolve().parent
ROOT=BASE.parent
SOURCE=BASE/'sumber'
WORK=BASE/'.build'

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
    
    if img[2].split('/')[-1].startswith(('UCD','RAT')):
     heading=doc.add_heading(img[1],3);heading.paragraph_format.page_break_before=True
    p=doc.add_paragraph();p.alignment=1;p.paragraph_format.keep_with_next=True;p.paragraph_format.line_spacing=1
    svg=WORK/'uml'/Path(img[2]).name;r=ET.parse(svg).getroot();w=float(r.get('width').replace('px',''));h=float(r.get('height').replace('px',''))
    p.add_run().add_picture(str(svg.with_suffix('.png')),width=Inches(min(6.77,7.25*w/h)))
    doc.add_paragraph('Diagram ukuran asli tersedia di PDF laporan; SVG editable tersedia pada sumber build.')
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

def main():
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--output',type=Path,default=ROOT/'laporan',help='Output folder for PDF and Word')
 args=parser.parse_args()
 output=args.output.resolve()
 WORK.mkdir(exist_ok=True)
 (WORK/'uml').mkdir(exist_ok=True)
 md=(SOURCE/'LAPORAN_PAPIKOS.md').read_text()
 names=re.findall(r'!\[[^\]]+\]\(uml/([^)]+)\)',md)
 if len(names)!=52 or len(set(names))!=52:
  raise ValueError('The report must contain exactly 52 distinct diagrams.')
 css=(SOURCE/'laporan.css').read_text()
 for name in names:
  p=SOURCE/'uml'/name
  root=ET.parse(p).getroot()
  if 'Syntax Error' in p.read_text(): raise ValueError('Diagram syntax error: '+name)
  w=float(root.get('width').removesuffix('px'))
  h=float(root.get('height').removesuffix('px'))
  page='sheet'+p.stem
  css+=f'@page {page}{{size:{w+100}px {h+230}px;margin:40px 50px 60px}}@media print{{figure#{p.stem}{{page:{page};width:{w}px}}figure#{p.stem} img{{width:{w}px;max-width:none;height:{h}px}}}}'
  shutil.copy2(p,WORK/'uml'/name)
 content=md_to_html(md)
 content=re.sub(r'<h3>((?:SQ|AD)\d+[^<]*)</h3>\s*(<figure[^>]*>)',r'\2<h3>\1</h3>',content)
 (WORK/'LAPORAN_PAPIKOS.html').write_text('<!doctype html><html lang="id"><meta charset="utf-8"><title>Perancangan Sistem PAPIKOS</title><style>'+css+'</style><body>'+content+'</body></html>')
 subprocess.run(['node',str(BASE/'render.mjs')],check=True,cwd=ROOT)
 headings=re.findall(r'^### ((?:SQ|AD)\d+) ',md,flags=re.M)
 pages=[page.extract_text() for page in PdfReader(WORK/'LAPORAN_PAPIKOS.pdf').pages]
 for code in headings:
  title=('Sequence Diagram ' if code.startswith('SQ') else 'Activity Diagram ')+code
  # Older PlantUML titles say "Sequence Diagram SQ01 - ..."; rebuilt diagrams say "SQ01 — ...".
  short=code+' — '
  if not any(re.search(r'(?m)^'+code+r' ',text) and (title in text or short in text) for text in pages):
   raise ValueError('Heading separated from diagram: '+code)
 if len(headings)!=50: raise ValueError('Expected 50 SQ/AD headings.')
 document(md,WORK/'LAPORAN_PAPIKOS.docx')
 if len(Document(WORK/'LAPORAN_PAPIKOS.docx').inline_shapes)!=52:
  raise ValueError('Word report is missing diagram images.')
 output.mkdir(parents=True,exist_ok=True)
 for name in ['LAPORAN_PAPIKOS.pdf','LAPORAN_PAPIKOS.docx']:
  shutil.copy2(WORK/name,output/name)
 print('Report built: '+str(output))

if __name__=='__main__': main()
