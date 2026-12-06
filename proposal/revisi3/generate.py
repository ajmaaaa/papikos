"""Revision 3: one business UCD, one complete RAT, and one AD/SD pair per goal."""
from pathlib import Path
import json, re, shutil
BASE=Path(__file__).resolve().parent
OLD=BASE.parent/'revisi'
for d in ['uml','hasil','referensi']:(BASE/d).mkdir(parents=True,exist_ok=True)
LEGACY=json.loads((OLD/'katalog-use-case.json').read_text())
DICTIONARY=json.loads((OLD/'kamus-data.json').read_text())
STYLE='''skinparam monochrome true
skinparam backgroundColor white
skinparam shadowing false
skinparam defaultFontName SansSerif
skinparam defaultFontSize 14
skinparam ArrowColor black
skinparam ArrowThickness 1
skinparam roundcorner 0
skinparam activityBackgroundColor white
skinparam activityBorderColor black
skinparam activityDiamondBackgroundColor white
skinparam activityDiamondBorderColor black
skinparam conditionStyle InsideDiamond
skinparam ConditionEndStyle diamond
skinparam swimlaneBorderColor black
skinparam swimlaneTitleBackgroundColor white
skinparam UsecaseBackgroundColor white
skinparam UsecaseBorderColor black
skinparam ActorBackgroundColor white
skinparam ActorBorderColor black
skinparam ClassBackgroundColor white
skinparam ClassBorderColor black
skinparam ClassHeaderBackgroundColor white
skinparam sequenceParticipantBackgroundColor white
skinparam sequenceParticipantBorderColor black
skinparam sequenceLifeLineBorderColor black
skinparam sequenceLifeLineBackgroundColor white
skinparam sequenceGroupBackgroundColor white
skinparam sequenceGroupBodyBackgroundColor white
skinparam sequenceActivationBorderColor black
skinparam sequenceActivationBackgroundColor white
skinparam sequenceMessageAlign left
skinparam maxMessageSize 300
skinparam noteBackgroundColor white
skinparam noteBorderColor black
hide footbox
<style>
activityDiagram {
 activity {
  RoundCorner 14
 }
}
</style>
'''

CAT=[]
def case(i,title,old_ids,actors,ad,sd,external=None):
    old=[LEGACY[n-1] for n in old_ids]
    CAT.append(dict(id=f'UC-{i:02}',title=title,actors=actors,
       fr=sorted({f for c in old for f in c['fr']}),
       tables=sorted({t for c in old for t in c['tables']}),
       scenarios=[dict(id=f'SK-{n:02}',title=c['title'],pre=c['pre'],post=c['post'],alternatives=c['alternatives']) for n,c in zip(old_ids,old)],
       activity=ad.strip(),sequence=sd.strip(),external=external or {}))

case(1,'Kelola akun',[1,2,3,4],['Pengunjung','Penyewa','Pemilik Kos','Admin'],r'''
|Pengguna|
start
:Pilih layanan akun;
|PAPIKOS|
switch (Layanan)
case ([Registrasi])
  :Validasi format dan keunikan;
  if (Data valid dan unik?) then ([Ya])
    :Hash sandi; simpan akun tertunda;
    :Verifikasi NIK dan OTP\nmelalui layanan pendukung;
    if (Identitas dan OTP valid?) then ([Ya])
      :Aktifkan akun;
    else ([Tidak])
      :Tetap tertunda; minta\nperbaikan atau coba ulang;
    endif
  else ([Tidak])
    :Tolak registrasi; minta perbaikan;
  endif
case ([Masuk])
  :Cek sandi, status akun\ndan batas percobaan;
  if (Masuk diizinkan?) then ([Ya])
    :Buat sesi aman;\nbuka dasbor sesuai peran;
  else ([Tidak])
    :Tolak masuk; catat percobaan;
  endif
case ([Profil atau sandi])
  :Validasi sesi atau token reset;\nverifikasi kontak bila berubah;
  if (Perubahan valid?) then ([Ya])
    :Simpan perubahan; cabut sesi\nlama jika sandi berubah;
  else ([Tidak])
    :Tolak perubahan;
  endif
case ([Keluar])
  :Cabut sesi; hapus cookie;
endswitch
|Pengguna|
:Lihat hasil layanan akun;
stop
''',r'''
U -> UI : Pilih layanan akun
alt registrasi
  U -> UI ++ : Kirim data registrasi dan identitas
  UI -> S ++ : daftar(data, request_key)
  S -> DB ++ : Cek unik; simpan akun tertunda dan hash
  DB --> S -- : Valid / duplikat
  opt data valid
    S -> ID ++ : Verifikasi NIK dan nama
    ID --> S -- : Sesuai / tidak sesuai / layanan gagal
    opt identitas sesuai
      S -> MSG ++ : Kirim OTP dengan tenggat
      MSG --> S -- : Status pengiriman
    end
  end
  S --> UI -- : Minta OTP / perbaikan / layanan gagal
  UI --> U -- : Tampilkan tahapan registrasi
  opt akun tertunda dengan identitas valid
    U -> UI ++ : Masukkan OTP yang diterima
    UI -> S ++ : verifikasiOTP(kode)
    S -> DB ++ : Cek hash, waktu dan percobaan; konsumsi jika sah
    DB --> S -- : Aktif / tetap tertunda
    S --> UI -- : Hasil verifikasi
    UI --> U -- : Akun aktif / input atau kirim ulang terbatas
  end
else masuk
  U -> UI ++ : Kirim email atau HP dan sandi
  UI -> S ++ : masuk(identifier, sandi)
  S -> DB ++ : Ambil hash, status dan batas percobaan
  DB --> S -- : Data autentikasi
  S -> S : Verifikasi sandi dan akun aktif
  S -> DB ++ : Buat sesi jika sah; catat hasil percobaan
  DB --> S -- : Sesi baru / masuk ditolak
  S --> UI -- : Hasil autentikasi
  UI --> U -- : Dasbor / masuk ditolak
else profil / ganti / reset sandi
  U -> UI ++ : Kirim perubahan atau permintaan reset
  UI -> S ++ : prosesProfilAtauSandi(operasi, data)
  S -> DB ++ : Validasi akses, sandi lama atau token sekali pakai
  DB --> S -- : Hasil validasi
  opt reset / kontak baru membutuhkan pesan
    S -> MSG ++ : Kirim tautan reset / bukti kontak baru
    MSG --> S -- : Status pengiriman
  end
  S -> DB ++ : Simpan hanya perubahan sah; cabut sesi jika perlu
  DB --> S -- : Hasil perubahan
  S --> UI -- : Hasil / tunggu bukti verifikasi
  UI --> U -- : Tampilkan hasil atau tautan reset
else keluar
  U -> UI ++ : Pilih Keluar
  UI -> S ++ : keluar(sesi)
  S -> DB ++ : Cabut sesi yang masih berlaku
  DB --> S -- : Sesi dicabut / sudah tidak berlaku
  S --> UI -- : Hapus cookie
  UI --> U -- : Halaman publik
end
''',{'ID':'Layanan Identitas','MSG':'Layanan Pesan'})

case(2,'Kelola pengguna',[5],['Admin'],LEGACY[4]['activity'].replace('|Sistem|','|PAPIKOS|'),r'''
U -> UI ++ : Ubah status pengguna beserta alasan
UI -> S ++ : ubahStatusPengguna(id, status, alasan)
S -> DB ++ : Cek kewenangan dan perlindungan admin terakhir
DB --> S -- : Perubahan sah / ditolak
alt perubahan sah
  S -> DB ++ : Simpan status; cabut sesi bila nonaktif; audit
  DB --> S -- : Tersimpan; transaksi dan hunian dipertahankan
else perubahan tidak sah
  S -> S : Pertahankan akun dan sesi
end
S --> UI -- : Hasil perubahan status
UI --> U -- : Tampilkan hasil
''')

case(3,'Kelola kos',[6],['Pemilik Kos'],r'''
|Pemilik Kos|
start
:Pilih operasi kos;
|PAPIKOS|
:Cek sesi dan kepemilikan;
switch (Operasi)
case ([Tambah atau ubah])
  |Pemilik Kos|
  :Isi data kos, lokasi,\ntipe kamar, harga dan foto;
  |PAPIKOS|
  :Validasi data, berkas\ndan kapasitas terhadap alokasi;
  if (Data dan layanan media valid?) then ([Ya])
    :Simpan data; ajukan verifikasi\nbila baru atau perubahan material;
  else ([Tidak])
    :Tolak finalisasi; minta perbaikan;
  endif
case ([Nonaktifkan])
  :Sembunyikan listing;\nlayanan penghuni tetap berjalan;
case ([Arsipkan])
  if (Ada proses atau kewajiban berjalan?) then ([Ya])
    :Tolak pengarsipan;
  else ([Tidak])
    :Arsipkan kos; pertahankan riwayat;
  endif
endswitch
|Pemilik Kos|
:Lihat hasil pengelolaan;
stop
''',r'''
U -> UI ++ : Kirim operasi dan data kos
UI -> S ++ : kelolaKos(id, operasi, data)
S -> DB ++ : Cek pemilik, alokasi kamar dan kewajiban
DB --> S -- : Hasil pemeriksaan
alt tambah / ubah dengan akses sah
  S -> MAP ++ : Validasi koordinat yang dipilih
  MAP --> S -- : Koordinat / gagal layanan
  S -> MEDIA ++ : Simpan foto yang memenuhi batas berkas
  MEDIA --> S -- : Referensi foto / gagal unggah
  alt data dan layanan valid
    S -> DB ++ : Simpan kos, tipe, foto dan status peninjauan
    DB --> S -- : Tersimpan
  else tidak valid
    S -> S : Jangan terbitkan perubahan; bersihkan berkas yatim
  end
else nonaktifkan dengan akses sah
  S -> DB ++ : Matikan visibilitas; pertahankan data sewa
  DB --> S -- : Tersimpan
else arsipkan
  S -> DB ++ : Arsipkan hanya jika tidak ada proses berjalan
  DB --> S -- : Diarsipkan / ditolak
else akses tidak sah
  S -> S : Tolak operasi
end
S --> UI -- : Hasil pengelolaan
UI --> U -- : Tampilkan hasil
''',{'MAP':'Layanan Peta','MEDIA':'Penyimpanan Media'})

case(4,'Verifikasi kos',[7],['Admin'],LEGACY[6]['activity'].replace('|Sistem|','|PAPIKOS|'),r'''
U -> UI ++ : Tinjau kos; kirim keputusan dan alasan
UI -> S ++ : verifikasiKos(id, versi, keputusan, alasan)
S -> DB ++ : Cek admin, status menunggu dan versi data
DB --> S -- : Keputusan dapat diproses / ditolak
alt keputusan sah
  S -> DB ++ : Simpan disetujui atau ditolak; audit dan outbox
  DB --> S -- : Commit
else versi berubah / alasan penolakan kosong
  S -> S : Tolak; minta muat ulang atau lengkapi alasan
end
S --> UI -- : Hasil verifikasi
UI --> U -- : Tampilkan hasil
''')

case(5,'Cari dan lihat kos',[8],['Pengunjung','Penyewa'],r'''
|Pengunjung atau Penyewa|
start
:Isi kata kunci, filter\ndan urutan pencarian;
|PAPIKOS|
if (Urutkan menurut jarak?) then ([Ya])
  |Pengunjung atau Penyewa|
  :Izinkan geolokasi atau\npilih titik acuan;
  |PAPIKOS|
  :Hitung jarak garis lurus;
endif
:Cari hanya kos terverifikasi,\nterlihat dan tidak diarsipkan;
if (Ada hasil?) then ([Ya])
  |Pengunjung atau Penyewa|
  :Lihat daftar hasil;
  if (Memilih kos?) then ([Ya])
    |PAPIKOS|
    :Cek ulang visibilitas;\ntampilkan detail dan ulasan terlihat;
    :Tampilkan peta bila tersedia;\nalamat tetap ada jika peta gagal;
  else ([Tidak])
    :Kembali ke daftar atau ubah kriteria;
  endif
else ([Tidak])
  :Tampilkan hasil kosong;
endif
stop
''',r'''
U -> UI ++ : Cari kos dengan kriteria dan titik acuan
UI -> S ++ : cariKos(kriteria, koordinat)
S -> DB ++ : Cari listing sah; ambil harga, kapasitas dan rating
DB --> S -- : Daftar hasil / kosong
S -> S : Hitung jarak garis lurus jika ada acuan
S --> UI -- : Hasil terfilter dan terurut
UI --> U -- : Tampilkan daftar / keadaan kosong
opt pengguna memilih kos
  U -> UI ++ : Buka detail kos
  UI -> S ++ : detailKos(id)
  S -> DB ++ : Cek publik; ambil tipe, foto dan ulasan terlihat
  DB --> S -- : Detail / listing tidak lagi tersedia
  S --> UI -- : Data detail / akses dihentikan
  UI -> MAP ++ : Minta peta berdasarkan koordinat publik
  MAP --> UI -- : Peta / gagal layanan
  UI --> U -- : Detail; alamat tetap tampil jika peta gagal
end
''',{'MAP':'Layanan Peta'})

case(6,'Kelola pemesanan',[9,10,11],['Penyewa','Pemilik Kos'],r'''
|Penyewa atau Pemilik|
start
:Pilih tindakan pemesanan;
|PAPIKOS|
:Validasi peran, objek dan status;
switch (Tindakan)
case ([Ajukan oleh penyewa])
  :Cek listing, tanggal dan kapasitas;
  if (Pengajuan sah?) then ([Ya])
    :Simpan menunggu konfirmasi\ndengan snapshot; belum ada hold;
  else ([Tidak])
    :Tolak pengajuan;
  endif
case ([Tanggapi oleh pemilik])
  if (Diterima sebelum tenggat?) then ([Ya])
    :Kunci dan cek ulang kapasitas;
    if (Kapasitas tersedia?) then ([Ya])
      :Simpan konfirmasi, hold\ndan tagihan awal secara atomik;
    else ([Tidak])
      :Tolak konfirmasi; kapasitas habis;
    endif
  else ([Ditolak atau lewat tenggat])
    :Catat penolakan beralasan\natau kedaluwarsa yang sah;
  endif
case ([Batalkan oleh penyewa])
  :Blok checkout baru; cek\nstatus gateway jika ada attempt;
  if (Pasti belum dibayar?) then ([Ya])
    :Batalkan; tutup tagihan; lepas hold;
  else ([Tidak atau belum pasti])
    :Sudah sukses: tolak pembatalan;\nbelum pasti: tetap rekonsiliasi;
  endif
endswitch
:Simpan notifikasi setelah commit;
|Penyewa atau Pemilik|
:Lihat status pemesanan;
stop
''',r'''
U -> UI ++ : Kirim tindakan pemesanan
UI -> S ++ : prosesPemesanan(operasi, data)
S -> DB ++ : Cek peran, kepemilikan, status dan tenggat
DB --> S -- : Hasil pemeriksaan
alt pengajuan penyewa valid
  S -> DB ++ : Simpan menunggu konfirmasi dan snapshot; tanpa hold
  DB --> S -- : Pemesanan baru / hasil request idempoten
else tanggapan pemilik
  alt menerima sebelum tenggat
    S -> DB ++ : Lock tipe; hitung ulang kapasitas; buat hold dan tagihan
    DB --> S -- : Commit dikonfirmasi / konflik kapasitas
  else menolak atau lewat tenggat
    S -> DB ++ : Simpan alasan penolakan / status kedaluwarsa
    DB --> S -- : Hasil
  end
else pembatalan penyewa eligible
  S -> DB ++ : Blok attempt baru; simpan pembatalan diproses
  DB --> S -- : Status tersimpan
  opt ada attempt gateway
    S -> PAY ++ : Ambil status; tutup transaksi bila sah
    PAY --> S -- : Sukses / belum dibayar / tidak pasti
  end
  S -> DB ++ : Terapkan hasil; lepas hold hanya jika pasti unpaid
  DB --> S -- : Batal final / ditolak / tetap rekonsiliasi
else tidak memenuhi prasyarat
  S -> S : Tolak tindakan tanpa perubahan bisnis
end
S -> DB ++ : Simpan outbox hasil yang belum dikirim
DB --> S -- : Hasil penyimpanan
S --> UI -- : Status pemesanan dari server
UI --> U -- : Tampilkan status dan alasan
''',{'PAY':'Midtrans'})

case(7,'Bayar tagihan',[12],['Penyewa'],r'''
|Penyewa|
start
:Buka tagihan; pilih Bayar;
|PAPIKOS|
:Cek pemilik, nominal,\nstatus tagihan dan alokasi;
if (Pembayaran diizinkan?) then ([Ya])
  :Gunakan attempt berjalan atau\nsimpan order pembayaran unik;
else ([Tidak])
  :Tolak checkout;
  stop
endif
|Midtrans|
:Buat token pembayaran Snap;
|PAPIKOS|
if (Token tersedia?) then ([Ya])
else ([Tidak atau belum pasti])
  :Rekonsiliasi order yang sama;\njangan buat transaksi ganda;
  stop
endif
|Penyewa|
:Buka Snap; pilih metode;\nselesaikan pembayaran;
|Midtrans|
:Kirim status pembayaran ke server;
|PAPIKOS|
:Validasi signature, order, nominal\ndan status aktual; deduplikasi event;
if (Sukses terverifikasi?) then ([Ya])
  if (Alokasi masih sah?) then ([Ya])
    :Lunasi satu tagihan; catat ledger\ndan terbitkan satu kuitansi;
    :Tagihan awal membentuk sewa;\nbulanan tidak menambah alokasi;
  else ([Tidak])
    :Catat dana dan kasus refund;\njangan lakukan overbooking;
  endif
else ([Belum sukses])
  :Catat pending, gagal atau koreksi;\nretry dan rekonsiliasi sesuai status;
endif
|Penyewa|
:Lihat status server dan kuitansi;
stop
''',r'''
U -> UI ++ : Bayar tagihan yang dipilih
UI -> S ++ : checkout(invoice_id, request_key)
S -> DB ++ : Lock tagihan; cek pemilik, nominal, hold dan attempt
DB --> S -- : Eligible / ditolak; attempt yang dapat dipakai
alt eligible
  S -> DB ++ : Simpan order unik atau gunakan attempt berjalan
  DB --> S -- : order_id dan nominal server
  S -> PAY ++ : Minta token Snap(order_id, nominal)
  PAY --> S -- : Token / timeout / error
  S -> DB ++ : Simpan token atau status perlu rekonsiliasi
  DB --> S -- : Hasil
else tidak eligible
  S -> S : Tolak pembayaran baru
end
S --> UI -- : Token / checkout ditolak / sedang diproses
UI --> U -- : Buka pembayaran atau tampilkan hasil
opt token tersedia
  U -> PAY ++ : Pilih metode pada Snap; lakukan pembayaran
  PAY --> U -- : Instruksi dan hasil tampilan sementara
end
== Konfirmasi terpisah dari callback browser ==
PAY ->> S : Webhook untuk order yang telah dibuat
activate S
S -> S : Cek signature, order, nominal dan keaslian event
opt status perlu rekonsiliasi
  S -> PAY ++ : GET Status(order_id)
  PAY --> S -- : Status aktual / belum pasti
end
S -> DB ++ : Lock invoice; catat event dan deduplikasi
DB --> S -- : Event baru / ulang; tagihan dan hold aktual
alt sukses sah dan belum pernah diterapkan
  S -> DB ++ : Lunasi; ledger; kuitansi; konversi hold bila awal
  DB --> S -- : Commit / kasus refund jika alokasi sudah dilepas
else pending / terminal gagal / koreksi
  S -> DB ++ : Simpan status dan koreksi; tanpa alokasi ganda
  DB --> S -- : Commit
else palsu / duplikat
  S -> S : Tolak palsu; duplikat tidak mengulang efek
end
S --> PAY : Respons penerimaan setelah penyimpanan persisten
deactivate S
U -> UI ++ : Lihat status tagihan
UI -> S ++ : statusTagihan(invoice_id)
S -> DB ++ : Ambil status dan kuitansi milik pengguna
DB --> S -- : Status server
S --> UI -- : Lunas / menunggu / gagal / kasus koreksi
UI --> U -- : Tampilkan status yang terverifikasi
''',{'PAY':'Midtrans'})

case(8,'Kelola masa sewa',[13,14],['Penyewa','Pemilik Kos'],r'''
|Penyewa atau Pemilik|
start
:Pilih tindakan pada sewa;
|PAPIKOS|
:Cek kepemilikan, peran\ndan status sewa;
switch (Tindakan)
case ([Ajukan keluar])
  :Simpan tanggal usulan dan alasan;\nH-30 atau minta pengecualian;
case ([Keputusan pemilik])
  :Catat persetujuan atau penolakan;\nkamar belum dilepas;
case ([Tunggakan])
  :Cek jatuh tempo dan kebijakan;\nperingatan atau jadwalkan akhir;
case ([Keluar efektif])
  if (Tanggal tiba dan penghuni keluar?) then ([Ya])
    :Selesaikan sewa; lepas alokasi;\nhentikan tagihan periode berikutnya;
    if (Ada deposit diterima?) then ([Ya])
      :Validasi nominal kembali,\npotongan dan alasan;
      if (Nominal kembali positif?) then ([Ya])
        :Catat menunggu transfer;\nhasil nyata berdasar bukti;
      else ([Tidak])
        :Catat selesai tanpa transfer\njika potongan sah;
      endif
    endif
  else ([Tidak])
    :Tolak pelepasan kamar;
  endif
endswitch
:Catat audit dan notifikasi;
|Penyewa atau Pemilik|
:Lihat status sewa dan deposit;
stop
''',r'''
U -> UI ++ : Kirim tindakan sewa
UI -> S ++ : kelolaSewa(operasi, data)
S -> DB ++ : Cek peran, kepemilikan, sewa dan kebijakan
DB --> S -- : Data dan izin tindakan
alt pengajuan keluar oleh penyewa
  S -> DB ++ : Simpan usulan dan pengecualian H-30 jika perlu
  DB --> S -- : Menunggu keputusan; alokasi tetap ada
else keputusan keluar atau tunggakan oleh pemilik
  S -> DB ++ : Simpan keputusan sah, alasan dan tanggal akhir
  DB --> S -- : Disetujui / ditolak; belum melepas alokasi
else keluar efektif dengan bukti fisik dan tanggal sah
  S -> DB ++ : Selesaikan sewa; lepas alokasi; stop periode mendatang
  DB --> S -- : Commit; utang terdahulu tetap tercatat
  opt ada deposit diterima
    S -> DB ++ : Validasi keputusan deposit; simpan status faktual
    DB --> S -- : Menunggu transfer / nihil / data ditolak
  end
else belum memenuhi syarat
  S -> S : Tolak tindakan dan pertahankan kamar
end
S --> UI -- : Hasil pengelolaan masa sewa
UI --> U -- : Tampilkan status dan alasan
opt pengembalian deposit positif dengan keputusan sah
  U -> UI ++ : Pemilik mencatat bukti transfer atau kegagalan
  UI -> S ++ : catatTransferDeposit(bukti, hasil)
  S -> DB ++ : Simpan bukti dan hasil nyata; audit
  DB --> S -- : Berhasil / gagal / bukti tidak sah
  S --> UI -- : Status transfer faktual
  UI --> U -- : Tampilkan hasil
end
== Pekerjaan internal sesuai waktu ==
JOB -> S ++ : prosesPeriodeDanTanggal()
S -> DB ++ : Aktifkan terjadwal saat mulai; buat tagihan unik per periode
DB --> S -- : Commit; tidak membuat attempt gateway otomatis
S --> JOB -- : Hasil; tidak menambah alokasi kedua
''',{'JOB':'Penjadwal Internal'})

case(9,'Lihat notifikasi',[15],['Penyewa','Pemilik Kos','Admin'],r'''
|Pengguna|
start
:Buka pusat notifikasi;
|PAPIKOS|
:Ambil hanya notifikasi\nuntuk penerima yang login;
:Tampilkan daftar atau keadaan kosong;
|Pengguna|
if (Membuka notifikasi?) then ([Ya])
  |PAPIKOS|
  :Validasi penerima; tandai dibaca;\ncek hak akses objek tujuan;
endif
stop
''',r'''
U -> UI ++ : Buka pusat notifikasi
UI -> S ++ : daftarNotifikasi(sesi)
S -> DB ++ : Ambil notifikasi milik penerima
DB --> S -- : Daftar / kosong
S --> UI -- : Daftar sudah atau belum dibaca
UI --> U -- : Tampilkan daftar
opt pengguna membuka notifikasi
  U -> UI ++ : Pilih notifikasi
  UI -> S ++ : tandaiBaca(id)
  S -> DB ++ : Cek penerima; update baca; cek objek tujuan
  DB --> S -- : Dibaca / akses ditolak
  S --> UI -- : Hasil
  UI --> U -- : Tampilkan hasil
end
== Pengiriman latar belakang ==
JOB -> S ++ : prosesOutboxCommitted()
S -> DB ++ : Upsert notifikasi unik penerima dan event
DB --> S -- : Tersimpan
S -> MSG ++ : Kirim salinan melalui kanal yang dikonfigurasi
MSG --> S -- : Terkirim / gagal / belum pasti
S -> DB ++ : Simpan hasil kanal; retry tanpa mengulang transaksi
DB --> S -- : Tersimpan
S --> JOB -- : Notifikasi aplikasi tetap tersedia
''',{'JOB':'Worker Internal','MSG':'Layanan Pesan'})

case(10,'Lihat riwayat dan laporan',[16],['Penyewa','Pemilik Kos','Admin'],LEGACY[15]['activity'].replace('|Sistem|','|PAPIKOS|'),r'''
U -> UI ++ : Pilih riwayat, periode dan filter
UI -> S ++ : laporan(sesi, filter)
S -> DB ++ : Ambil sesuai peran dan kepemilikan; agregasi ledger
DB --> S -- : Sewa, deposit, komisi, refund dan pencairan terpisah
S --> UI -- : Laporan / keadaan kosong
UI --> U -- : Tampilkan riwayat dan laporan
opt ekspor diminta
  U -> UI ++ : Pilih PDF atau Excel
  UI -> S ++ : ekspor(filter, format)
  S -> DB ++ : Cek akses ulang; ambil snapshot sesuai filter
  DB --> S -- : Data yang diizinkan
  S -> S : Buat berkas dan sanitasi formula spreadsheet
  S --> UI -- : Unduhan aman / akses ditolak
  UI --> U -- : Tampilkan hasil ekspor
end
''')

case(11,'Kelola ulasan',[17,18],['Penyewa','Admin'],r'''
|Penyewa atau Admin|
start
:Pilih tindakan ulasan;
|PAPIKOS|
if (Memberi ulasan sebagai penyewa?) then ([Ya])
  :Cek sewa milik sendiri telah selesai;\nrating 1 sampai 5; satu ulasan per sewa;
  if (Ulasan valid?) then ([Ya])
    :Simpan ulasan terlihat;
  else ([Tidak])
    :Tolak ulasan;
  endif
else ([Moderasi oleh admin])
  :Cek admin, versi dan alasan;
  if (Keputusan valid?) then ([Ya])
    :Sembunyikan atau hapus logis;\nsimpan alasan dan audit;
  else ([Tidak])
    :Tolak moderasi;
  endif
endif
:Rating hanya menghitung\nulasan yang terlihat;
|Penyewa atau Admin|
:Lihat hasil pengelolaan ulasan;
stop
''',r'''
U -> UI ++ : Kirim ulasan atau keputusan moderasi
UI -> S ++ : kelolaUlasan(operasi, data)
alt pemberian ulasan oleh penyewa
  S -> DB ++ : Cek sewa selesai, kepemilikan dan ulasan unik
  DB --> S -- : Eligible / ditolak
  S -> S : Validasi rating 1 sampai 5 dan teks
  S -> DB ++ : Simpan hanya jika sah; agregasi ulasan terlihat
  DB --> S -- : Tersimpan / konflik duplikat
else moderasi oleh admin
  S -> DB ++ : Cek admin, versi dan alasan keputusan
  DB --> S -- : Keputusan sah / ditolak
  S -> DB ++ : Jika sah: ubah status, audit dan refresh rating
  DB --> S -- : Hasil moderasi
end
S --> UI -- : Hasil; hanya ulasan terlihat memengaruhi rating
UI --> U -- : Tampilkan hasil
''')

case(12,'Kelola pengaduan',[19,20],['Penyewa','Pemilik Kos','Admin'],r'''
|Pengaju atau Admin|
start
:Pilih tindakan pengaduan;
|PAPIKOS|
if (Mengajukan sebagai pihak transaksi?) then ([Ya])
  :Cek kepemilikan transaksi;\nvalidasi keterangan dan bukti privat;
  if (Data dan unggahan valid?) then ([Ya])
    :Simpan pengaduan diproses;\nberitahu admin dan pengaju;
  else ([Tidak])
    :Tolak finalisasi; minta perbaikan;
  endif
else ([Menangani sebagai admin])
  :Cek admin; tampilkan bukti privat;
  |Pengaju atau Admin|
  :Admin meninjau dan mencatat\nklarifikasi kedua pihak;
  |PAPIKOS|
  if (Bukti dan keputusan lengkap?) then ([Ya])
    :Simpan selesai atau ditolak\nbeserta hasil dan alasan;
    :Koreksi dana membuka kasus\nrefund yang terpisah;
  else ([Tidak])
    :Simpan tindak lanjut;\ntetap diproses;
  endif
endif
|Pengaju atau Admin|
:Lihat status pengaduan;
stop
''',r'''
U -> UI ++ : Kirim tindakan pengaduan
UI -> S ++ : kelolaPengaduan(operasi, data)
alt pengajuan oleh pihak transaksi
  S -> DB ++ : Cek pengaju merupakan pihak dalam transaksi
  DB --> S -- : Berhak / ditolak
  opt data dan akses sah
    S -> MEDIA ++ : Simpan bukti privat yang lolos validasi
    MEDIA --> S -- : Referensi privat / gagal
    S -> DB ++ : Simpan diproses jika lengkap; outbox
    DB --> S -- : Nomor pengaduan / belum difinalisasi
  end
else penanganan oleh admin
  S -> DB ++ : Cek admin; ambil detail dan bukti privat
  DB --> S -- : Detail / akses ditolak
  S -> DB ++ : Catat klarifikasi kedua pihak dan versi
  DB --> S -- : Hasil peninjauan
  alt keputusan sah dan lengkap
    S -> DB ++ : Simpan selesai atau ditolak dengan hasil dan alasan
    DB --> S -- : Commit
    opt diperlukan refund
      S -> DB ++ : Buka kasus keuangan; belum menyatakan transfer sukses
      DB --> S -- : Kasus untuk ditindaklanjuti
    end
  else belum cukup / versi berubah
    S -> DB ++ : Simpan tindak lanjut sah; tetap diproses
    DB --> S -- : Hasil
  end
end
S --> UI -- : Status pengaduan
UI --> U -- : Tampilkan hasil dan alasan
''',{'MEDIA':'Penyimpanan Media'})

def save(name,title,body,smetana=False):
    text='@startuml\n'+('!pragma layout smetana\n' if smetana else '')+STYLE+'title\n'+title+'\nend title\n'+body.strip()+'\n@enduml\n'
    (BASE/'uml'/f'{name}.puml').write_text(text)
for c in CAT:
    # Reply messages use an open arrowhead; calls keep a filled synchronous head.
    c['sequence']=c['sequence'].replace(' --> ',' -->> ')
    # A mutation cannot continue after a failed authorization check.
    if int(c['id'][-2:]) in [3,6,8]:
        c['activity']=re.sub(r'(:Cek sesi dan kepemilikan;|:Validasi peran, objek dan status;|:Cek kepemilikan, peran\\ndan status sewa;)',
            r'\1\nif (Akses dan status diizinkan?) then ([Ya])\nelse ([Tidak])\n  :Tolak tindakan;\n  stop\nendif',c['activity'])
    if c['id']=='UC-07':
        c['activity']=c['activity'].replace(
          ':Validasi signature, order, nominal\\ndan status aktual; deduplikasi event;',
          ':Validasi signature, order, nominal\\ndan status aktual; deduplikasi event;\nif (Event sah?) then ([Ya])\nelse ([Tidak])\n  :Tolak event; tanpa perubahan tagihan;\n  stop\nendif')
        c['sequence']=c['sequence'].replace(
          'S -> S : Cek signature, order, nominal dan keaslian event\nopt status perlu rekonsiliasi',
          'S -> S : Cek signature, order, nominal dan keaslian event\nalt event tidak sah\n  S -> S : Tolak event tanpa perubahan keuangan\nelse event sah\nopt status perlu rekonsiliasi')
        c['sequence']=c['sequence'].replace('else palsu / duplikat','else duplikat')
        c['sequence']=c['sequence'].replace('Tolak palsu; duplikat tidak mengulang efek','Duplikat tidak mengulang efek')
        c['sequence']=c['sequence'].replace(
          'S -->> PAY : Respons penerimaan setelah penyimpanan persisten',
          'end\nS -->> PAY : Respons hasil setelah penerimaan atau penolakan')
    if c['id']=='UC-08':
        c['activity']=c['activity'].replace(
          '''      if (Nominal kembali positif?) then ([Ya])
        :Catat menunggu transfer;\\nhasil nyata berdasar bukti;
      else ([Tidak])
        :Catat selesai tanpa transfer\\njika potongan sah;
      endif''',
          '''      if (Keputusan deposit valid?) then ([Ya])
        if (Nominal kembali positif?) then ([Ya])
          :Catat menunggu transfer;\\nhasil nyata berdasar bukti;
        else ([Tidak])
          :Catat selesai tanpa transfer\\ndengan alasan potongan sah;
        endif
      else ([Tidak])
        :Tolak keputusan deposit; minta perbaikan;
      endif''')
    save('AD-'+c['id'],'Activity Diagram '+c['id']+'\n'+c['title'],c['activity'])
    actor='Pengguna' if len(c['actors'])>1 else c['actors'][0]
    decl=f'actor "{actor}" as U\nparticipant "Antarmuka Web" as UI\nparticipant "Layanan PAPIKOS" as S\nparticipant "Basis Data" as DB\n'
    for alias,label in c['external'].items():decl+=f'participant "{label}" as {alias}\n'
    save('SD-'+c['id'],'Sequence Diagram '+c['id']+'\n'+c['title'],decl+'autonumber\n'+c['sequence'])

ucbody='left to right direction\nskinparam nodesep 25\nskinparam ranksep 40\nactor "Pengguna Terdaftar" as G\n'
for name,alias in [('Pengunjung','V'),('Penyewa','T'),('Pemilik Kos','O'),('Admin','A')]:ucbody+=f'actor "{name}" as {alias}\n'
ucbody+='rectangle "Sistem PAPIKOS" {\n'
for c in CAT:ucbody+=f'usecase "{c["id"]}\\n{c["title"]}" as C{int(c["id"][-2:])}\n'
ucbody+='}\nactor "Midtrans" as M\n'
alias={'Pengunjung':'V','Penyewa':'T','Pemilik Kos':'O','Admin':'A'}
for c in CAT:
    n=int(c['id'][-2:])
    if n in [1,9,10]:
        ucbody+=f'G -- C{n}\n'
        if n==1:ucbody+='V -- C1\n'
    else:
        for a in c['actors']:ucbody+=f'{alias[a]} -- C{n}\n'
ucbody+='G <|-- T\nG <|-- O\nG <|-- A\n'
ucbody+='C6 -- M\nC7 -- M\n'
save('UCD-PAPIKOS','Use Case Diagram PAPIKOS',ucbody)

# Full relational topology on ONE page; attributes are complemented by the full dictionary.
important={'pengguna':['nama','email','hp','peran','status'], 'kos':['nama','verifikasi','terlihat','lat','lng'],
 'tipe_kamar':['nama','kapasitas','harga_bulanan','deposit'], 'pemesanan':['kode','tanggal_mulai','status','tenggat_bayar'],
 'reservasi_kamar':['status','expires_at'], 'sewa':['status','tanggal_mulai','tanggal_keluar_aktual'],
 'tagihan':['jenis','periode','nominal','status','due_at'], 'percobaan_pembayaran':['order_id','nominal','status'],
 'pengembalian_deposit':['nominal_kembali','nominal_potongan','status'], 'buku_besar':['akun','debit','kredit'],
 'pengaduan':['status','keterangan'], 'ulasan':['rating','status']}
rat='hide circle\nhide methods\nskinparam linetype ortho\nskinparam nodesep 50\nskinparam ranksep 70\n'
for e in DICTIONARY:
    t=e['table'];rat+=f'entity "{t.upper()}" as {t} {{\n'
    fk={f['column'] for f in e['fks']}
    for c in e['columns']:
        fallback=[v['name'] for v in e['columns'] if not v['pk'] and v['name'] not in fk][:2]
        if c['pk'] or c['name'] in fk or c['name'] in important.get(t,fallback):
            badge='PK' if c['pk'] else 'FK' if c['name'] in fk else ''
            rat+=f' {c["name"]}'+(f' <<{badge}>>' if badge else '')+'\n'
    rat+='}\n'
for e in DICTIONARY:
    for f in e['fks']:
        unique=any(u['columns']==[f['column']] and not u['partial'] for u in e['unique'])
        parent='|o' if f['nullable'] else '||';child='o|' if unique else 'o{'
        # Every FK is non-identifying: it is not part of the surrogate primary key.
        rat+=f'{f["target"]} {parent}..{child} {e["table"]}\n'
rat+='''legend bottom
PK = primary key; FK = foreign key
|| = satu wajib; o| = nol atau satu; o{ = nol atau banyak
Garis putus = relasi non-identifying
Semua tabel dan FK ditampilkan; atribut lengkap ada pada kamus data
endlegend
'''
save('RAT-PAPIKOS','Relasi Antar Tabel PAPIKOS',rat)
(BASE/'katalog-use-case.json').write_text(json.dumps(CAT,ensure_ascii=False,indent=2))
for file in ['schema.sql','kamus-data.json']:shutil.copy2(OLD/file,BASE/file)
shutil.copy2(OLD/'referensi'/'video-metadata.json',BASE/'referensi'/'video-metadata.json')
print('Revision 3 generated: 1 UCD, 1 RAT, 12 AD and 12 SD.')
