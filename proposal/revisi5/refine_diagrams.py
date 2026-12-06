"""Presentation: one final per activity, only necessary merges, compact UCD."""
from pathlib import Path
import ast,json,math,heapq,html,textwrap,xml.etree.ElementTree as ET
BASE=Path(__file__).resolve().parent
namespace={'html':html,'math':math,'heapq':heapq}
source=ast.parse((BASE.parent/'revisi4'/'layout.py').read_text())
functions=[n for n in source.body if isinstance(n,ast.FunctionDef) and n.name in ['esc','text','line','svg','route']]
exec(compile(ast.Module(body=functions,type_ignores=[]),'<vector-layout>','exec'),namespace)
text,line,svg,route=[namespace[n] for n in ['text','line','svg','route']]
models=json.loads((BASE/'hasil'/'ACTIVITY-GRAPH.json').read_text())
updated=[]
for model in models:
    nodes={n['id']:dict(n) for n in model['nodes']};edges=[dict(e) for e in model['edges']]
    finals=[n['id'] for n in nodes.values() if n['kind']=='stop']
    if len(finals)>1:
        merge=max(nodes)+1;final=merge+1
        nodes[merge]={'id':merge,'kind':'merge','lane':'PAPIKOS','label':''}
        nodes[final]={'id':final,'kind':'stop','lane':'PAPIKOS','label':''}
        for e in edges:
            if e['target'] in finals:e['target']=merge
        for n in finals:del nodes[n]
        edges.append({'source':merge,'target':final,'guard':'','side':'bottom'})
    # A merge with one incoming flow provides no selection or synchronization.
    changed=True
    while changed:
        changed=False
        for n in list(nodes.values()):
            if n['kind']!='merge':continue
            incoming=[e for e in edges if e['target']==n['id']];outgoing=[e for e in edges if e['source']==n['id']]
            if len(outgoing)==1 and (len(incoming)==1 or nodes[outgoing[0]['target']]['kind']=='merge'):
                for e in incoming:e['target']=outgoing[0]['target']
                edges.remove(outgoing[0]);del nodes[n['id']];changed=True;break
    starts=[n['id'] for n in nodes.values() if n['kind']=='start'];assert len(starts)==1
    indegree={n:0 for n in nodes};adj={n:[] for n in nodes}
    for e in edges:indegree[e['target']]+=1;adj[e['source']].append(e['target'])
    order=[];queue=[starts[0]];rank={starts[0]:0};remaining=dict(indegree)
    while queue:
        n=queue.pop(0);order.append(n)
        for target in adj[n]:
            rank[target]=max(rank.get(target,0),rank[n]+1);remaining[target]-=1
            if not remaining[target]:queue.append(target)
    assert len(order)==len(nodes),model['id']
    for n in nodes.values():
        if n['kind']=='decision':
            outs=[e for e in edges if e['source']==n['id']]
            assert len(outs)==2 and all(e['guard'] for e in outs),model['id']
        if n['kind']=='merge':assert indegree[n['id']]>=2 and len(adj[n['id']])==1
        if n['kind']=='stop':assert not adj[n['id']]
    assert sum(n['kind']=='stop' for n in nodes.values())==1
    lanes=[]
    for n in model['nodes']:
        if n['lane'] not in lanes:lanes.append(n['lane'])
    external={'Layanan Identitas','Gateway OTP','Layanan Email','Layanan Pesan','Layanan Peta / Media','Midtrans','Layanan Peta','Penyimpanan Media'}
    lanes=[l for l in lanes if l!='PAPIKOS' and l not in external]+['PAPIKOS']+[l for l in lanes if l in external]
    bounds={lane:(25+i*620,620) for i,lane in enumerate(lanes)}
    gutter=60+len(edges)*24
    bounds={lane:(left+gutter,w) for lane,(left,w) in bounds.items()}
    x=25+gutter+len(lanes)*620+gutter
    yy=150
    # One action per row keeps branch exits and return paths in separate bands.
    for nid in order:
        n=nodes[nid];n['lines']=textwrap.wrap(n.get('label',''),31 if n['kind']=='decision' else 38)
        n['w']=440 if n['kind']=='decision' else 330 if n['kind']=='action' else 40
        n['h']=max(160,40+len(n['lines'])*24) if n['kind']=='decision' else max(64,24+len(n['lines'])*24) if n['kind']=='action' else 40
        incoming=sum(e['target']==nid for e in edges)
        yy+=80+incoming*24
        left,width=bounds[n['lane']];n.update(x=left+width/2,y=yy+n['h']/2)
        yy+=n['h']+80
    connectors=[];labels=[];incoming_index={};paths=[]
    for i,e in enumerate(edges):
        a=nodes[e['source']];b=nodes[e['target']]
        from_left=e['side']=='left'
        gx=40+i*24 if from_left else x-40-i*24
        if e['side'] in ['left','right']:
            p=(a['x']+(-a['w']/2 if from_left else a['w']/2),a['y'])
            start_y=p[1]
        else:
            p=(a['x'],a['y']+a['h']/2);start_y=p[1]+32
        incoming=[v for v in edges if v['target']==b['id']]
        port=incoming_index.get(b['id'],0);incoming_index[b['id']]=port+1
        dx=(port-(len(incoming)-1)/2)*8
        q=(b['x']+dx,b['y']-b['h']/2+(abs(dx)*b['h']/b['w'] if b['kind']=='merge' else 0))
        end_y=b['y']-b['h']/2-32-port*24
        pts=[p]
        if start_y!=p[1]:pts.append((p[0],start_y))
        pts.extend([(gx,start_y),(gx,end_y),(q[0],end_y),q])
        if a['kind']!='decision' and len(incoming)==1 and order.index(b['id'])==order.index(a['id'])+1:
            pts=[p,(p[0],start_y),(q[0],start_y),q] if p[0]!=q[0] else [p,q]
        # Compress consecutive collinear points for editable export.
        slim=[pts[0]]
        for j,v in enumerate(pts[1:-1],1):
            if not(pts[j-1][0]==v[0]==pts[j+1][0] or pts[j-1][1]==v[1]==pts[j+1][1]):slim.append(v)
        slim.append(pts[-1]);paths.append(slim);connectors.append(line(slim,arrow=True))
        e['points']=slim
        if e['guard']:labels.append(text(p[0]+(-16 if from_left else 16),p[1]-14,'['+e['guard']+']','end' if from_left else 'start'))
    # Assert that distinct connectors do not share any positive-length segment.
    for i,points in enumerate(paths):
        for others in paths[i+1:]:
            for a,b in zip(points,points[1:]):
                for c,d in zip(others,others[1:]):
                    if a[0]==b[0]==c[0]==d[0]:assert min(max(a[1],b[1]),max(c[1],d[1]))<=max(min(a[1],b[1]),min(c[1],d[1])),model['id']
                    if a[1]==b[1]==c[1]==d[1]:assert min(max(a[0],b[0]),max(c[0],d[0]))<=max(min(a[0],b[0]),min(c[0],d[0])),model['id']
    # The actual scenario title is taken from the existing source diagram.
    old=ET.parse(BASE/'uml'/(model['id']+'.svg')).getroot()
    title=next(t.text for t in old.iter('{http://www.w3.org/2000/svg}text') if (t.text or '').startswith('Activity Diagram'))
    h=int(yy+30);parts=[text(x/2,30,title,'middle',True)]
    for lane,(left,w) in bounds.items():parts.extend([f'<rect x="{left}" y="60" width="{w}" height="{h-90}" fill="none" stroke="black"/>',text(left+w/2,87,lane,'middle',True),line([(left,104),(left+w,104)])])
    parts.append('<g class="connectors">'+''.join(connectors)+'</g>')
    for n in nodes.values():
        nx,ny,w,nh=n['x'],n['y'],n['w'],n['h'];parts.append('<g class="entity">')
        if n['kind'] in ['decision','merge']:parts.append(f'<polygon points="{nx},{ny-nh/2} {nx+w/2},{ny} {nx},{ny+nh/2} {nx-w/2},{ny}" fill="white" stroke="black"/>')
        elif n['kind']=='action':parts.append(f'<rect x="{nx-w/2}" y="{ny-nh/2}" width="{w}" height="{nh}" rx="12" fill="white" stroke="black"/>')
        elif n['kind']=='start':parts.append(f'<circle cx="{nx}" cy="{ny}" r="10" fill="black"/>')
        elif n['kind']=='stop':parts.append(f'<circle cx="{nx}" cy="{ny}" r="13" fill="white" stroke="black"/><circle cx="{nx}" cy="{ny}" r="8" fill="black"/>')
        for i,word in enumerate(n['lines']):parts.append(text(nx,ny-(len(n['lines'])-1)*12+i*24+5,word,'middle'))
        parts.append('</g>')
    parts.extend(labels)
    (BASE/'uml'/(model['id']+'.svg')).write_text(svg(int(x+25),h,parts))
    updated.append({**model,'nodes':list(nodes.values()),'edges':edges})
(BASE/'hasil'/'ACTIVITY-GRAPH.json').write_text(json.dumps(updated,ensure_ascii=False,indent=2))

# An affine horizontal contraction preserves straight edges and their topology.
p=BASE/'uml'/'UCD-PAPIKOS.svg';root=ET.parse(p).getroot();factor=.60;ns='{http://www.w3.org/2000/svg}'
if float(root.get('width').replace('px',''))>3000:
    for el in root.iter():
        if el is root:continue
        for attr in ['x','cx','x1','x2','width','rx']:
            if attr in el.attrib:el.set(attr,str(float(el.get(attr))*factor))
        if el.tag==ns+'text':el.attrib.pop('textLength',None)
    for parent in root.iter():
        for el in list(parent):
            if el.tag==ns+'text' and (el.text or '').startswith('extension point: '):
                name=el.text.split(': ',1)[1];cy=float(el.get('y'))-31
                el.text='extension point';el.set('y',str(cy+27))
                lower=ET.Element(ns+'text',dict(el.attrib));lower.set('y',str(cy+45));lower.text=name;parent.insert(list(parent).index(el)+1,lower)
    width=float(root.get('width').replace('px',''))*factor;root.set('width',f'{width}px');root.set('viewBox',f'0 0 {width} '+root.get('height').replace('px',''))
    ET.register_namespace('','http://www.w3.org/2000/svg');ET.ElementTree(root).write(p,encoding='unicode')
right_heads=[float(e.get('cx')) for e in root.iter(ns+'circle') if float(e.get('cx'))>float(root.get('width').replace('px',''))/2]
if right_heads:
    label_x=max(right_heads)+30
    for e in root.iter(ns+'text'):
        if e.text in ['Pemilik Kos','Admin','Midtrans']:
            e.set('x',str(label_x));e.set('text-anchor','start');e.attrib.pop('textLength',None)
    width=max(float(root.get('width').replace('px','')),label_x+140)
    root.set('width',f'{width}px');root.set('viewBox',f'0 0 {width} '+root.get('height').replace('px',''))
    ET.register_namespace('','http://www.w3.org/2000/svg');ET.ElementTree(root).write(p,encoding='unicode')
print('25 activities use one final, two guarded decision branches, and necessary merges; UCD is compact.')
