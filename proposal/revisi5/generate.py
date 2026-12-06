from pathlib import Path
import json,re,ast
BASE=Path(__file__).resolve().parent;OLD=BASE.parent/'revisi4'
original=json.loads((OLD/'katalog-use-case.json').read_text())
groups=[('Registrasi akun',[1]),('Login',[2]),('Logout',[3]),('Kelola profil dan sandi',[4,5]),('Reset kata sandi',[6]),('Kelola pengguna',[7]),('Kelola kos',[8]),('Verifikasi kos',[9]),('Cari dan lihat kos',[10]),('Kelola pemesanan',[11,12,13]),('Bayar tagihan',[14]),('Ajukan keluar kos',[15]),('Kelola penghuni dan deposit',[16]),('Lihat notifikasi',[17]),('Lihat riwayat dan laporan',[18]),('Kelola ulasan',[19,20]),('Kelola pengaduan',[21,22]),('Verifikasi akun',[23,24]),('Urutkan berdasarkan jarak',[25])]
cat=[];diagrams=[];mapping={}
for i,(title,oldids) in enumerate(groups,1):
 children=[original[n-1] for n in oldids];uc=f'UC-{i:02}'
 c=dict(id=uc,title=title,actors=list(dict.fromkeys(a for s in children for a in s['actors'])),fr=sorted({f for s in children for f in s['fr']}),tables=sorted({t for s in children for t in s['tables']}),kind='tujuan utama' if i<18 else 'perilaku pendukung',scenarios=[])
 for j,s in enumerate(children,1):
  suffix=uc+(f'-{j:02}' if len(children)>1 else '')
  scenario={k:s[k] for k in ['title','actors','pre','post','alternatives']};scenario.update(id='SK-'+suffix,sequence='SD-'+suffix,activity='AD-'+suffix)
  c['scenarios'].append(scenario);mapping[s['id']]=scenario
  for prefix,key in [('SD','sequence'),('AD','activity')]:
   oldname=prefix+'-'+s['id'];newname=prefix+'-'+suffix
   for ext in ['svg','puml']:
    raw=(OLD/'uml'/f'{oldname}.{ext}').read_text()
    raw=raw.replace(oldname,newname).replace(('Sequence Diagram ' if prefix=='SD' else 'Activity Diagram ')+s['id'],('Sequence Diagram ' if prefix=='SD' else 'Activity Diagram ')+suffix)
    (BASE/'uml'/f'{newname}.{ext}').write_text(raw)
   diagrams.append(dict(file=newname+'.svg',id=newname,uc=uc,scenario=scenario['id'],title=s['title'],kind=prefix))
 cat.append(c)
graphs=json.loads((OLD/'hasil'/'ACTIVITY-GRAPH.json').read_text())
for g in graphs:g['id']=mapping[g['id']]['activity'];g['scenario']=mapping[next(k for k,v in mapping.items() if v['activity']==g['id'])]['id']
(BASE/'hasil'/'ACTIVITY-GRAPH.json').write_text(json.dumps(graphs,ensure_ascii=False,indent=2))
(BASE/'katalog-use-case.json').write_text(json.dumps(cat,ensure_ascii=False,indent=2));(BASE/'diagram-index.json').write_text(json.dumps(diagrams,ensure_ascii=False,indent=2))

# Registration uses early terminating fragments for invalid input/identity,
# leaving the OTP choice at one level instead of three nested alt fragments.
style=next(ast.literal_eval(n.value) for n in ast.parse((OLD/'generate.py').read_text()).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='STYLE' for t in n.targets))
body='''actor "Pengunjung" as U
participant "Antarmuka Web" as UI
participant "Layanan PAPIKOS" as S
participant "Basis Data" as DB
participant "Layanan Identitas" as ID
participant "Gateway OTP" as OTP
autonumber
activate UI
activate S
U -> UI : Kirim formulir registrasi
UI -> S : daftar(data, request_key)
S -> DB ++ : Validasi format/keunikan; simpan akun tertunda jika sah
DB --> S -- : Sah / tidak sah; akun_id jika dibuat
break data tidak sah atau duplikat
 S --> UI : Kesalahan per field; tanpa akun aktif
 UI --> U : Perbaiki formulir
end
S -> ID ++ : verifikasi(NIK, nama)
ID --> S -- : Sesuai / tidak sesuai / layanan gagal
break identitas tidak sesuai atau layanan gagal
 S -> DB ++ : Catat hasil; akun tetap tertunda
 DB --> S -- : Tercatat
 S --> UI : Perbaiki identitas / coba ulang
 UI --> U : Tampilkan hasil verifikasi
end
S -> DB ++ : Simpan bukti identitas, hash OTP dan tenggat
DB --> S -- : Tersimpan
S -> OTP ++ : Kirim kode
OTP --> S -- : Status pengiriman
S --> UI : Minta OTP; kirim ulang terbatas jika gagal
UI --> U : Tampilkan formulir OTP
U -> UI : Masukkan kode
UI -> S : verifikasiOTP(kode)
S -> DB ++ : Cek hash, waktu dan batas percobaan
DB --> S -- : OTP sah / tidak sah
alt OTP sah dan NIK masih unik
 S -> DB ++ : TX: konsumsi OTP; aktifkan akun
 DB --> S -- : Commit / konflik keunikan
 S --> UI : Aktif hanya jika commit berhasil
else OTP salah, kedaluwarsa, atau konflik NIK
 S --> UI : Tetap tertunda; perbaiki / coba ulang terbatas
end
UI --> U : Hasil registrasi
deactivate S
deactivate UI'''
(BASE/'uml'/'SD-UC-01.puml').write_text('@startuml\n'+style+'title Sequence Diagram UC-01 - Registrasi akun\n'+body+'\n@enduml\n')
# Terminate an invalid booking response before the accept/reject decision.
p=BASE/'uml'/'SD-UC-10-02.puml';lines=p.read_text().splitlines()
begin=next(i for i,l in enumerate(lines) if l.strip()=='alt belum lewat tenggat dan menunggu')
depth=0;otherwise=None;finish=None
for i in range(begin,len(lines)):
 l=lines[i].strip()
 if l.startswith(('alt ','opt ','break ')):depth+=1
 elif l.startswith('else ') and depth==1:otherwise=i
 elif l=='end':
  depth-=1
  if depth==0:finish=i;break
assert otherwise is not None and finish is not None
failure=lines[otherwise].strip()[5:]
lines=lines[:begin]+['break '+failure]+lines[otherwise+1:finish]+['end']+lines[begin+1:otherwise]+lines[finish+1:]
p.write_text('\n'.join(lines)+'\n')
audit=[]
for p in sorted((BASE/'uml').glob('SD*.puml')):
 stack=[];maxalt=0;examples=[]
 for l in p.read_text().splitlines():
  l=l.strip()
  m=re.match(r'(alt|opt|break|loop|group|critical|par)\b(.*)',l)
  if m:
   if m[1]=='alt' and 'alt' in stack:examples.append(m[2].strip())
   stack.append(m[1]);maxalt=max(maxalt,stack.count('alt'))
  elif l=='end':assert stack,p.name;stack.pop()
 assert not stack,p.name
 audit.append(dict(file=p.name,max_nested_alt=maxalt,nested_conditions=examples,assessment='Nested alt is allowed; inner guards apply within the enclosing operand. Role/operation/status branches are preserved.' if examples else 'No nested alt.'))
(BASE/'hasil'/'SEQUENCE-AUDIT.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2))
print('19 use cases (17 main, 2 supporting); 25 detailed SQ/AD scenarios mapped to their parent goals.')
