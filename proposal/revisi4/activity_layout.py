"""Render structured activity AST with roomy decisions and explicit guarded edges."""
from pathlib import Path
import json,re,textwrap
# This import also refreshes the matching UCD/RAT layouts.
from layout import BASE,text,line,svg,route
cat=json.loads((BASE/'katalog-use-case.json').read_text())
models=[]
for c in cat:
 source=c['activity'].splitlines();lane='PAPIKOS';index=0
 def parse():
  global index,lane
  result=[]
  while index<len(source):
   s=source[index].strip()
   if s=='endif' or s.startswith('else '):break
   index+=1
   if s.startswith('|'):
    lane=s.strip('|');continue
   if s in ['start','stop']:result.append(dict(kind=s,lane=lane));continue
   if s.startswith(':'):
    chunks=[s[1:]]
    while not chunks[-1].endswith(';'):
     if index>=len(source):raise ValueError('Unterminated action')
     chunks.append(source[index].strip());index+=1
    label=' '.join(chunks)[:-1].replace('\\n',' ')
    result.append(dict(kind='action',lane=lane,label=label));continue
   m=re.fullmatch(r'if \((.*?)\) then \((.*?)\)',s)
   if m:
    node=dict(kind='decision',lane=lane,label=m[1].replace('\\n',' '),yes=m[2].strip('[]'))
    node['then']=parse();node['no']='Tidak';node['else']=[]
    if index<len(source) and source[index].strip().startswith('else '):
     node['no']=re.search(r'else \((.*)\)',source[index].strip())[1].strip('[]');index+=1;node['else']=parse()
    if index>=len(source) or source[index].strip()!='endif':raise ValueError('Unbalanced decision')
    index+=1;result.append(node);continue
   if s:raise ValueError(f'Unsupported activity {c["id"]}: {s}')
  return result
 ast=parse();lanes=[]
 for ln in re.findall(r'^\s*\|([^|]+)\|\s*$',c['activity'],flags=re.M):
  if ln not in lanes:lanes.append(ln)
 if 'PAPIKOS' not in lanes:lanes.append('PAPIKOS')
 # Business actor lanes at left, application in middle, external participants at right.
 externals={'Layanan Identitas','Gateway OTP','Layanan Email','Layanan Pesan','Layanan Peta / Media','Midtrans','Layanan Peta','Penyimpanan Media'}
 lanes=[ln for ln in lanes if ln!='PAPIKOS' and ln not in externals]+['PAPIKOS']+[ln for ln in lanes if ln in externals]
 xpos={};bounds=[];cursor=25
 for ln in lanes:
  width=1250 if ln=='PAPIKOS' else 650;xpos[ln]=cursor+width/2;bounds.append((cursor,width,ln));cursor+=width
 nodes=[];edges=[];y=160
 def new(kind,ln,label='',depth=0):
  global y
  width=500 if kind=='decision' else 340 if kind=='action' else 26
  label_lines=textwrap.wrap(label,38 if kind=='action' else 31)
  height=max(150,36+len(label_lines)*24) if kind=='decision' else max(64,24+len(label_lines)*24) if kind=='action' else 26
  x=xpos[ln]+(min(depth,8)*38-100 if ln=='PAPIKOS' else 0)
  node=dict(id=len(nodes),kind=kind,lane=ln,label=label,x=x,y=y,w=width,h=height,lines=label_lines)
  nodes.append(node);y+=height+100;return node['id']
 def edge(a,b,guard='',side='bottom'):
  if a is not None and b is not None:edges.append(dict(source=a,target=b,guard=guard,side=side))
 def sequence(items,incoming=None,guard='',side='bottom',depth=0):
  current=incoming;first=True
  for item in items:
   k=item['kind'];ln=item['lane']
   idx=new(k,ln,item.get('label',''),depth)
   edge(current,idx,guard if first else '',side if first else 'bottom');first=False
   if k=='decision':
    left=sequence(item['then'],idx,item['yes'],'left',depth+1)
    right=sequence(item['else'],idx,item['no'],'right',depth+1)
    if not item['then']:left=idx
    if not item['else']:right=idx
    if left is not None or right is not None:
     merge=new('merge','PAPIKOS','',depth)
     edge(left,merge,item['yes'] if left==idx else '','left' if left==idx else 'bottom')
     edge(right,merge,item['no'] if right==idx else '','right' if right==idx else 'bottom');current=merge
    else:current=None
   elif k=='stop':current=None
   else:current=idx
  return current
 sequence(ast)
 boxes=[(n['x']-n['w']/2,n['y']-n['h']/2,n['w'],n['h']) for n in nodes];occ={};connectors=[];guards=[]
 for e in edges:
  if not e['guard']:continue
  a=nodes[e['source']];label='['+e['guard']+']';width=len(label)*8.5+12
  if e['side']=='left':gx=a['x']-a['w']/2-16-width
  elif e['side']=='right':gx=a['x']+a['w']/2+16
  else:gx=a['x']+14
  gy=a['y'] if e['side']!='bottom' else a['y']+a['h']/2
  boxes.append((gx,gy-34,width,24))
 for e in edges:
  a=nodes[e['source']];b=nodes[e['target']]
  if e['side']=='left':p=(a['x']-a['w']/2,a['y']);start=(p[0]-16,p[1]);gx=p[0]-16;ga='end'
  elif e['side']=='right':p=(a['x']+a['w']/2,a['y']);start=(p[0]+16,p[1]);gx=p[0]+16;ga='start'
  else:p=(a['x'],a['y']+a['h']/2);start=(p[0],p[1]+16);gx=p[0]+14;ga='start'
  q=(b['x'],b['y']-b['h']/2);end=(q[0],q[1]-16)
  connectors.append(line([p]+route(start,end,boxes,occ)+[q],arrow=True))
  if e['guard']:guards.append(text(gx,p[1]-14,'['+e['guard']+']',ga))
 height=int(y+30);parts=[text(cursor/2,30,f'Activity Diagram {c["id"]} - {c["title"]}','middle',True)]
 for x,w,ln in bounds:parts+=[f'<rect x="{x}" y="60" width="{w}" height="{height-90}" fill="none" stroke="black"/>',text(x+w/2,88,ln,'middle',True),line([(x,105),(x+w,105)])]
 parts+=['<g class="connectors">'+''.join(connectors)+'</g>']
 for n in nodes:
  x,yy,w,h=n['x'],n['y'],n['w'],n['h'];kind=n['kind']
  parts.append('<g class="entity">')
  if kind in ['decision','merge']:parts.append(f'<polygon points="{x},{yy-h/2} {x+w/2},{yy} {x},{yy+h/2} {x-w/2},{yy}" fill="white" stroke="black"/>')
  elif kind=='action':parts.append(f'<rect x="{x-w/2}" y="{yy-h/2}" width="{w}" height="{h}" rx="12" fill="white" stroke="black"/>')
  elif kind=='start':parts.append(f'<circle cx="{x}" cy="{yy}" r="10" fill="black"/>')
  elif kind=='stop':parts.append(f'<circle cx="{x}" cy="{yy}" r="13" fill="white" stroke="black"/><circle cx="{x}" cy="{yy}" r="8" fill="black"/>')
  for i,s in enumerate(n['lines']):parts.append(text(x,yy-(len(n['lines'])-1)*12+i*24+5,s,'middle'))
  parts.append('</g>')
 parts+=guards
 (BASE/'uml'/('AD-'+c['id']+'.svg')).write_text(svg(int(cursor+25),height,parts))
 models.append(dict(id=c['id'],nodes=nodes,edges=edges))
(BASE/'hasil'/'ACTIVITY-GRAPH.json').write_text(json.dumps(models,ensure_ascii=False,indent=2))
print('Rendered 25 structured activities: roomy diamonds, exclusive guards, explicit merges and terminal nodes.')
