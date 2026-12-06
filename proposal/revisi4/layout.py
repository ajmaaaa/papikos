"""Deterministic vector layouts with obstacle-avoiding straight connectors."""
from pathlib import Path
import json,html,heapq,math
BASE=Path(__file__).resolve().parent
cat=json.loads((BASE/'katalog-use-case.json').read_text())
dictionary=json.loads((BASE/'kamus-data.json').read_text())
def esc(s):return html.escape(str(s))
def text(x,y,s,anchor='start',bold=False):return f'<text x="{x}" y="{y}" font-family="Times New Roman" font-size="16" text-anchor="{anchor}"'+(' font-weight="bold"' if bold else '')+f'>{esc(s)}</text>'
def line(points,dashed=False,arrow=False):
 p=' '.join(f'{x},{y}' for x,y in points)
 result=f'<polyline points="{p}" fill="none" stroke="#000000" stroke-width="1"'+(' stroke-dasharray="7 5"' if dashed else '')+'/>'
 if arrow:
  ax,ay=points[-2];bx,by=points[-1];dx=bx-ax;dy=by-ay;length=math.hypot(dx,dy);ux=dx/length;uy=dy/length
  result+=line([(bx-ux*12-uy*6,by-uy*12+ux*6),(bx,by),(bx-ux*12+uy*6,by-uy*12-ux*6)])
 return result
def svg(w,h,parts):
 return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}px" height="{h}px" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="#FFFFFF"/>'+''.join(parts)+'</svg>'
def route(start,end,boxes,occupied):
 xs=sorted(set([start[0],end[0]]+[v for x,y,w,h in boxes for v in [x-16,x+w+16]]))
 ys=sorted(set([start[1],end[1]]+[v for x,y,w,h in boxes for v in [y-16,y+h+16]]))
 si=(xs.index(start[0]),ys.index(start[1]));ei=(xs.index(end[0]),ys.index(end[1]))
 def blocked(a,b):
  ax,ay=a;bx,by=b
  for x,y,w,h in boxes:
   if ax==bx:
    if x-6<ax<x+w+6 and max(min(ay,by),y-6)<min(max(ay,by),y+h+6):return True
   elif y-6<ay<y+h+6 and max(min(ax,bx),x-6)<min(max(ax,bx),x+w+6):return True
  return False
 cache={};dist={(si,0):0};prev={};queue=[(0,0,si,0)];goal=None
 while queue:
  _,cost,node,axis=heapq.heappop(queue)
  if cost!=dist.get((node,axis)):continue
  if node==ei:goal=(node,axis);break
  i,j=node;a=(xs[i],ys[j])
  for ni,nj,na in [(i-1,j,1),(i+1,j,1),(i,j-1,2),(i,j+1,2)]:
   if not(0<=ni<len(xs) and 0<=nj<len(ys)):continue
   n=(ni,nj);b=(xs[ni],ys[nj]);key=tuple(sorted((a,b)))
   if key not in cache:cache[key]=blocked(a,b)
   if cache[key]:continue
   nc=cost+abs(a[0]-b[0])+abs(a[1]-b[1])+(30 if axis and axis!=na else 0)+occupied.get(key,0)*130
   state=(n,na)
   if nc<dist.get(state,math.inf):
    dist[state]=nc;prev[state]=(node,axis)
    heapq.heappush(queue,(nc+abs(b[0]-end[0])+abs(b[1]-end[1]),nc,n,na))
 if goal is None:raise RuntimeError(f'No route {start} {end}')
 pts=[];state=goal
 while True:
  (i,j),_=state;pts.append((xs[i],ys[j]))
  if state==(si,0):break
  state=prev[state]
 pts.reverse()
 for a,b in zip(pts,pts[1:]):key=tuple(sorted((a,b)));occupied[key]=occupied.get(key,0)+1
 slim=[pts[0]]
 for i,p in enumerate(pts[1:-1],1):
  a=pts[i-1];b=pts[i+1]
  if not(a[0]==p[0]==b[0] or a[1]==p[1]==b[1]):slim.append(p)
 slim.append(pts[-1]);return slim

def usecase(ids,name):
 rows=[c for c in cat if int(c['id'][-2:]) in ids];n=len(rows)
 w=1700;h=220+n*125
 parts=[text(w/2,30,'Use Case Diagram PAPIKOS'+(' - lengkap' if n==25 else ' - '+name), 'middle',True)]
 parts+=['<rect x="450" y="65" width="800" height="'+str(h-115)+'" fill="none" stroke="black"/>',text(850,92,'Sistem PAPIKOS','middle',True)]
 centers={int(c['id'][-2:]):(850,150+i*125) for i,c in enumerate(rows)}
 used={a for c in rows if int(c['id'][-2:])<23 for a in c['actors']}
 actorpos={}
 left=[a for a in ['Pengunjung','Penyewa'] if a in used]
 right=[a for a in ['Pemilik Kos','Admin'] if a in used]+(['Midtrans'] if 14 in ids else [])
 boxes=[(565,y-39,570,78) for x,y in centers.values()]
 for side,actors,x in [('left',left,110),('right',right,1590)]:
  for i,a in enumerate(actors):
   y=125+(h-230)*(i+1)/(len(actors)+1);actorpos[a]=(x,y,side)
   boxes.append((x-90,y-48,180,120))
 links=[];occ={}
 for c in rows:
  k=int(c['id'][-2:]);x,y=centers[k]
  actors=c['actors'] if k<23 else []
  if k==14:actors=actors+['Midtrans']
  for a in actors:
   ax,ay,side=actorpos[a]
   if side=='left':start=(ax+108,ay);end=(x-303,y);first=(ax+25,ay);last=(x-285,y)
   else:start=(ax-108,ay);end=(x+303,y);first=(ax-25,ay);last=(x+285,y)
   links.append(line([first]+route(start,end,boxes,occ)+[last]))
 # Required subbehaviours / conditional extension route in dedicated gutter.
 for a,b,kind in [(1,23,'include'),(1,24,'include'),(25,10,'extend')]:
  if a not in centers or b not in centers:continue
  x,ya=centers[a];_,yb=centers[b]
  route_x=1190 if (a,b)==(1,23) else 1215 if (a,b)==(1,24) else 470
  isright=route_x>850;px=1135 if isright else 565
  links.append(line([(px,ya+10),(route_x,ya+10),(route_x,yb+10),(px,yb+10)],True,True))
  ty=ya+(76 if (a,b)==(1,24) else 52);tx=1000 if isright else 600
  links.append(f'<rect x="{tx-95}" y="{ty-19}" width="190" height="24" fill="white"/>'+text(tx,ty,'«'+kind+'»','middle'))
 parts+=['<g class="connectors">'+''.join(links)+'</g>']
 for c in rows:
  k=int(c['id'][-2:]);x,y=centers[k]
  parts.append(f'<g class="entity"><ellipse cx="{x}" cy="{y}" rx="285" ry="39" fill="white" stroke="black"/>'+text(x,y-7,c['id'],'middle',True)+text(x,y+16,c['title'],'middle')+'</g>')
  if k==10:parts+= [text(x,y+59,'extension point: pengurutan hasil','middle')]
 for a,(x,y,side) in actorpos.items():
  parts.append(f'<circle cx="{x}" cy="{y-31}" r="12" fill="white" stroke="black"/>'+line([(x,y-19),(x,y+18)])+line([(x-25,y),(x+25,y)])+line([(x,y+18),(x-23,y+45)])+line([(x,y+18),(x+23,y+45)])+text(x,y+66,a,'middle'))
 parts.append(text(850,h-20,'Asosiasi: garis penuh; include/extend: putus-putus berpanah terbuka. UC-25 berlaku jika opsi jarak dipilih.','middle'))
 (BASE/'uml'/f'{name}.svg').write_text(svg(w,h,parts))
usecase(list(range(1,26)),'UCD-PAPIKOS')
for name,ids in [('01-AKUN',[1,2,3,4,5,6,7,23,24]),('02-KOS',[8,9,10,25]),('03-TRANSAKSI',list(range(11,17))),('04-LAYANAN',list(range(17,23)))]:usecase(ids,'UCD-'+name)

# Arrange actual SQL tables in domain order. All FK connectors end at PK rows.
names=['pengguna','verifikasi_identitas','token_akun','sesi','audit_log','kos','tipe_kamar','foto_kos','pemesanan','reservasi_kamar','sewa','pengajuan_keluar','deposit','pengembalian_deposit','tagihan','rincian_tagihan','percobaan_pembayaran','event_pembayaran','kuitansi','buku_besar','kasus_refund','pencairan','ulasan','pengaduan','bukti_pengaduan','tindak_lanjut_pengaduan','notifikasi','pengiriman_notifikasi','outbox']
assert set(names)=={e['table'] for e in dictionary}
tables={e['table']:e for e in dictionary};pos={};y=100;boxes=[]
for row in range(6):
 group=names[row*5:(row+1)*5];rh=max(50+24*len(tables[t]['columns']) for t in group)
 for col,t in enumerate(group):
  x=100+col*680;hh=50+24*len(tables[t]['columns']);pos[t]=(x,y,570,hh);boxes.append((x,y,570,hh))
 y+=rh+160
w=3500;h=y+140+34*26;parts=[text(w/2,30,'RAT PAPIKOS - skema relasional fisik: 29 tabel','middle',True),text(w/2,60,'Semua kolom SQL, tipe, PK/FK dan nullability; konektor FK ke baris PK induk','middle')]
routes=[];occ={};mapping=[];rowids={}
for t in names:
 e=tables[t];x,yy,ww,hh=pos[t]
 for f in e['fks']:
  idx=len(mapping)+1;rid=f'R{idx:02}';rowids[(t,f['column'])]=rid
  ci=next(i for i,c in enumerate(e['columns']) if c['name']==f['column'])
  px,py,pw,ph=pos[f['target']];pi=next(i for i,c in enumerate(tables[f['target']]['columns']) if c['name']==f['target_column'])
  sy=yy+50+ci*24-6;ey=py+50+pi*24-6
  routes.append(line([(x+ww,sy)]+route((x+ww+16,sy),(px+pw+16,ey),boxes,occ)+[(px+pw,ey)]))
  unique=any(u['columns']==[f['column']] and not u['partial'] for u in e['unique'])
  mapping.append(f'{rid}: {t}.{f["column"]} = {f["target"]}.{f["target_column"]}; anak 0..{1 if unique else "*"}; induk {"0..1" if f["nullable"] else "1"}')
parts.append('<g class="connectors">'+''.join(routes)+'</g>')
for t in names:
 e=tables[t];x,yy,ww,hh=pos[t]
 parts.append(f'<g class="entity"><rect x="{x}" y="{yy}" width="{ww}" height="{hh}" fill="white" stroke="black"/>'+text(x+ww/2,yy+26,t,'middle',True)+line([(x,yy+35),(x+ww,yy+35)]))
 for i,c in enumerate(e['columns']):
  rid=rowids.get((t,c['name']));key='PK' if c['pk'] else f'FK {rid}' if rid else ''
  ry=yy+50+i*24
  parts+= [text(x+12,ry,c['name']),text(x+300,ry,c['type']),text(x+390,ry,key),text(x+470,ry,'NOT NULL' if c['required'] or c['pk'] else 'NULL')]
 parts.append('</g>')
parts+=[text(100,y+20,'Daftar relasi FK: kode pada kolom FK menunjuk pemetaan di bawah. Garis penuh menghubungkan FK ke PK; tanpa arah proses.',bold=True),text(100,y+48,'Kardinalitas: anak 0..* atau 0..1 (FK UNIQUE); induk 1 (NOT NULL) atau 0..1 (NULL).')]
for i,m in enumerate(mapping):parts.append(text(100,y+85+i*26,m))
h=y+125+len(mapping)*26
(BASE/'uml'/'RAT-PAPIKOS.svg').write_text(svg(w,h,parts))
(BASE/'hasil'/'FK-MAPPING.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2))
print('Laid out 5 UCD views and 29-table RAT with straight obstacle-avoiding connectors.')
