"""Build monochrome vector exports, editable draw.io pages and a linked report."""
from pathlib import Path
import re, json, html, xml.etree.ElementTree as ET, zlib, base64
BASE=Path(__file__).resolve().parent
NS='{http://www.w3.org/2000/svg}'

def color(v):
    if not v.startswith('#'):return v
    h=v[1:]
    if len(h)==3:h=''.join(c*2 for c in h)
    n=[int(h[i:i+2],16) for i in (0,2,4)]
    return '#000000' if sum(n)/3<128 else '#FFFFFF'

for p in (BASE/'uml').glob('*.svg'):
    raw=p.read_text()
    if 'Syntax Error' in raw:raise RuntimeError(f'Syntax error: {p.name}')
    # Canonical monochrome export: even UML participant icons cannot retain grey fills.
    raw=re.sub(r'#[0-9A-Fa-f]{3,8}\b',lambda m:color(m[0]),raw)
    p.write_text(raw)

def stencil(name,points,commands=None):
    xs=[x for x,y in points];ys=[y for x,y in points]
    x,y=min(xs),min(ys);w=max(0.1,max(xs)-x);h=max(0.1,max(ys)-y)
    shape=ET.Element('shape',{'name':name,'w':'100','h':'100','aspect':'variable','strokewidth':'inherit'})
    ET.SubElement(shape,'connections'); fg=ET.SubElement(shape,'foreground');path=ET.SubElement(fg,'path')
    def norm(px,py):return str((px-x)/w*100),str((py-y)/h*100)
    if commands:
        for cmd,vs in commands:
            if cmd in ('M','L'):
                xx,yy=norm(*vs);ET.SubElement(path,'move' if cmd=='M' else 'line',x=xx,y=yy)
            elif cmd=='C':
                ps=[norm(*vs[i:i+2]) for i in range(0,6,2)]
                ET.SubElement(path,'curve',dict(zip(['x1','y1','x2','y2','x3','y3'],[v for pp in ps for v in pp])))
            elif cmd=='Q':
                ps=[norm(*vs[i:i+2]) for i in range(0,4,2)]
                ET.SubElement(path,'quad',dict(zip(['x1','y1','x2','y2'],[v for pp in ps for v in pp])))
            elif cmd=='A':
                xx,yy=norm(vs[5],vs[6]);ET.SubElement(path,'arc',{'rx':str(vs[0]/w*100),'ry':str(vs[1]/h*100),'x-axis-rotation':str(vs[2]),'large-arc-flag':str(int(vs[3])),'sweep-flag':str(int(vs[4])),'x':xx,'y':yy})
            elif cmd=='Z':ET.SubElement(path,'close')
    else:
        for i,(px,py) in enumerate(points):
            xx,yy=norm(px,py);ET.SubElement(path,'move' if i==0 else 'line',x=xx,y=yy)
        ET.SubElement(path,'close')
    ET.SubElement(fg,'fillstroke')
    xml=ET.tostring(shape,encoding='utf-8')
    # mxStencilRegistry uses raw-deflate encoded, URI-safe Base64 XML.
    from urllib.parse import quote
    compressor=zlib.compressobj(wbits=-15)
    enc=base64.b64encode(compressor.compress(quote(xml.decode(),safe="~()*!.'-").encode())+compressor.flush()).decode()
    return f'stencil({enc})',(x,y,w,h)

def parse_path(d):
    tok=re.findall(r'[A-Za-z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?',d)
    i=0;cmd=None;current=(0,0);start=(0,0);out=[];points=[]
    lengths={'M':2,'L':2,'C':6,'Q':4,'A':7,'H':1,'V':1,'Z':0}
    while i<len(tok):
        if tok[i].isalpha():cmd=tok[i];i+=1
        upper=cmd.upper()
        if upper=='Z':out.append(('Z',[]));current=start;cmd=None;continue
        if upper not in lengths:raise ValueError(f'Unsupported SVG path {cmd}')
        n=lengths[upper];v=list(map(float,tok[i:i+n]));i+=n
        if upper=='H':v=[v[0]+(current[0] if cmd.islower() else 0),current[1]];upper='L'
        elif upper=='V':v=[current[0],v[0]+(current[1] if cmd.islower() else 0)];upper='L'
        elif cmd.islower():
            for j in ([5] if upper=='A' else range(0,len(v),2)):
                v[j]+=current[0];v[j+1]+=current[1]
        out.append((upper,v))
        if upper=='A':points.append((v[5],v[6]));current=(v[5],v[6])
        else:
            points.extend(zip(v[::2],v[1::2]));current=tuple(v[-2:])
        if upper=='M':start=current;cmd='l' if cmd.islower() else 'L'
    return list(points),out

def svg_to_drawio(svg,file_root):
    source=ET.fromstring(svg.read_text())
    width=float(source.attrib['width'].replace('px',''));height=float(source.attrib['height'].replace('px',''))
    diagram=ET.SubElement(file_root,'diagram',{'id':svg.stem,'name':svg.stem})
    model=ET.SubElement(diagram,'mxGraphModel',{'grid':'1','gridSize':'10','page':'1','pageScale':'1','pageWidth':str(int(width+30)),'pageHeight':str(int(height+30)),'background':'#FFFFFF'})
    root=ET.SubElement(model,'root');ET.SubElement(root,'mxCell',id='0');ET.SubElement(root,'mxCell',id='1',parent='0')
    count=1
    for e in source.iter():
        tag=e.tag.replace(NS,'')
        if tag not in {'rect','ellipse','circle','polygon','line','path','text'}:continue
        a=e.attrib
        if a.get('visibility')=='hidden':continue
        count+=1;fill=a.get('fill','none');stroke='none'
        css=dict(x.split(':',1) for x in a.get('style','').split(';') if ':' in x)
        stroke=a.get('stroke',css.get('stroke','none'))
        sw=css.get('stroke-width',a.get('stroke-width','1'))
        base=f'html=1;fillColor={fill};strokeColor={stroke};strokeWidth={sw};'
        value='';x=y=w=h=0
        if tag=='rect':
            x,y,w,h=[float(a.get(k,0)) for k in ('x','y','width','height')]
            st=base+f'rounded={1 if float(a.get("rx",0)) else 0};'
        elif tag in {'ellipse','circle'}:
            rx=float(a.get('rx',a.get('r',0)));ry=float(a.get('ry',a.get('r',0)))
            x=float(a.get('cx',0))-rx;y=float(a.get('cy',0))-ry;w=rx*2;h=ry*2;st=base+'ellipse;'
        elif tag=='text':
            value=html.escape(''.join(e.itertext()));fs=float(a.get('font-size','13'));x=float(a['x']);y=float(a['y'])-fs
            w=float(a.get('textLength',max(12,len(value)*fs*.6)))+4;h=fs*1.3
            st=f'text;html=1;strokeColor=none;fillColor=none;fontColor={a.get("fill","#000000")};fontSize={fs};fontFamily=Helvetica;align=left;verticalAlign=top;spacing=0;whiteSpace=wrap;'
            if a.get('font-weight') in {'bold','700'}:st+='fontStyle=1;'
            if a.get('font-style')=='italic':st+='fontStyle=2;'
        elif tag=='line':
            points=[(float(a['x1']),float(a['y1'])),(float(a['x2']),float(a['y2']))]
            # Use a path stencil so line geometry remains a native editable vector.
            shape,(x,y,w,h)=stencil('line',points,[('M',list(points[0])),('L',list(points[1]))]);st=base+'shape='+shape+';'
        elif tag=='polygon':
            ns=list(map(float,re.findall(r'[-+]?[\d.]+',a['points'])));points=list(zip(ns[::2],ns[1::2]))
            shape,(x,y,w,h)=stencil('polygon',points);st=base+'shape='+shape+';'
        else:
            points,commands=parse_path(a['d'])
            if not points:continue
            shape,(x,y,w,h)=stencil('path',points,commands);st=base+'shape='+shape+';'
        if 'stroke-dasharray' in a or 'stroke-dasharray' in css:st+='dashed=1;'
        cell=ET.SubElement(root,'mxCell',{'id':str(count),'parent':'1','vertex':'1','value':value,'style':st})
        ET.SubElement(cell,'mxGeometry',{'x':str(x+15),'y':str(y+15),'width':str(max(w,.1)),'height':str(max(h,.1)),'as':'geometry'})

draw=ET.Element('mxfile',{'host':'app.diagrams.net','type':'device','version':'26.0.0'})
for p in sorted((BASE/'uml').glob('*.svg')):svg_to_drawio(p,draw)
ET.ElementTree(draw).write(BASE/'hasil'/'DIAGRAM_LENGKAP.drawio',encoding='utf-8',xml_declaration=True)

cat=json.loads((BASE/'katalog-use-case.json').read_text())
text=(BASE/'LAPORAN_DASAR.md').read_text()
text+='\n| ID | Tujuan | Aktor | Kebutuhan | Activity | Sequence |\n|---|---|---|---|---|---|\n'
for c in cat:
    key=c['id'];text+=f'| {key} | {c["title"]} | {", ".join(c["actors"])} | {", ".join(f"FR-{i:02}" for i in c["fr"])} | AD-{key} | SD-{key} |\n'
text+='\n### Proses internal pendukung\n\n| Proses | Pemicu | UC yang didukung |\n|---|---|---|\n| AUTO-01 | Tenggat / pembatalan tidak pasti | UC-09, 10, 11, 12 |\n| AUTO-02 | Tanggal mulai / periode bulanan / jatuh tempo | UC-12, 13, 14, 16 |\n| AUTO-03 | Outbox committed | UC transaksi dan UC-15 |\n'
text+='\n## 14. Spesifikasi use case dan diagram\n'
for c in cat:
    key=c['id'];text+=f'\n### {key} — {c["title"]}\n\n'
    text+=f'Aktor: {", ".join(c["actors"])}. Kebutuhan: {", ".join(f"FR-{i:02}" for i in c["fr"])}.\n\nPrasyarat: {c["pre"]}\n\nHasil: {c["post"]}\n\nVariasi dan kegagalan:\n\n'
    for alt in c['alternatives']:text+='- '+alt+'\n'
    text+='\nData: '+', '.join(c['tables'])+'.\n\n'
    actions=re.findall(r':([^;]+);',c['activity'])
    # All branch conditions are in the diagram; do not flatten alternatives into a fake main flow.
    text+='Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.\n\n'
    text+=f'![AD-{key} — {c["title"]}](uml/AD-{key}.svg)\n\n![SD-{key} — {c["title"]}](uml/SD-{key}.svg)\n'
text+='\n## 15. Use case diagram per domain\n'
for p in sorted((BASE/'uml').glob('UCD*.svg')):text+=f'\n![{p.stem}](uml/{p.name})\n'
text+='\n## 16. Diagram proses internal\n'
for i in range(1,4):
    for k in ['AD','SD']:text+=f'\n![{k}-AUTO-{i:02}](uml/{k}-AUTO-{i:02}.svg)\n'
text+='\n## 17. Diagram relasi antar tabel\n'
for p in sorted((BASE/'uml').glob('RAT*.svg')):text+=f'\n![{p.stem}](uml/{p.name})\n'
text+='\n## 18. Kamus data\n\nConstraint lintastabel dijelaskan pada bagian 8 dan aturan BR; kolom berikut berasal langsung dari schema referensi.\n'
for e in json.loads((BASE/'kamus-data.json').read_text()):
    text+=f'\n### {e["table"]}\n\n| Kolom | Tipe | Kunci / wajib |\n|---|---|---|\n'
    for c in e['columns']:
        f=next((f for f in e['fks'] if f['column']==c['name']),None)
        role='PK' if c['pk'] else f'FK → {f["target"]}.{f["target_column"]}' if f else '—'
        text+=f'| {c["name"]} | {c["type"]} | {role}; {"wajib" if c["pk"] or c["required"] else "opsional"} |\n'
    if e['unique']:text+='\nUnik: '+'; '.join(', '.join(u['columns'])+(' (parsial)' if u['partial'] else '') for u in e['unique'])+'.\n'
text+='\n## 19. Kebutuhan lengkap hasil sinkronisasi\n\n'
prd=(BASE.parent.parent/'PRD.md').read_text()
text+=prd[prd.index('## 7. Functional Requirements'):prd.index('## 9. Traceability')].replace('## 7. Functional Requirements (lengkap)','### Kebutuhan fungsional').replace('## 8. Non-Functional Requirements (lengkap)','### Kebutuhan non-fungsional').replace('### 7.','#### 7.')
text+='\n## 20. Hasil validasi\n\nLihat hasil/VALIDASI.json untuk rincian pemeriksaan yang dijalankan; cakupannya model dokumentasi dan skenario referensi. Tidak merupakan sertifikasi implementasi produksi.\n'
(BASE/'LAPORAN_REVISI.md').write_text(text)

def inline(s):
    s=html.escape(s)
    s=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',lambda m:f'<a href="{html.escape(m[2],quote=True)}">{m[1]}</a>',s)
    s=re.sub(r'`([^`]+)`',r'<code>\1</code>',s)
    return s
def md_to_html(text):
    lines=text.splitlines();out=[];i=0
    while i<len(lines):
        l=lines[i]
        if not l.strip():i+=1;continue
        img=re.fullmatch(r'!\[([^\]]+)\]\(([^)]+)\)',l)
        if img:
            out.append(f'<figure id="{html.escape(Path(img[2]).stem)}"><img src="{html.escape(img[2])}"><figcaption>{html.escape(img[1])}</figcaption></figure>');i+=1;continue
        if l.startswith('#'):
            n=len(l)-len(l.lstrip('#'));out.append(f'<h{n}>{inline(l[n:].strip())}</h{n}>');i+=1;continue
        if l.startswith('|'):
            block=[]
            while i<len(lines) and lines[i].startswith('|'):block.append(lines[i]);i+=1
            out.append('<table>')
            for j,row in enumerate(block):
                cells=[c.strip() for c in row.strip('|').split('|')]
                if all(re.fullmatch(r':?-+:?',c) for c in cells):continue
                tag='th' if j==0 else 'td';out.append('<tr>'+''.join(f'<{tag}>{inline(c)}</{tag}>' for c in cells)+'</tr>')
            out.append('</table>');continue
        if l.startswith('- '):
            out.append('<ul>')
            while i<len(lines) and lines[i].startswith('- '):out.append('<li>'+inline(lines[i][2:])+'</li>');i+=1
            out.append('</ul>');continue
        paragraph=[l];i+=1
        while i<len(lines) and lines[i].strip() and not lines[i].startswith(('#','|','- ','![')):paragraph.append(lines[i]);i+=1
        out.append('<p>'+inline(' '.join(paragraph))+'</p>')
    return '\n'.join(out)
css='''
*{box-sizing:border-box}html{background:#fff;color:#000}body{font:11pt/1.55 Georgia,"Times New Roman",serif;margin:0 auto;max-width:1050px;padding:36px}
h1,h2,h3,h4{font-family:Arial,sans-serif;color:#000;line-height:1.25}h1{font-size:24pt}h2{font-size:17pt;margin-top:2em;border-bottom:1px solid #000;padding-bottom:8px}h3{font-size:13pt}
p{text-align:justify}table{border-collapse:collapse;width:100%;font:9.5pt/1.4 Arial,sans-serif;margin:18px 0}th,td{border:1px solid #000;padding:7px;vertical-align:top}th{background:#fff}a{color:#000;text-decoration:underline}code{font-size:10pt}figure{margin:26px 0;text-align:center}figure img{display:block;max-width:100%;height:auto;margin:auto}figcaption{font:10pt Arial,sans-serif;margin-top:12px}nav{border:1px solid #000;padding:12px}nav a{margin-right:15px}li{margin:7px 0}
@page{size:A4;margin:17mm 16mm 19mm} @media print{body{max-width:none;padding:0;font-size:10.5pt}nav{display:none}h1{break-before:page}h2,h3,h4{break-after:avoid}p{orphans:3;widows:3}tr{break-inside:avoid}thead{display:table-header-group}table{font-size:8.5pt}figure{break-before:page;break-after:page;margin:0;display:flex;flex-direction:column;justify-content:center;height:251mm}figure img{max-height:237mm;max-width:177mm;object-fit:contain}figcaption{flex-shrink:0}a{overflow-wrap:anywhere}}
'''
report='<!doctype html><html lang="id"><meta charset="utf-8"><title>Laporan Revisi PAPIKOS</title><style>'+css+'</style><body><nav><a href="hasil/ATLAS_DIAGRAM.pdf">Atlas ukuran penuh</a><a href="hasil/DIAGRAM_LENGKAP.drawio">Draw.io</a><a href="hasil/LAPORAN_REVISI.docx">Word</a></nav>'+md_to_html(text)+'</body></html>'
(BASE/'LAPORAN_REVISI.html').write_text(report)
print('Built linked report and 55-page editable-vector draw.io file.')
