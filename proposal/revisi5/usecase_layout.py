from pathlib import Path
import json,math,random,html,numpy as np
BASE=Path(__file__).resolve().parent
cat=json.loads((BASE/'katalog-use-case.json').read_text());cases={int(c['id'][-2:]):c for c in cat}
def text(x,y,s,anchor='middle',bold=False):return f'<text x="{x}" y="{y}" font-family="Times New Roman" font-size="16" text-anchor="{anchor}"'+(' font-weight="bold"' if bold else '')+f'>{html.escape(str(s))}</text>'
def segment(a,b,dashed=False,arrow=False):
 ax,ay=a;bx,by=b
 s=f'<line x1="{ax}" y1="{ay}" x2="{bx}" y2="{by}" stroke="black" stroke-width="1"'+(' stroke-dasharray="7 5"' if dashed else '')+'/>'
 if arrow:
  d=math.hypot(bx-ax,by-ay);ux=(bx-ax)/d;uy=(by-ay)/d
  s+=segment((bx-ux*12-uy*6,by-uy*12+ux*6),b)+segment((bx-ux*12+uy*6,by-uy*12-ux*6),b)
 return s
def hit(a,b,cx,cy,rx=210,ry=60):
 ax=(a[0]-cx)/rx;ay=(a[1]-cy)/ry;dx=(b[0]-a[0])/rx;dy=(b[1]-a[1])/ry
 t=max(0,min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy)))
 return (ax+t*dx)**2+(ay+t*dy)**2<1.04
def ovalport(center,source):
 x,y=center;dx=source[0]-x;dy=source[1]-y;t=1/math.sqrt(dx*dx/210**2+dy*dy/60**2)
 return x+t*dx,y+t*dy
def render(ids,name,initial):
 rows=len(initial);width=4200;height=300+rows*180
 slots=[(1400 if col==0 else 2800,180+row*180) for row in range(rows) for col in range(2)]
 assignment=[n for pair in initial for n in pair]
 used={a for n in ids if n<18 for a in cases[n]['actors']}
 actors=[a for a in ['Pengunjung','Penyewa','Pemilik Kos','Admin'] if a in used]+(['Midtrans'] if 11 in ids else [])
 xactor={a:110 if a in ['Pengunjung','Penyewa'] else 4090 for a in actors}
 ys={a:height*(i+1)/(len(actors)+1) for i,a in enumerate(actors)}
 assocs=[(a,n) for n in ids if n<18 for a in cases[n]['actors']]+([('Midtrans',11)] if 11 in ids else [])
 relations=[(1,18,'include'),(5,2,'extend'),(19,9,'extend')]
 relations=[r for r in relations if r[0] in ids and r[1] in ids]
 def lines(order,ay):
  pos={n:((2100,slots[i][1]) if order[i^1]==0 else slots[i]) for i,n in enumerate(order) if n}
  result=[]
  for a,n in assocs:
   start=(xactor[a]+(25 if xactor[a]<1000 else -25),ay[a]);result.append((start,ovalport(pos[n],start),n,a))
  return result,pos
 def score(order,ay):
  links,pos=lines(order,ay);cost=0
  starts=np.array([l[0] for l in links]);ends=np.array([l[1] for l in links]);centers=np.array(list(pos.values()));ns=np.array(list(pos));targets=np.array([l[2] for l in links])
  aa=(starts[:,None,:]-centers[None,:,:])/np.array([210,60]);delta=(ends-starts)[:,None,:]/np.array([210,60]);tt=np.clip(-np.sum(aa*delta,axis=2)/np.sum(delta*delta,axis=2),0,1)
  hits=np.sum((aa+tt[:,:,None]*delta)**2,axis=2)<1.04
  cost+=int(np.sum(hits&(targets[:,None]!=ns[None,:])))*100000
  for a,b,target,actor in links:
   # Keep connectors away from the actor labels and other stick figures.
   for other in actors:
    if other!=actor and hit(a,b,xactor[other],ay[other]+25,95,75):cost+=100000
  def cross(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
  d=ends-starts
  o1=cross(d[:,None,:],starts[None,:,:]-starts[:,None,:]);o2=cross(d[:,None,:],ends[None,:,:]-starts[:,None,:])
  crossings=(o1*o2<0)&(o1.T*o2.T<0)
  cost+=int(np.sum(np.triu(crossings,1)))
  for a in actors:
   for b in actors:
    if a<b and xactor[a]==xactor[b] and abs(ay[a]-ay[b])<190:cost+=100000
  return cost
 # Keep related secondary use cases beside their bases; optimize the other slots.
 fixed={n for a,b,_ in relations for n in [a,b]}
 free=[i for i,n in enumerate(assignment) if n not in fixed]
 rng=random.Random(431+len(ids));current=score(assignment,ys);best=(current,assignment[:],dict(ys),dict(xactor))
 for it in range(25000 if len(ids)>10 else 6000):
  order=assignment[:];ay=dict(ys);oldxs=dict(xactor)
  if rng.random()<.5 and len(free)>1:
   i,j=rng.sample(free,2);order[i],order[j]=order[j],order[i]
  elif rng.random()<.4 and relations:
   a,b,_=rng.choice(relations);i=order.index(a);j=order.index(b);order[i],order[j]=order[j],order[i]
  else:
   a=rng.choice(actors)
   if rng.random()<.4:
    xactor[a]=max(90,min(330,xactor[a]+rng.uniform(-130,130))) if a in ['Pengunjung','Penyewa'] else max(3870,min(4110,xactor[a]+rng.uniform(-130,130)))
   else:ay[a]=max(120,min(height-170,ay[a]+rng.uniform(-230,230)))
  value=score(order,ay);temp=max(.4,80000*(1-it/(25000 if len(ids)>10 else 6000))**3)
  if value<current or rng.random()<math.exp(min(0,(current-value)/temp)):assignment=order;ys=ay;current=value
  else:xactor.update(oldxs)
  if current<best[0]:best=(current,assignment[:],dict(ys),dict(xactor))
  if best[0]<100000 and it>2500:break
 _,assignment,ys,bestxs=best;xactor.update(bestxs);links,pos=lines(assignment,ys)
 parts=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}px" height="{height}px" viewBox="0 0 {width} {height}"><rect width="{width}" height="{height}" fill="white"/>',text(width/2,30,'Use Case Diagram PAPIKOS - '+('lengkap' if len(ids)==19 else name),bold=True),f'<rect x="600" y="65" width="3000" height="{height-150}" fill="none" stroke="black"/>',text(2100,94,'Sistem PAPIKOS',bold=True),'<g class="connectors">']
 for a,b,n,actor in links:parts.append(segment(a,b))
 for a,b,kind in relations:
  start=ovalport(pos[a],pos[b]);end=ovalport(pos[b],pos[a]);parts.append(segment(start,end,True,True))
 parts.append('</g>')
 for n,(x,y) in pos.items():
  c=cases[n];parts.append(f'<g class="entity"><ellipse cx="{x}" cy="{y}" rx="210" ry="60" fill="white" stroke="black"/>'+text(x,y-17,c['id'],bold=True)+text(x,y+7,c['title']))
  if n in [2,9]:parts.append(text(x,y+31,'extension point: '+('pemulihan akses' if n==2 else 'pengurutan hasil')))
  parts.append('</g>')
 def recthit(a,b,x,y,w,h):
  low=0;high=1
  for origin,delta,left,right in [(a[0],b[0]-a[0],x,x+w),(a[1],b[1]-a[1],y,y+h)]:
   if not delta:
    if not left<=origin<=right:return False
   else:
    l=(left-origin)/delta;r=(right-origin)/delta
    low=max(low,min(l,r));high=min(high,max(l,r))
  return low<=high
 label_boxes=[]
 for a,b,kind in relations:
  mid=(pos[a][0]+pos[b][0])/2;basey=pos[a][1]
  candidates=[(mid+dx,basey+dy) for dy in [-17,37,-37,57,-72,90] for dx in [0,-65,65]]
  def labelscore(p):
   x,y=p;box=(x-60,y-18,120,22)
   return sum(recthit(aa,bb,*box) for aa,bb,_,_ in links)+100*sum(recthit((x-60,y-18),(x+60,y+4),cx,cy,cw,ch) for cx,cy,cw,ch in label_boxes)
  x,y=min(candidates,key=labelscore);label_boxes.append((x-60,y-18,120,22))
  parts.append(text(x,y,'«'+kind+'»'))
 for a in actors:
  x=xactor[a];y=ys[a];parts.append(f'<circle cx="{x}" cy="{y-31}" r="12" fill="white" stroke="black"/>'+segment((x,y-19),(x,y+18))+segment((x-25,y),(x+25,y))+segment((x,y+18),(x-23,y+45))+segment((x,y+18),(x+23,y+45))+text(x,y+68,a))
 parts+=[text(2100,height-48,'UC-05 extend UC-02 saat lupa sandi; UC-19 extend UC-09 saat urutan jarak dipilih.'),text(2100,height-22,'Asosiasi langsung tanpa panah; include/extend berpanah terbuka. Perpotongan tanpa titik bukan hubungan baru.'),'</svg>']
 (BASE/'uml'/f'{name}.svg').write_text(''.join(parts))
 # Source geometry is also kept as structured data for review/rebuild.
 return dict(file=name+'.svg',rows=[[assignment[i],assignment[i+1]] for i in range(0,len(assignment),2)],actors={a:{'x':xactor[a],'y':ys[a]} for a in actors},positions=pos,score=best[0],node_crossings=sum(hit(a,b,x,y) for a,b,t,_ in links for n,(x,y) in pos.items() if n!=t),association_segments=[dict(actor=a,uc=n,start=p,end=q) for p,q,n,a in links])
results=[]
results.append(render(list(range(1,20)),'UCD-PAPIKOS',[[1,18],[2,5],[3,0],[4,0],[7,8],[9,19],[10,0],[11,6],[12,13],[14,0],[15,0],[16,0],[17,0]]))
for name,pairs in [('01-AKUN',[[1,18],[2,5],[3,4],[6,0]]),('02-KOS',[[7,8],[9,19]]),('03-TRANSAKSI',[[10,11],[12,13]]),('04-LAYANAN',[[14,15],[16,0],[17,0]])]:
 results.append(render([n for row in pairs for n in row if n],'UCD-'+name,pairs))
(BASE/'hasil'/'UCD-GEOMETRY.json').write_text(json.dumps(results,indent=2))
print([(r['file'],r['node_crossings']) for r in results])
