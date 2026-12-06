from pathlib import Path
import html,re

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
