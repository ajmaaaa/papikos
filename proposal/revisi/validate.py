"""Structural audit plus executable reference scenarios. Does not test the React prototype."""
from pathlib import Path
import json, sqlite3, re, xml.etree.ElementTree as ET
from datetime import date
BASE=Path(__file__).resolve().parent
results=[]
def check(name,condition):
    ok=bool(condition); results.append({'check':name,'passed':ok})
    if not ok: raise AssertionError(name)
cat=json.loads((BASE/'katalog-use-case.json').read_text())
check('20 unique user goals',len(cat)==20 and len({c['id'] for c in cat})==20)
check('All 49 FR have a use-case owner',set(range(1,50))=={f for c in cat for f in c['fr']})
prd=(BASE.parent.parent/'PRD.md').read_text()
check('FR-01..49 preserved in PRD',set(range(1,50))==set(map(int,re.findall(r'^\| FR-(\d+) ',prd,re.M))))
check('NFR-01..29 preserved in PRD',set(range(1,30))==set(map(int,re.findall(r'^\| NFR-(\d+) ',prd,re.M))))
for c in cat:
    for kind in ['AD','SD']:
        p=BASE/'uml'/f'{kind}-{c["id"]}.puml'
        check(f'{kind}-{c["id"]} exists and has the same goal',p.exists() and c['title'] in p.read_text())
svgs=list((BASE/'uml').glob('*.svg'))
check('55 rendered diagrams',len(svgs)==55)
for p in svgs:
    t=p.read_text(); ET.fromstring(t)
    check(f'{p.stem} renders without PlantUML error','Syntax Error' not in t and 'An error has' not in t)
    colors=set(re.findall(r'#[0-9A-Fa-f]{3,8}\b',re.sub(r'<!--.*?-->','',t,flags=re.S)))
    check(f'{p.stem} strictly black/white',all(x.lower() in {'#000','#fff','#000000','#ffffff'} for x in colors))

db=sqlite3.connect(':memory:');db.executescript((BASE/'schema.sql').read_text())
tables={x[0] for x in db.execute("select name from sqlite_master where type='table'")}
check('29 relational tables',len(tables)==29)
check('Every UC refers to existing tables',all(set(c['tables'])<=tables for c in cat))
check('RAT dictionary covers every table',tables=={e['table'] for e in json.loads((BASE/'kamus-data.json').read_text())})
def constraint(name,sql,args=()):
    try:db.execute(sql,args)
    except sqlite3.IntegrityError:check(name,True)
    else:check(name,False)
for i,role in [(1,'pemilik'),(2,'penyewa'),(3,'penyewa'),(4,'admin')]:
    db.execute('INSERT INTO pengguna(id,nama,email,hp,password_hash,peran,status,created_at) VALUES(?,?,?,?,?,?,?,?)',
       (i,f'U{i}',f'u{i}@test.invalid',f'08000{i}','hash_only',role,'aktif','2026-10-11T00:00:00Z'))
constraint('Duplicate email rejected','INSERT INTO pengguna(nama,email,hp,password_hash,peran,status,created_at) VALUES(?,?,?,?,?,?,?)',('X','u2@test.invalid','other','hash','penyewa','aktif','now'))
db.execute("INSERT INTO kos(id,pemilik_id,nama,alamat,kecamatan,tipe,deskripsi,peraturan,kontak,lat,lng,verifikasi,terlihat) VALUES(1,1,'Kos','Alamat','Kec','campur','D','P','HP',0.9,104.4,'terverifikasi',1)")
db.execute("INSERT INTO tipe_kamar(id,kos_id,nama,fasilitas_json,kapasitas,harga_bulanan,deposit) VALUES(1,1,'A','[]',1,1000000,500000)")
for i,tenant in [(1,2),(2,3)]:
    db.execute("INSERT INTO pemesanan(id,penyewa_id,tipe_kamar_id,kode,idempotency_key,tanggal_mulai,harga_snapshot,deposit_snapshot,komisi_basis_poin,status,tenggat_konfirmasi) VALUES(?,?,1,?,?,'2026-11-01',1000000,500000,500,'menunggu_konfirmasi','2026-10-12')",(i,tenant,f'B{i}',f'req-{i}'))
def stock():return db.execute('SELECT tersedia FROM ketersediaan WHERE tipe_kamar_id=1').fetchone()[0]
check('Pending requests do not reserve capacity',stock()==1)
def confirm(i,owner=1):
    real_owner,status=db.execute('SELECT k.pemilik_id,p.status FROM pemesanan p JOIN tipe_kamar t ON t.id=p.tipe_kamar_id JOIN kos k ON k.id=t.kos_id WHERE p.id=?',(i,)).fetchone()
    if owner!=real_owner or status!='menunggu_konfirmasi' or stock()<=0:return False
    db.execute("UPDATE pemesanan SET status='dikonfirmasi',tenggat_bayar='2026-10-13' WHERE id=?",(i,))
    db.execute("INSERT INTO reservasi_kamar(pemesanan_id,status,expires_at) VALUES(?,'ditahan','2026-10-13')",(i,))
    db.execute("INSERT INTO tagihan(id,pemesanan_id,jenis,periode,nominal,status,due_at) VALUES(?,?,'awal','2026-11',1500000,'belum_lunas','2026-10-13')",(i,i))
    db.execute("INSERT INTO rincian_tagihan(tagihan_id,jenis,nominal) VALUES(?,'sewa',1000000)",(i,))
    db.execute("INSERT INTO rincian_tagihan(tagihan_id,jenis,nominal) VALUES(?,'deposit',500000)",(i,))
    return True
check('Wrong owner cannot confirm',not confirm(1,owner=2))
check('First confirmation reserves last capacity',confirm(1) and stock()==0)
check('Second last-room confirmation rejected',not confirm(2) and stock()==0)
check('Repeat confirmation has no extra effect',not confirm(1))
check('Invoice equals sum of rent and deposit',db.execute('SELECT sum(nominal) FROM rincian_tagihan WHERE tagihan_id=1').fetchone()[0]==1500000)
db.execute("INSERT INTO percobaan_pembayaran(id,tagihan_id,order_id,idempotency_key,nominal,status,expires_at) VALUES(1,1,'order-1','checkout-1',1500000,'pending','2026-10-13')")
constraint('Only one active attempt per invoice',"INSERT INTO percobaan_pembayaran(tagihan_id,order_id,idempotency_key,nominal,status,expires_at) VALUES(1,'order-2','checkout-2',1500000,'dibuat','later')")
db.execute("UPDATE percobaan_pembayaran SET status='failure' WHERE id=1")
db.execute("INSERT INTO percobaan_pembayaran(id,tagihan_id,order_id,idempotency_key,nominal,status,expires_at) VALUES(2,1,'order-2','checkout-2',1500000,'pending','2026-10-13')")
check('Terminal failed attempt permits one new attempt',db.execute("SELECT count(*) FROM percobaan_pembayaran WHERE tagihan_id=1 AND status='pending'").fetchone()[0]==1)
def apply_success(attempt,event,amount=1500000,signature=True):
    if not signature or amount!=1500000:return 'rejected'
    if db.execute('SELECT 1 FROM event_pembayaran WHERE dedupe_key=?',(event,)).fetchone():return 'duplicate'
    db.execute("INSERT INTO event_pembayaran(percobaan_id,dedupe_key,status_gateway,received_at,valid_signature) VALUES(?,?,'settlement','now',1)",(attempt,event))
    invoice_status=db.execute('SELECT status FROM tagihan WHERE id=1').fetchone()[0]
    hold=db.execute('SELECT status FROM reservasi_kamar WHERE pemesanan_id=1').fetchone()[0]
    if invoice_status=='lunas' or hold=='dilepas':
        db.execute("INSERT INTO kasus_refund(percobaan_id,alasan,nominal,status) VALUES(?,'Dana ekstra atau hold dilepas',1500000,'ditinjau')",(attempt,))
        return 'refund_case'
    db.execute("UPDATE percobaan_pembayaran SET status='settlement' WHERE id=?",(attempt,))
    db.execute("UPDATE tagihan SET status='lunas',paid_at='now' WHERE id=1")
    db.execute("UPDATE pemesanan SET status='terbayar' WHERE id=1")
    db.execute("UPDATE reservasi_kamar SET status='dikonversi' WHERE pemesanan_id=1")
    db.execute("INSERT INTO sewa(id,pemesanan_id,status,tanggal_mulai,ambang_tunggakan_hari) VALUES(1,1,'terjadwal','2026-11-01',14)")
    db.execute("INSERT INTO kuitansi(tagihan_id,percobaan_id,nomor,issued_at) VALUES(1,?,'receipt-1','now')",(attempt,))
    db.execute("INSERT INTO deposit(id,sewa_id,nominal_diterima) VALUES(1,1,500000)")
    for account,debit,credit in [('kas_gateway',1500000,0),('utang_pemilik',0,950000),('deposit_titipan',0,500000),('komisi',0,50000)]:
        db.execute('INSERT INTO buku_besar(percobaan_id,event_key,akun,debit,kredit) VALUES(?,?,?,?,?)',(attempt,event,account,debit,credit))
    return 'applied'
check('Forged webhook rejected',apply_success(2,'forged',signature=False)=='rejected')
check('Wrong payment amount rejected',apply_success(2,'wrong-amount',amount=1)=='rejected')
check('Valid settlement applied once',apply_success(2,'settlement-2')=='applied')
check('Duplicate webhook has no repeated effect',apply_success(2,'settlement-2')=='duplicate')
check('Future paid lease scheduled, not physically active',db.execute('SELECT status FROM sewa WHERE id=1').fetchone()[0]=='terjadwal')
check('Hold to allocation conversion does not double-count capacity',stock()==0 and db.execute("SELECT status FROM reservasi_kamar WHERE pemesanan_id=1").fetchone()[0]=='dikonversi')
check('Ledger balances; deposit separate from income',db.execute('SELECT sum(debit)-sum(kredit) FROM buku_besar').fetchone()[0]==0 and db.execute("SELECT kredit FROM buku_besar WHERE akun='deposit_titipan'").fetchone()[0]==500000)
check('No duplicate receipts',db.execute('SELECT count(*) FROM kuitansi').fetchone()[0]==1)
check('Second actual success opens refund case, no new lease',apply_success(1,'late-success-1')=='refund_case' and db.execute('SELECT count(*) FROM sewa').fetchone()[0]==1)

# Monthly payment does not create a second lease/allocation.
db.execute("UPDATE sewa SET status='aktif' WHERE id=1")
def monthly(period):
    db.execute("INSERT OR IGNORE INTO tagihan(pemesanan_id,sewa_id,jenis,periode,nominal,status,due_at) VALUES(1,1,'bulanan',?,1000000,'belum_lunas','2026-12-01')",(period,))
monthly('2026-12');monthly('2026-12')
check('Scheduler repeat creates one monthly invoice',db.execute("SELECT count(*) FROM tagihan WHERE jenis='bulanan'").fetchone()[0]==1)
check('Monthly rent excludes initial deposit',db.execute("SELECT nominal FROM tagihan WHERE jenis='bulanan'").fetchone()[0]==1000000)
db.execute("UPDATE tagihan SET status='lunas' WHERE jenis='bulanan'")
check('Monthly settlement does not increase occupancy',stock()==0 and db.execute('SELECT count(*) FROM sewa').fetchone()[0]==1)
db.execute("INSERT INTO pengajuan_keluar(sewa_id,tanggal_pengajuan,tanggal_usulan,alasan,status,tanggal_efektif) VALUES(1,'2026-11-10','2026-12-10','Keluar','disetujui','2026-12-10')")
check('Approved move-out does not release room',stock()==0)
def finish(effective,physical):
    if not effective or not physical:return False
    db.execute("UPDATE sewa SET status='selesai',tanggal_keluar_aktual='2026-12-10' WHERE id=1")
    return True
check('No premature physical release',not finish(False,True) and not finish(True,False) and stock()==0)
check('Effective physical move-out releases capacity',finish(True,True) and stock()==1)
def decision(refund,deduction,reason):
    if min(refund,deduction)<0 or refund+deduction!=500000 or (deduction and not reason):return False
    db.execute("INSERT INTO pengembalian_deposit(deposit_id,nominal_kembali,nominal_potongan,alasan_potongan,status) VALUES(1,?,?,?,'menunggu_transfer')",(refund,deduction,reason))
    return True
check('Excess deposit refund rejected',not decision(600000,0,''))
check('Deduction without reason rejected',not decision(450000,50000,''))
check('Decision is not successful transfer',decision(450000,50000,'Pembersihan') and db.execute('SELECT status FROM pengembalian_deposit').fetchone()[0]=='menunggu_transfer')
db.execute("INSERT INTO ulasan(sewa_id,rating,teks,status) VALUES(1,5,'Baik','terlihat')")
constraint('One review per lease',"INSERT INTO ulasan(sewa_id,rating,teks,status) VALUES(1,4,'Ulang','terlihat')")
constraint('Out-of-range rating rejected',"UPDATE ulasan SET rating=6")
db.execute("UPDATE ulasan SET status='disembunyikan',alasan_moderasi='Spam'")
check('Hidden reviews excluded from rating',db.execute("SELECT count(*) FROM ulasan WHERE status='terlihat'").fetchone()[0]==0)
constraint('Negative money rejected',"UPDATE tagihan SET nominal=-1 WHERE id=1")
constraint('Invalid foreign key rejected',"INSERT INTO notifikasi(penerima_id,event_key,pesan,sent_at) VALUES(999,'n1','X','now')")
db.execute("INSERT INTO notifikasi(penerima_id,event_key,pesan,sent_at) VALUES(2,'payment-1','Lunas','now')")
constraint('Repeated event cannot duplicate in-app notification',"INSERT INTO notifikasi(penerima_id,event_key,pesan,sent_at) VALUES(2,'payment-1','Ulang','now')")
check('No broken reference FK after scenarios',list(db.execute('PRAGMA foreign_key_check'))==[])
check('No-deposit / zero refund branch is explicit in both UC-14 views',
      all('selesai_tanpa_transfer' in (BASE/'uml'/f'{k}-UC-14.puml').read_text() for k in ['AD','SD']))
db.execute("UPDATE pengembalian_deposit SET nominal_kembali=0,nominal_potongan=500000,alasan_potongan='Potongan sesuai bukti',status='selesai_tanpa_transfer'")
check('Zero refund does not invent a transfer',db.execute('SELECT status,transferred_at FROM pengembalian_deposit').fetchone()==('selesai_tanpa_transfer',None))
draw=ET.fromstring((BASE/'hasil'/'DIAGRAM_LENGKAP.drawio').read_text())
check('Draw.io has 55 matching diagram pages',len(draw.findall('diagram'))==55 and {d.get('name') for d in draw.findall('diagram')}=={p.stem for p in svgs})
check('Draw.io uses editable vector/text cells rather than embedded bitmap',len(draw.findall('.//mxCell'))>5000 and 'image=data:' not in ET.tostring(draw,encoding='unicode'))
import base64,zlib,urllib.parse
stencils=[c.get('style','') for c in draw.findall('.//mxCell') if 'stencil(' in c.get('style','')]
for style in stencils:
    encoded=re.search(r'stencil\(([^)]+)\)',style)[1]
    ET.fromstring(urllib.parse.unquote(zlib.decompress(base64.b64decode(encoded),-15).decode()))
check('All custom draw.io vector stencils decode as valid XML',len(stencils)>1000)
output=dict(scope='Documentation and executable reference model only; not production or Midtrans sandbox tests',checks=len(results),passed=sum(x['passed'] for x in results),results=results)
(BASE/'hasil'/'VALIDASI.json').write_text(json.dumps(output,ensure_ascii=False,indent=2))
print(f'{output["passed"]}/{output["checks"]} reference checks passed.')
