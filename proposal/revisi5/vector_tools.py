from pathlib import Path
import re, json, html, xml.etree.ElementTree as ET, zlib, base64
NS="{http://www.w3.org/2000/svg}"
def color(v):
    if not v.startswith('#'):
        return v
    h = v[1:]
    if len(h) == 3:
        h = ''.join((c * 2 for c in h))
    n = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    return '#000000' if sum(n) / 3 < 128 else '#FFFFFF'

def stencil(name, points, commands=None):
    xs = [x for x, y in points]
    ys = [y for x, y in points]
    x, y = (min(xs), min(ys))
    w = max(0.1, max(xs) - x)
    h = max(0.1, max(ys) - y)
    shape = ET.Element('shape', {'name': name, 'w': '100', 'h': '100', 'aspect': 'variable', 'strokewidth': 'inherit'})
    ET.SubElement(shape, 'connections')
    fg = ET.SubElement(shape, 'foreground')
    path = ET.SubElement(fg, 'path')

    def norm(px, py):
        return (str((px - x) / w * 100), str((py - y) / h * 100))
    if commands:
        for cmd, vs in commands:
            if cmd in ('M', 'L'):
                xx, yy = norm(*vs)
                ET.SubElement(path, 'move' if cmd == 'M' else 'line', x=xx, y=yy)
            elif cmd == 'C':
                ps = [norm(*vs[i:i + 2]) for i in range(0, 6, 2)]
                ET.SubElement(path, 'curve', dict(zip(['x1', 'y1', 'x2', 'y2', 'x3', 'y3'], [v for pp in ps for v in pp])))
            elif cmd == 'Q':
                ps = [norm(*vs[i:i + 2]) for i in range(0, 4, 2)]
                ET.SubElement(path, 'quad', dict(zip(['x1', 'y1', 'x2', 'y2'], [v for pp in ps for v in pp])))
            elif cmd == 'A':
                xx, yy = norm(vs[5], vs[6])
                ET.SubElement(path, 'arc', {'rx': str(vs[0] / w * 100), 'ry': str(vs[1] / h * 100), 'x-axis-rotation': str(vs[2]), 'large-arc-flag': str(int(vs[3])), 'sweep-flag': str(int(vs[4])), 'x': xx, 'y': yy})
            elif cmd == 'Z':
                ET.SubElement(path, 'close')
    else:
        for i, (px, py) in enumerate(points):
            xx, yy = norm(px, py)
            ET.SubElement(path, 'move' if i == 0 else 'line', x=xx, y=yy)
        ET.SubElement(path, 'close')
    ET.SubElement(fg, 'fillstroke')
    xml = ET.tostring(shape, encoding='utf-8')
    from urllib.parse import quote
    compressor = zlib.compressobj(wbits=-15)
    enc = base64.b64encode(compressor.compress(quote(xml.decode(), safe="~()*!.'-").encode()) + compressor.flush()).decode()
    return (f'stencil({enc})', (x, y, w, h))

def parse_path(d):
    tok = re.findall('[A-Za-z]|[-+]?(?:\\d*\\.\\d+|\\d+)(?:[eE][-+]?\\d+)?', d)
    i = 0
    cmd = None
    current = (0, 0)
    start = (0, 0)
    out = []
    points = []
    lengths = {'M': 2, 'L': 2, 'C': 6, 'Q': 4, 'A': 7, 'H': 1, 'V': 1, 'Z': 0}
    while i < len(tok):
        if tok[i].isalpha():
            cmd = tok[i]
            i += 1
        upper = cmd.upper()
        if upper == 'Z':
            out.append(('Z', []))
            current = start
            cmd = None
            continue
        if upper not in lengths:
            raise ValueError(f'Unsupported SVG path {cmd}')
        n = lengths[upper]
        v = list(map(float, tok[i:i + n]))
        i += n
        if upper == 'H':
            v = [v[0] + (current[0] if cmd.islower() else 0), current[1]]
            upper = 'L'
        elif upper == 'V':
            v = [current[0], v[0] + (current[1] if cmd.islower() else 0)]
            upper = 'L'
        elif cmd.islower():
            for j in [5] if upper == 'A' else range(0, len(v), 2):
                v[j] += current[0]
                v[j + 1] += current[1]
        out.append((upper, v))
        if upper == 'A':
            points.append((v[5], v[6]))
            current = (v[5], v[6])
        else:
            points.extend(zip(v[::2], v[1::2]))
            current = tuple(v[-2:])
        if upper == 'M':
            start = current
            cmd = 'l' if cmd.islower() else 'L'
    return (list(points), out)

def svg_to_drawio(svg, file_root):
    source = ET.fromstring(svg.read_text())
    width = float(source.attrib['width'].replace('px', ''))
    height = float(source.attrib['height'].replace('px', ''))
    diagram = ET.SubElement(file_root, 'diagram', {'id': svg.stem, 'name': svg.stem})
    model = ET.SubElement(diagram, 'mxGraphModel', {'grid': '1', 'gridSize': '10', 'page': '1', 'pageScale': '1', 'pageWidth': str(int(width + 30)), 'pageHeight': str(int(height + 30)), 'background': '#FFFFFF'})
    root = ET.SubElement(model, 'root')
    ET.SubElement(root, 'mxCell', id='0')
    ET.SubElement(root, 'mxCell', id='1', parent='0')
    count = 1
    for e in source.iter():
        tag = e.tag.replace(NS, '')
        if tag not in {'rect', 'ellipse', 'circle', 'polygon', 'polyline', 'line', 'path', 'text'}:
            continue
        a = e.attrib
        if a.get('visibility') == 'hidden':
            continue
        count += 1
        fill = a.get('fill', 'none')
        stroke = 'none'
        css = dict((x.split(':', 1) for x in a.get('style', '').split(';') if ':' in x))
        stroke = a.get('stroke', css.get('stroke', 'none'))
        sw = css.get('stroke-width', a.get('stroke-width', '1'))
        base = f'html=1;fillColor={fill};strokeColor={stroke};strokeWidth={sw};'
        value = ''
        x = y = w = h = 0
        if tag == 'rect':
            x, y, w, h = [float(a.get(k, 0)) for k in ('x', 'y', 'width', 'height')]
            st = base + f"rounded={(1 if float(a.get('rx', 0)) else 0)};"
        elif tag in {'ellipse', 'circle'}:
            rx = float(a.get('rx', a.get('r', 0)))
            ry = float(a.get('ry', a.get('r', 0)))
            x = float(a.get('cx', 0)) - rx
            y = float(a.get('cy', 0)) - ry
            w = rx * 2
            h = ry * 2
            st = base + 'ellipse;'
        elif tag == 'text':
            value = html.escape(''.join(e.itertext()))
            fs = float(a.get('font-size', '13'))
            x = float(a['x'])
            y = float(a['y']) - fs
            w = float(a.get('textLength', max(12, len(value) * fs * 0.6))) + 4
            if a.get('text-anchor')=='middle':x-=w/2
            elif a.get('text-anchor')=='end':x-=w
            h = fs * 1.3
            st = f"text;html=1;strokeColor=none;fillColor=none;fontColor={a.get('fill', '#000000')};fontSize={fs};fontFamily=Times New Roman;align=left;verticalAlign=top;spacing=0;whiteSpace=wrap;"
            if a.get('font-weight') in {'bold', '700'}:
                st += 'fontStyle=1;'
            if a.get('font-style') == 'italic':
                st += 'fontStyle=2;'
        elif tag == 'line':
            points = [(float(a['x1']), float(a['y1'])), (float(a['x2']), float(a['y2']))]
            shape, (x, y, w, h) = stencil('line', points, [('M', list(points[0])), ('L', list(points[1]))])
            st = base + 'shape=' + shape + ';'
        elif tag in {'polygon','polyline'}:
            ns = list(map(float, re.findall(r'[-+]?[\d.]+', a['points'])))
            points = list(zip(ns[::2], ns[1::2]))
            commands=None if tag=='polygon' else [('M' if i==0 else 'L',list(p)) for i,p in enumerate(points)]
            shape, (x, y, w, h) = stencil(tag, points,commands)
            st = base + 'shape=' + shape + ';'
        else:
            points, commands = parse_path(a['d'])
            if not points:
                continue
            shape, (x, y, w, h) = stencil('path', points, commands)
            st = base + 'shape=' + shape + ';'
        if 'stroke-dasharray' in a or 'stroke-dasharray' in css:
            st += 'dashed=1;'
        cell = ET.SubElement(root, 'mxCell', {'id': str(count), 'parent': '1', 'vertex': '1', 'value': value, 'style': st})
        ET.SubElement(cell, 'mxGeometry', {'x': str(x + 15), 'y': str(y + 15), 'width': str(max(w, 0.1)), 'height': str(max(h, 0.1)), 'as': 'geometry'})

def inline(s):
    s = html.escape(s)
    s = re.sub('\\[([^\\]]+)\\]\\(([^)]+)\\)', lambda m: f'<a href="{html.escape(m[2], quote=True)}">{m[1]}</a>', s)
    s = re.sub('`([^`]+)`', '<code>\\1</code>', s)
    return s

def md_to_html(text):
    lines = text.splitlines()
    out = []
    i = 0
    while i < len(lines):
        l = lines[i]
        if not l.strip():
            i += 1
            continue
        img = re.fullmatch('!\\[([^\\]]+)\\]\\(([^)]+)\\)', l)
        if img:
            out.append(f'<figure id="{html.escape(Path(img[2]).stem)}"><img src="{html.escape(img[2])}"><figcaption>{html.escape(img[1])}</figcaption></figure>')
            i += 1
            continue
        if l.startswith('#'):
            n = len(l) - len(l.lstrip('#'))
            out.append(f'<h{n}>{inline(l[n:].strip())}</h{n}>')
            i += 1
            continue
        if l.startswith('|'):
            block = []
            while i < len(lines) and lines[i].startswith('|'):
                block.append(lines[i])
                i += 1
            out.append('<table>')
            for j, row in enumerate(block):
                cells = [c.strip() for c in row.strip('|').split('|')]
                if all((re.fullmatch(':?-+:?', c) for c in cells)):
                    continue
                tag = 'th' if j == 0 else 'td'
                out.append('<tr>' + ''.join((f'<{tag}>{inline(c)}</{tag}>' for c in cells)) + '</tr>')
            out.append('</table>')
            continue
        if l.startswith('- '):
            out.append('<ul>')
            while i < len(lines) and lines[i].startswith('- '):
                out.append('<li>' + inline(lines[i][2:]) + '</li>')
                i += 1
            out.append('</ul>')
            continue
        paragraph = [l]
        i += 1
        while i < len(lines) and lines[i].strip() and (not lines[i].startswith(('#', '|', '- ', '!['))):
            paragraph.append(lines[i])
            i += 1
        out.append('<p>' + inline(' '.join(paragraph)) + '</p>')
    return '\n'.join(out)
