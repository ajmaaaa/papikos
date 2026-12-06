from pathlib import Path
import re, sqlite3, json
from generate_models import BASE, STYLE, save

save('AD-AUTO-01', '''
|Penjadwal Internal|
start
:Pilih pemesanan melewati tenggat;
|Sistem|
:Lock pemesanan dan attempt\nblok checkout baru;
if (Masih menunggu konfirmasi?) then (Ya)
  :TX: kedaluwarsa; outbox;
else (Dikonfirmasi / batal diproses)
  if (Ada transaksi gateway?) then (Ya)
    |Midtrans|
    :Ambil status; expire/cancel bila sah;
    |Sistem|
    if (Hasil dipastikan tidak dibayar?) then (Ya)
      :TX: kedaluwarsa / dibatalkan\ntutup tagihan; lepas hold;
    else (Sukses / tidak pasti)
      :Sukses: terapkan SD-UC-12\ntidak pasti: hold direkonsiliasi;
    endif
  else (Tidak)
    :Pastikan tidak ada attempt tidak_pasti\nTX: kedaluwarsa; tutup tagihan; lepas hold;
  endif
endif
:Audit; notifikasi setelah commit;
stop
''','AUTO-01 — Kedaluwarsa dan rekonsiliasi')
save('SD-AUTO-01', '''
control "Penjadwal Internal" as JOB
control "Layanan Aplikasi" as S
database "Basis Data" as DB
participant "Midtrans" as PAY
autonumber
JOB -> S : prosesTenggat(now)
S -> DB : Lock status due; blok checkout baru
alt menunggu konfirmasi
 S -> DB : TX: kedaluwarsa; outbox; tanpa hold
else hold / pembatalan berjalan
 opt gateway attempt ada / hasil create tidak pasti
  S -> PAY : GET Status; expire/cancel jika sesuai
  PAY --> S : Sukses / terminal unpaid / belum pasti / 404
 end
 alt sukses
  ref over S, DB : SD-UC-12 — terapkan pembayaran satu kali
 else pasti unpaid dan create tidak ambigu
  S -> DB : TX: expired/cancelled; tutup tagihan; lepas hold
 else timeout / 404 dengan create ambigu
  S -> DB : Hold direkonsiliasi; antre retry/manual; tidak dilepas
 end
end
S --> JOB : Hasil + audit
''','AUTO-01 — Kedaluwarsa dan rekonsiliasi')

save('AD-AUTO-02', '''
|Penjadwal Internal|
start
:Pilih sewa terjadwal / aktif;
|Sistem|
if (Terjadwal dan tanggal mulai tiba?) then (Ya)
  :TX: aktifkan sekali\nalokasi tetap satu, tidak ditambah lagi;
endif
if (Sewa berjalan dan periode dapat ditagih?) then (Ya)
  :Buat tagihan bulanan unik per periode\nbelum membuat transaksi gateway;
  :Antre pengingat H-3, H-1, H\nketerlambatan ditandai dari due_at;
else (Tidak)
  :Lewati; jangan tagih periode setelah akhir;
endif
:Tagihan terdahulu belum lunas\ntetap menjadi kewajiban;
stop
''','AUTO-02 — Aktivasi, tagihan bulanan dan tunggakan')
save('SD-AUTO-02', '''
control "Penjadwal Internal" as JOB
control "Layanan Sewa" as S
database "Basis Data" as DB
autonumber
JOB -> S : prosesSewa(now)
S -> DB : Lock sewa terjadwal yang tanggal mulai tiba
S -> DB : Aktifkan idempoten; jangan tambah alokasi kedua
S -> DB : Pilih sewa berjalan dan periode yang belum ditagih
loop setiap periode eligible
 S -> DB : INSERT tagihan+rincian; UNIQUE(pemesanan_id,jenis,periode)
 DB --> S : Dibuat / sudah ada
 S -> DB : Outbox pengingat per periode dan tahap yang unik
end
S -> DB : Ambil unpaid lewat due_at; tandai tunggakan untuk laporan
S -> DB : Lewati periode setelah akhir efektif; utang lama tetap
S --> JOB : Hasil job; tanpa transaksi Midtrans otomatis
''','AUTO-02 — Aktivasi, tagihan bulanan dan tunggakan')

save('AD-AUTO-03', '''
|Worker Internal|
start
:Ambil outbox setelah transaksi commit;
|Sistem|
:Buat notifikasi aplikasi\nunik penerima + event;
:Buat pengiriman kanal yang dikonfigurasi;
|Layanan Pesan|
:Kirim email / WhatsApp;
|Sistem|
if (Pengiriman berhasil?) then (Ya)
  :Tandai terkirim;
else (Tidak)
  :Retry dengan backoff terbatas\nsetelah batas, antre penanganan;
endif
:Notifikasi aplikasi tetap ada\nkegagalan kanal tidak membatalkan pembayaran;
stop
''','AUTO-03 — Pengiriman notifikasi setelah commit')
save('SD-AUTO-03', '''
control "Worker Internal" as JOB
control "Layanan Notifikasi" as S
database "Basis Data" as DB
participant "Layanan Pesan" as MSG
autonumber
JOB -> S : prosesOutbox()
S -> DB : Claim event committed belum diproses
S -> DB : Upsert notifikasi unik penerima+event; delivery unik kanal
S -> MSG : Kirim dengan event_key bila provider mendukung dedupe
MSG --> S : Diterima / timeout / gagal
alt berhasil
 S -> DB : Catat delivery terkirim dan reference provider
else gagal / tidak pasti
 S -> DB : Catat attempt; backoff; rekonsiliasi delivery bila tersedia
 S -> DB : Setelah batas: dead letter; notifikasi aplikasi tetap ada
end
S --> JOB : Hasil; transaksi bisnis tidak diulang
''','AUTO-03 — Pengiriman notifikasi setelah commit')

# Relational diagrams are generated from the actual reference schema, not handwritten duplicates.
conn=sqlite3.connect(':memory:')
conn.executescript((BASE/'schema.sql').read_text())
tables=[r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
dictionary=[]
for t in tables:
    cols=[dict(id=r[0],name=r[1],type=r[2],required=bool(r[3]),default=r[4],pk=bool(r[5])) for r in conn.execute(f'PRAGMA table_info({t})')]
    fks=[dict(target=r[2],column=r[3],target_column=r[4],nullable=not next(c['required'] for c in cols if c['name']==r[3])) for r in conn.execute(f'PRAGMA foreign_key_list({t})')]
    unique=[]
    for r in conn.execute(f'PRAGMA index_list({t})'):
        if r[2]: unique.append(dict(columns=[v[2] for v in conn.execute(f'PRAGMA index_info({r[1]})')],partial=bool(r[4])))
    dictionary.append(dict(table=t,columns=cols,fks=fks,unique=unique))

views=[('01-akun-kos', ['pengguna','verifikasi_identitas','token_akun','sesi','kos','tipe_kamar','foto_kos']),
       ('02-transaksi', ['pengguna','tipe_kamar','pemesanan','reservasi_kamar','sewa','pengajuan_keluar','tagihan','rincian_tagihan','percobaan_pembayaran','event_pembayaran','kuitansi']),
       ('03-keuangan', ['pengguna','sewa','percobaan_pembayaran','buku_besar','pencairan','kasus_refund','deposit','pengembalian_deposit']),
       ('04-layanan', ['pengguna','pemesanan','sewa','ulasan','pengaduan','bukti_pengaduan','tindak_lanjut_pengaduan','notifikasi','pengiriman_notifikasi','outbox','audit_log'])]
def erd(slug,names,compact=False):
    body='hide circle\nskinparam linetype ortho\n'
    for entry in dictionary:
        t=entry['table']
        if t not in names: continue
        body+=f'entity "{t}" as {t} {{\n'
        fkcols={f['column'] for f in entry['fks']}
        for c in entry['columns']:
            if compact and not (c['pk'] or c['name'] in fkcols): continue
            badge='PK' if c['pk'] else 'FK' if c['name'] in fkcols else ''
            body+=f'  {"*" if c["required"] or c["pk"] else ""} {c["name"]} : {c["type"]}'+(f' <<{badge}>>' if badge else '')+'\n'
        body+='}\n'
    for e in dictionary:
        if e['table'] not in names: continue
        for f in e['fks']:
            if f['target'] not in names: continue
            single=any(u['columns']==[f['column']] and not u['partial'] for u in e['unique'])
            parent='|o' if f['nullable'] else '||'
            child='o|' if single else 'o{'
            body+=f'{f["target"]} {parent}--{child} {e["table"]} : {f["column"]}\n'
    save('RAT-'+slug,body,'RAT — '+slug.replace('-',' '),True)
for slug,names in views: erd(slug,names)
erd('00-relasi-lengkap',tables,True)
(BASE/'kamus-data.json').write_text(json.dumps(dictionary,indent=2,ensure_ascii=False))
print(f'Generated 3 automatic process pairs and RAT for {len(tables)} tables.')
