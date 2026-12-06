from pathlib import Path
import xml.etree.ElementTree as ET
import json
from presentation_ids import display_ids

BASE=Path(__file__).resolve().parent
target=BASE/'presentation-uml';target.mkdir(exist_ok=True)
sources=[BASE/'uml'/'UCD-PAPIKOS.svg']+sorted((BASE/'uml').glob('SD-*.svg'))+sorted((BASE/'uml').glob('AD-*.svg'))+[BASE/'uml'/'RAT-PAPIKOS.svg']
for p in sources:
    content=display_ids(p.read_text())
    root=ET.fromstring(content)
    for t in root.iter('{http://www.w3.org/2000/svg}text'):t.attrib.pop('textLength',None)
    # Keep the default SVG namespace so browser and editable export agree.
    ET.register_namespace('','http://www.w3.org/2000/svg')
    ET.register_namespace('xlink','http://www.w3.org/1999/xlink')
    (target/display_ids(p.name)).write_text(ET.tostring(root,encoding='unicode'))
    source=p.with_suffix('.puml')
    if source.exists() and not p.name.startswith('AD-'):(target/display_ids(source.name)).write_text(display_ids(source.read_text()))
    if p.name.startswith('AD-'):
        obsolete=target/display_ids(source.with_suffix('.puml').name)
        if obsolete.exists():obsolete.unlink()
print(f'Prepared {len(sources)} diagrams with alphanumeric numbering.')

for model in json.loads((BASE/'hasil'/'ACTIVITY-GRAPH.json').read_text()):
    (target/(display_ids(model['id'])+'.graph.json')).write_text(display_ids(json.dumps({'id':model['id'],'nodes':model['nodes'],'edges':model['edges']},ensure_ascii=False,indent=2)))
