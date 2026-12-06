from pathlib import Path
import json, re, textwrap
BASE=Path(__file__).resolve().parent
OLD=BASE.parent/'revisi'
legacy=json.loads((OLD/'katalog-use-case.json').read_text())
STYLE='''skinparam monochrome true
skinparam backgroundColor white
skinparam shadowing false
skinparam defaultFontName Times New Roman
skinparam defaultFontSize 16
skinparam titleFontSize 16
skinparam ArrowColor black
skinparam ArrowThickness 1
skinparam activityBackgroundColor white
skinparam activityDiamondBackgroundColor white
skinparam conditionStyle diamond
skinparam ConditionEndStyle diamond
skinparam swimlaneTitleBackgroundColor white
skinparam sequenceParticipantBackgroundColor white
skinparam sequenceGroupBackgroundColor white
skinparam sequenceGroupBodyBackgroundColor white
skinparam sequenceActivationBackgroundColor white
skinparam sequenceMessageAlign left
skinparam maxMessageSize 310
skinparam noteBackgroundColor white
hide footbox
'''
cat=[]
def add(c):
 c=json.loads(json.dumps(c));c['id']=f'UC-{len(cat)+1:02}';cat.append(c)
for c in legacy[:3]:add(c)
def account(title,action,validate,success,pre,actor,reset=False):
 c=dict(legacy[3]);c.update(title=title,actors=actor,pre=pre,
 post=success,alternatives=['Data atau bukti tidak sah: tampilkan penolakan; tidak mengubah akun.'],external={'MAIL':'Layanan Pesan'} if reset else {})
 c['activity']=f'''|{actor[0] if len(actor)==1 else 'Penyewa / Pemilik Kos / Admin'}|
start
:{action};
|PAPIKOS|
:{validate};
if (Bukti dan data sah?) then ([Ya])
 :{success};
else ([Tidak])
 :Tolak perubahan; tampilkan alasan;
endif
stop'''
 validate_msg=validate.replace('\n',r'\n');success_msg=success.replace('\n',r'\n')
 c['sequence']=f'''U -> UI : {action}
UI -> S : {title}(data)
S -> DB : {validate_msg}
DB --> S : Hasil validasi
alt bukti dan data sah
 S -> DB : {success_msg}
 DB --> S : Perubahan tersimpan
 S --> UI : Berhasil
else bukti atau data tidak sah
 S --> UI : Tolak perubahan
end
UI --> U : Tampilkan hasil'''
 return c
c=account('Ubah profil','Isi perubahan profil','Cek sesi, field yang diizinkan\nserta keunikan kontak','Simpan field yang diizinkan','Sesi aktif; identitas dan peran tidak dapat diubah sendiri.',['Penyewa','Pemilik Kos','Admin'])
c['activity']=c['activity'].replace('if (Bukti dan data sah?)','if (Email atau HP berubah?) then ([Ya])\n :Verifikasi kontak baru;\nelse ([Tidak])\n :Pertahankan kontak terverifikasi;\nendif\nif (Bukti dan data sah?)')
c['sequence']=c['sequence'].replace('alt bukti dan data sah','opt email atau HP berubah\n S -> MAIL : Kirim bukti verifikasi kontak baru\n MAIL --> S : Status pengiriman\n S --> UI : Minta bukti\n U -> UI : Masukkan bukti\n UI -> S : verifikasiKontak(bukti)\n S -> DB : Periksa bukti dan tenggat\n DB --> S : Hasil verifikasi\nend\nalt bukti dan data sah')
c['external']={'MAIL':'Layanan Pesan'};add(c)
add(account('Ganti kata sandi','Isi sandi lama dan sandi baru','Cek sesi dan hash sandi lama\nvalidasi sandi baru','Hash sandi baru; cabut sesi lama','Sesi aktif; sandi lama benar.',['Penyewa','Pemilik Kos','Admin']))
c=account('Reset kata sandi','Buka tautan; isi sandi baru','Cek hash token, tenggat\ndan status sekali pakai','Hash sandi; konsumsi token\ncabut sesi lama','Dapat dimulai tanpa login; token valid diperlukan untuk mengganti sandi.',['Pengunjung'],True)
c['activity']=c['activity'].replace(':Buka tautan; isi sandi baru;',':Masukkan email akun;\n|PAPIKOS|\n:Tampilkan respons umum;\nif (Akun ditemukan?) then ([Ya])\n :Buat token sekali pakai;\n |Layanan Pesan|\n :Kirim tautan reset;\n |Pengunjung|\n :Buka tautan; isi sandi baru;\nelse ([Tidak])\n :Akhiri permintaan tanpa token;\n stop\nendif\n|PAPIKOS|')
c['sequence']=c['sequence'].replace('U -> UI : Buka tautan; isi sandi baru','U -> UI : Masukkan email\nUI -> S : mintaReset(email)\nS -> DB : Cari akun\nDB --> S : Ditemukan / tidak\nopt akun ditemukan\n S -> DB : Simpan hash token dan tenggat\n DB --> S : Token tersimpan\n S -> MAIL : Kirim tautan reset\n MAIL --> S : Status pengiriman\nend\nS --> UI : Respons umum\nUI --> U : Petunjuk permintaan reset\nU -> UI : Buka tautan; isi sandi baru')
add(c)
for c in legacy[4:]:add(c)
def helper(title,fr,activity,sequence,external):
 add(dict(title=title,actors=['Pengunjung'] if fr[0]<4 else ['Pengunjung','Penyewa'],fr=fr,pre='Dipanggil oleh use case dasar pada kondisi yang dinyatakan.',post='Hasil dikembalikan ke use case dasar.',alternatives=['Hasil tidak sah atau layanan gagal: kembalikan kegagalan tanpa efek sukses.'],tables=['pengguna','verifikasi_identitas','token_akun'] if fr[0]<4 else ['kos'],activity=activity,sequence=sequence,external=external))
helper('Verifikasi identitas',[2],'''|PAPIKOS|
start
:Terima NIK dan nama;
|Layanan Identitas|
:Periksa kecocokan;
|PAPIKOS|
if (Identitas sesuai?) then ([Ya])
 :Catat verifikasi sah;
else ([Tidak / gagal])
 :Catat hasil gagal; akun tetap tertunda;
endif
:Kembalikan hasil ke registrasi;
stop''','''S -> ID : verifikasi(NIK, nama)
ID --> S : Sesuai / tidak sesuai / gagal
S -> DB : Simpan hasil verifikasi
DB --> S : Hasil tersimpan
S --> UI : Lanjut registrasi / perbaiki identitas''',{'ID':'Layanan Identitas'})
helper('Verifikasi OTP',[3],'''|PAPIKOS|
start
:Buat hash OTP dan tenggat;
|Gateway OTP|
:Kirim kode ke HP;
|Pengunjung|
:Masukkan kode;
|PAPIKOS|
:Cek hash, waktu dan percobaan;
if (OTP sah?) then ([Ya])
 :Konsumsi OTP; kembalikan hasil sah;
else ([Tidak])
 :Tetap tertunda; tawarkan coba ulang terbatas;
endif
stop''','''S -> DB : Buat hash OTP dan tenggat
DB --> S : OTP tersimpan
S -> OTP : Kirim kode
OTP --> S : Status pengiriman
S --> UI : Minta OTP
U -> UI : Masukkan kode
UI -> S : verifikasiOTP(kode)
S -> DB : Cek hash, waktu dan percobaan; konsumsi jika sah
DB --> S : Sah / tidak sah
S --> UI : Hasil verifikasi''',{'OTP':'Gateway OTP'})
helper('Urutkan berdasarkan jarak',[18],'''|Pengunjung / Penyewa|
start
:Pilih urutan jarak;
if (Izinkan geolokasi?) then ([Ya])
 :Berikan koordinat perangkat;
else ([Tidak])
 :Pilih titik acuan manual;
endif
|PAPIKOS|
:Validasi titik acuan;
if (Koordinat sah?) then ([Ya])
 :Hitung jarak Haversine; urutkan kos;
 :Tampilkan kilometer dan label jarak garis lurus;
else ([Tidak])
 :Minta titik acuan sah;
endif
stop''','''U -> UI : Pilih urutan jarak
alt izin lokasi diberikan
 UI -> UI : Ambil koordinat perangkat
else izin ditolak
 U -> UI : Pilih titik acuan manual
end
UI -> S : cariKos(titik_acuan, urutan_jarak)
S -> DB : Ambil kos publik dan koordinat sah
DB --> S : Daftar kos
S -> S : Hitung Haversine dan urutkan
S --> UI : Kos dan jarak kilometer
UI --> U : Hasil berlabel jarak garis lurus''',{})

def serial_branches(s):
 # Replace fan-out switch layout with exclusive binary decisions.
 out=[];stack=[]
 for line in s.splitlines():
  m=re.match(r'\s*switch \((.*)\)',line)
  if m:stack.append([m[1],0]);continue
  m=re.match(r'\s*case \((.*)\)',line)
  if m:
   label=m[1].strip('[]');state=stack[-1]
   if state[1]:out.append('else ([Tidak])')
   out.append(f'if ({state[0]}: {label}?) then ([Ya])');state[1]+=1;continue
  if line.strip()=='endswitch':
   state=stack.pop();out+=['else ([Pilihan tidak sah])',':Tolak pilihan;', 'stop']+['endif']*state[1];continue
  out.append(line)
 s='\n'.join(out).replace('|Sistem|','|PAPIKOS|')
 def wrap(m):return 'if ('+'\\n'.join(textwrap.wrap(m[1].replace('\\n',' '),24))+')'
 s=re.sub(r'if \((.*?)\)',wrap,s)
 s=re.sub(r'then \((?!\[)(.*?)\)',r'then ([\1])',s)
 s=re.sub(r'else \((?!\[)(.*?)\)',r'else ([\1])',s)
 return s

def activations(s):
 lines=s.splitlines();out=[]
 for i,line in enumerate(lines):
  m=re.match(r'(\s*)(\w+) -> (\w+) : (.*)',line)
  if m and m[3] not in ['U','UI','S'] and m[2]!=m[3]:
   indent,src,dst,msg=m.groups();out.append(f'{indent}{src} -> {dst} ++ : {msg}')
   nxt=lines[i+1] if i+1<len(lines) else ''
   if not re.match(r'\s*'+dst+r' --> '+src+r' :',nxt):out.append(f'{indent}{dst} --> {src} -- : Hasil operasi')
  else:
   m=re.match(r'(\s*)(\w+) --> (\w+) : (.*)',line)
   if m and m[2] not in ['U','UI','S']:
    indent,src,dst,msg=m.groups();line=f'{indent}{src} --> {dst} -- : {msg}'
   out.append(line)
 return '\n'.join(out)
def save(name,title,body,graph=False):
 (BASE/'uml'/f'{name}.puml').write_text('@startuml\n'+('!pragma layout smetana\n' if graph else '')+STYLE+'title '+title+'\n'+body+'\n@enduml\n')
for c in cat:
 c['activity']=serial_branches(c['activity'])
 # Authorization failure must end the flow before a selected mutation.
 if c['id'] in ['UC-08','UC-16']:
  marker=':Periksa sesi dan kepemilikan;' if c['id']=='UC-08' else ':Cek kepemilikan dan status sewa;'
  c['activity']=c['activity'].replace(marker,marker+'\nif (Akses sah?) then ([Ya])\nelse ([Tidak])\n :Tolak tindakan;\n stop\nendif')
 save('AD-'+c['id'],'Activity Diagram '+c['id']+' - '+c['title'],c['activity'])
 actor=' / '.join(c['actors'])
 decl=f'actor "{actor}" as U\nparticipant "Antarmuka Web" as UI\nparticipant "Layanan PAPIKOS" as S\nparticipant "Basis Data" as DB\n'
 for alias,label in c['external'].items():decl+=f'participant "{label}" as {alias}\n'
 save('SD-'+c['id'],'Sequence Diagram '+c['id']+' - '+c['title'],decl+'autonumber\nactivate UI\nactivate S\n'+activations(c['sequence'])+'\ndeactivate S\ndeactivate UI')

ALIASES={'Pengunjung':'V','Penyewa':'T','Pemilik Kos':'O','Admin':'A'}
REL=[(1,23,'include'),(1,24,'include'),(25,10,'extend')]
def ucd(ids,name):
 used={a for c in cat if int(c['id'][-2:]) in ids and int(c['id'][-2:])<23 for a in c['actors']}
 body='left to right direction\nskinparam linetype polyline\nskinparam nodesep 65\nskinparam ranksep 100\n'
 for a in ['Pengunjung','Penyewa']:
  if a in used:body+=f'actor "{a}" as {ALIASES[a]}\n'
 body+='rectangle "Sistem PAPIKOS" {\n'
 for c in cat:
  n=int(c['id'][-2:])
  if n in ids:body+=f'usecase "{c["id"]}\\n{c["title"]}" as C{n}\n'
 body+='}\n'
 for a in ['Pemilik Kos','Admin']:
  if a in used:body+=f'actor "{a}" as {ALIASES[a]}\n'
 if 14 in ids:body+='actor "Midtrans" as M\nC14 -right- M\n'
 for c in cat:
  n=int(c['id'][-2:])
  if n in ids and n<23:
   for a in c['actors']:
    body+=f'{ALIASES[a]} -right- C{n}\n' if a in ['Pengunjung','Penyewa'] else f'C{n} -right- {ALIASES[a]}\n'
 for a,b,t in REL:
  if a in ids and b in ids:body+=f'C{a} .> C{b} : <<{t}>>'+('\\n[urutan jarak dipilih]' if t=='extend' else '')+'\n'
 if 10 in ids:body+='note bottom of C10\nextension point: pengurutan hasil\nend note\n'
 save(name,'Use Case Diagram PAPIKOS'+(' - '+name if name!='UCD-PAPIKOS' else ''),body,True)
ucd(list(range(1,26)),'UCD-PAPIKOS')
for name,ids in [('01-AKUN',[1,2,3,4,5,6,7,23,24]),('02-KOS',[8,9,10,25]),('03-TRANSAKSI',list(range(11,17))),('04-LAYANAN',list(range(17,23)))]:ucd(ids,'UCD-'+name)

# Physical relational schema: columns, types, key constraints and explicit FK mapping.
dictionary=json.loads((BASE/'kamus-data.json').read_text())
rat='hide circle\nhide methods\nskinparam linetype polyline\nskinparam nodesep 100\nskinparam ranksep 180\n'
for e in dictionary:
 rat+=f'class "{e["table"]}" as {e["table"]} <<table>> {{\n'
 fk={f['column'] for f in e['fks']}
 for c in e['columns']:
  key='PK' if c['pk'] else 'FK' if c['name'] in fk else ''
  rat+=' '+c['name']+' : '+c['type']+' '+key+(' NOT NULL' if c['required'] or c['pk'] else ' NULL')+'\n'
 rat+='}\n'
for e in dictionary:
 for f in e['fks']:
  unique=any(u['columns']==[f['column']] and not u['partial'] for u in e['unique'])
  rat+=f'{e["table"]} "0..{1 if unique else "*"}" -- "{ "0..1" if f["nullable"] else "1"}" {f["target"]} : {f["column"]} = {f["target_column"]}\n'
rat+='legend bottom\nRAT fisik: tabel SQL; PK, FK, tipe dan nullability\nGaris penuh = pemetaan FK anak ke PK induk, bukan alur proses\n1 = satu wajib; 0..1 = opsional; 0..* = nol atau banyak\nUNIQUE dan CHECK lengkap: schema.sql dan kamus data\nendlegend'
save('RAT-PAPIKOS','Relasi Antar Tabel PAPIKOS - skema relasional fisik',rat,True)
(BASE/'katalog-use-case.json').write_text(json.dumps(cat,ensure_ascii=False,indent=2))
print('Generated 25 UC, 25 SD, 25 AD, 5 UCD views, 1 physical RAT.')
