"""Regenerate the physical RAT from the implemented MySQL dictionary."""
from pathlib import Path
import ast,json,html,math,heapq
BASE=Path(__file__).resolve().parent
dictionary=json.loads((BASE/'kamus-data.json').read_text())
namespace={'BASE':BASE,'dictionary':dictionary,'json':json,'html':html,'math':math,'heapq':heapq}
source=(BASE.parent/'revisi4'/'layout.py').read_text()
parsed=ast.parse(source)
functions=[n for n in parsed.body if isinstance(n,ast.FunctionDef) and n.name in ['esc','text','line','svg','route']]
exec(compile(ast.Module(body=functions,type_ignores=[]),'<vector-layout>','exec'),namespace)
rat=source[source.index('# Arrange actual SQL tables'):source.index("print('Laid out")]
rat=rat.replace("'outbox']","'outbox','kos_tersimpan']")
rat=rat.replace('29 tabel','30 tabel').replace("key='PK' if c['pk'] else f'FK {rid}' if rid else ''","key=('PK / ' if c['pk'] else '')+f'FK {rid}' if rid else 'PK' if c['pk'] else ''")
rat=rat.replace('col*680','col*1020').replace('570','910').replace('w=3500','w=5200').replace('x+390','x+680').replace('x+470','x+800').replace('x+300','x+350')
exec(compile(rat,'<mysql-rat>','exec'),namespace)
print('RAT MySQL generated: 30 tables, 36 FK mappings.')
