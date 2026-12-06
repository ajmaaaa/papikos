"""Rebuild the audited design from a single use-case catalogue; no production code changes."""
from pathlib import Path
import json, re, shutil

BASE = Path(__file__).resolve().parent
for name in ('uml', 'referensi', 'hasil'):
    (BASE/name).mkdir(parents=True, exist_ok=True)

STYLE = '''skinparam monochrome true
skinparam backgroundColor white
skinparam shadowing false
skinparam defaultFontName SansSerif
skinparam defaultFontSize 13
skinparam ArrowColor black
skinparam activityBackgroundColor white
skinparam activityBorderColor black
skinparam activityDiamondBackgroundColor white
skinparam activityDiamondBorderColor black
skinparam ActorBackgroundColor white
skinparam ActorBorderColor black
skinparam UsecaseBackgroundColor white
skinparam UsecaseBorderColor black
skinparam ClassBackgroundColor white
skinparam ClassBorderColor black
skinparam ClassHeaderBackgroundColor white
skinparam sequenceActorBackgroundColor white
skinparam sequenceActorBorderColor black
skinparam sequenceBoxBackgroundColor white
skinparam sequenceReferenceBackgroundColor white
skinparam swimlaneBorderColor black
skinparam sequenceParticipantBackgroundColor white
skinparam sequenceLifeLineBorderColor black
skinparam sequenceGroupBackgroundColor white
skinparam sequenceGroupBodyBackgroundColor white
skinparam noteBackgroundColor white
skinparam noteBorderColor black
skinparam roundcorner 12
hide footbox
'''
CAT = []
def uc(i, title, actors, fr, pre, post, alternatives, tables, ad, sd, external=None):
    CAT.append(dict(id=f'UC-{i:02}', title=title, actors=actors, fr=fr, pre=pre, post=post,
                    alternatives=alternatives, tables=tables, activity=ad.strip(), sequence=sd.strip(), external=external or {}))

uc(1, 'Daftar akun', ['Pengunjung'], [1,2,3],
   'Belum memiliki akun; peran yang dipilih hanya Penyewa atau Pemilik Kos.',
   'Akun aktif setelah identitas dan OTP valid; akun tertunda tidak dapat bertransaksi.',
   ['Format salah atau email/HP/NIK duplikat: perbaiki data.', 'Dukcapil tidak sesuai: perbaiki identitas; timeout: tetap tertunda, dapat dicoba ulang.', 'OTP salah/kedaluwarsa: input ulang atau kirim ulang dengan batas percobaan; tidak mengaktifkan akun.'],
   ['pengguna','verifikasi_identitas','token_akun','outbox'], '''
|Pengunjung|
start
:Isi data diri, NIK, peran\nsetujui penggunaan data;
|Sistem|
:Validasi format dan keunikan\nhash kata sandi;
if (Data valid dan unik?) then (Ya)
else (Tidak)
  :Tampilkan kesalahan;
  stop
endif
:Simpan akun tertunda;
|Layanan Identitas|
:Verifikasi NIK dan nama;
|Sistem|
if (Identitas sesuai?) then (Ya)
else (Tidak / timeout)
  :Akun tetap tertunda\nminta perbaikan / coba ulang;
  stop
endif
:Buat OTP berumur terbatas;
|Gateway OTP|
:Kirim OTP ke nomor HP;
|Pengunjung|
:Masukkan OTP;
|Sistem|
if (OTP valid dan belum dipakai?) then (Ya)
  :Aktifkan akun secara atomik\nkonsumsi OTP;
else (Tidak)
  :Tolak aktivasi; tawarkan input\natau kirim ulang terbatas;
endif
stop
''', '''
U -> UI : Kirim formulir registrasi
UI -> S : daftar(data, idempotency_key)
S -> DB : Validasi unik; simpan akun tertunda + hash
DB --> S : Hasil validasi dan akun_id
alt data tidak valid / duplikat
  S --> UI : Kesalahan per field; akun tidak aktif
else akun tertunda dibuat
  S -> ID : verifikasi(NIK, nama)
  ID --> S : sesuai / tidak sesuai / timeout
  alt tidak sesuai atau layanan gagal
    S -> DB : Catat hasil; akun tetap tertunda
    S --> UI : Perbaiki data / coba ulang
  else identitas sesuai
    S -> DB : Simpan bukti verifikasi + hash OTP + kedaluwarsa
    S -> OTP : Kirim kode OTP
    OTP --> S : diterima / gagal kirim
    S --> UI : Minta OTP; retry terbatas jika gagal kirim
    U -> UI : Masukkan / minta kirim ulang OTP
    UI -> S : verifikasiOTP(kode)
    S -> DB : Cek OTP, waktu, batas percobaan
    alt OTP valid
      S -> DB : TX: konsumsi OTP; aktifkan akun; cek unik NIK
      DB --> S : commit / konflik keunikan
      S --> UI : Akun aktif / konflik ditolak
    else salah / kedaluwarsa
      S --> UI : Tetap tertunda; input/kirim ulang terbatas
    end
  end
end
''', {'ID':'Layanan Identitas','OTP':'Gateway OTP'})

uc(2, 'Masuk akun', ['Penyewa','Pemilik Kos','Admin'], [4], 'Memiliki akun terdaftar.', 'Sesi baru dibuat hanya untuk akun aktif dengan kredensial valid.',
   ['Kredensial salah, akun nonaktif/tertunda, atau percobaan terkunci: tidak ada sesi baru.'], ['pengguna','sesi','audit_log'], '''
|Pengguna|
start
:Masukkan email/HP dan kata sandi;
|Sistem|
:Cek batas percobaan\nverifikasi hash dan status akun;
if (Kredensial valid dan akun aktif?) then (Ya)
  :Rotasi ID sesi; simpan sesi;
  :Arahkan ke dasbor sesuai peran;
else (Tidak)
  :Catat percobaan; tampilkan\npesan umum; kunci bila batas tercapai;
endif
stop
''', '''
U -> UI : Isi email/HP dan kata sandi
UI -> S : masuk(identifier, password)
S -> DB : Ambil akun dan jumlah percobaan
DB --> S : Hash, status, peran, pembatasan
S -> S : Bandingkan hash; cek aktif dan rate limit
alt valid dan aktif
  S -> DB : Simpan sesi baru; reset percobaan; audit
  S --> UI : Cookie sesi aman; dasbor sesuai peran
else gagal / terkunci / nonaktif
  S -> DB : Tambah percobaan; audit kegagalan
  S --> UI : Pesan umum; tanpa sesi baru
end
''')

uc(3, 'Keluar akun', ['Penyewa','Pemilik Kos','Admin'], [5], 'Ada sesi atau cookie sebelumnya.', 'Sesi dicabut; cookie dihapus; permintaan terlindungi berikutnya ditolak.',
   ['Sesi sudah habis: operasi tetap aman dan hasilnya tetap keluar.'], ['sesi','audit_log'], '''
|Pengguna|
start
:Pilih Keluar;
|Sistem|
:Cabut sesi bila masih ada\nhapus cookie;
:Tampilkan halaman publik;
stop
''', '''
U -> UI : Pilih Keluar
UI -> S : keluar(sesi)
S -> DB : Cabut sesi yang ada; catat audit
DB --> S : Dicabut / sudah tidak berlaku
S --> UI : Hapus cookie; halaman publik
''')

uc(4, 'Kelola profil dan kata sandi', ['Penyewa','Pemilik Kos','Admin','Pengunjung'], [6],
   'Profil/ganti sandi memerlukan sesi aktif; reset sandi dapat dimulai tanpa login.',
   'Perubahan tersimpan setelah validasi; token reset sekali pakai; sandi berubah mencabut sesi lama.',
   ['Email/HP baru wajib diverifikasi sebelum menggantikan kontak lama.', 'Identitas/peran tidak dapat diubah sendiri.', 'Token reset salah/kedaluwarsa: ditolak; alamat tidak terdaftar tetap mendapat respons umum.'],
   ['pengguna','token_akun','sesi','outbox'], '''
|Pengguna / Pengunjung|
start
:Pilih operasi akun;
|Sistem|
switch (Operasi)
case (Ubah profil)
  :Periksa sesi dan field yang diizinkan;
  if (Mengubah email/HP?) then (Ya)
    :Verifikasi kontak baru terlebih dahulu;
  endif
  :Validasi; simpan perubahan jika sah;
case (Ganti kata sandi)
  :Cek sesi, sandi lama, dan sandi baru;
  :Jika sah: hash sandi baru\ncabut sesi lama;
case (Reset kata sandi)
  :Terima email; respons umum;
  :Jika akun ada: buat token terbatas;
  |Layanan Email|
  :Kirim tautan reset;
  |Pengguna / Pengunjung|
  :Buka tautan; isi sandi baru;
  |Sistem|
  if (Token dan sandi valid?) then (Ya)
    :Hash sandi; konsumsi token\ncabut sesi lama;
  else (Tidak)
    :Tolak perubahan;
  endif
endswitch
stop
''', '''
U -> UI : Pilih operasi akun
UI -> S : permintaan operasi
alt ubah profil dengan sesi aktif
  S -> DB : Cek hak akses dan keunikan kontak
  opt kontak berubah
    S -> MAIL : Kirim verifikasi email / rute gateway HP
    S --> UI : Tunggu bukti verifikasi kontak baru
    U -> UI : Masukkan bukti verifikasi
    UI -> S : verifikasiKontak(bukti)
    S -> DB : Validasi bukti sebelum mengganti kontak
  end
  S -> DB : Simpan hanya field yang diizinkan jika valid
  S --> UI : Hasil perubahan / kesalahan
else ganti kata sandi dengan sesi aktif
  S -> DB : Ambil hash; verifikasi sandi lama
  alt valid
    S -> DB : TX: simpan hash baru; cabut sesi lama
    S --> UI : Sandi berubah; masuk kembali
  else tidak valid
    S --> UI : Tolak perubahan
  end
else reset tanpa sesi
  S -> DB : Cari akun; buat hash token jika ada
  S -> MAIL : Kirim tautan hanya jika akun ditemukan
  S --> UI : Respons umum tanpa membocorkan akun
  U -> UI : Buka tautan; kirim sandi baru
  UI -> S : reset(token, sandi_baru)
  S -> DB : Cek hash token, waktu, status sekali pakai
  alt token dan sandi valid
    S -> DB : TX: hash sandi; konsumsi token; cabut sesi
    S --> UI : Reset berhasil; masuk kembali
  else tidak valid
    S --> UI : Tolak reset
  end
end
''', {'MAIL':'Layanan Pesan'})

uc(5, 'Kelola pengguna', ['Admin'], [7], 'Admin aktif dan memiliki kewenangan pengelolaan pengguna.', 'Status akun diperbarui dan diaudit; transaksi/hunian tidak dihapus.',
   ['Admin tidak boleh menonaktifkan admin terakhir; kewajiban transaksi akun nonaktif tetap dapat ditangani lewat admin.'], ['pengguna','sesi','audit_log'], '''
|Admin|
start
:Lihat pengguna; pilih akun\nubah aktif/nonaktif dan isi alasan;
|Sistem|
:Validasi kewenangan dan\nperlindungan admin terakhir;
if (Perubahan diizinkan?) then (Ya)
  :Simpan status dan audit;
  :Jika nonaktif, cabut sesi\npertahankan transaksi dan hunian;
else (Tidak)
  :Tolak perubahan;
endif
stop
''', '''
U -> UI : Lihat daftar; ubah status beserta alasan
UI -> S : ubahStatusPengguna(id, status, alasan)
S -> DB : Cek admin aktif dan admin terakhir
alt sah
  S -> DB : TX: ubah akun; cabut sesi jika nonaktif; audit
  S --> UI : Status tersimpan; transaksi tetap ada
else tidak sah
  S --> UI : Tolak perubahan
end
''')

uc(6, 'Kelola kos', ['Pemilik Kos'], list(range(8,14)), 'Pemilik aktif; setiap mutasi memerlukan kepemilikan objek.',
   'Kos lengkap diajukan untuk verifikasi; stok dihitung dari kapasitas, alokasi, dan hold; penghapusan berupa arsip.',
   ['Formulir/foto/koordinat tidak sah: perbaiki tanpa menerbitkan kos.', 'Kos ditolak dapat direvisi dan diajukan ulang.', 'Perubahan material perlu verifikasi ulang; nonaktif tidak mengakhiri hunian.', 'Tidak boleh mengurangi kapasitas di bawah alokasi/hold atau menghapus kos dengan transaksi/hunian berjalan.'],
   ['kos','tipe_kamar','foto_kos','pemesanan','reservasi_kamar','sewa','outbox'], '''
|Pemilik Kos|
start
:Pilih tambah / ubah /\nnonaktifkan / hapus kos;
|Sistem|
:Periksa sesi dan kepemilikan;
switch (Operasi)
case (Tambah / ubah)
  |Pemilik Kos|
  :Isi data kos, lokasi,\ntipe kamar, harga dan foto;
  |Sistem|
  :Validasi koordinat, foto,\nkapasitas terhadap alokasi/hold;
  if (Data sah?) then (Ya)
    |Layanan Peta / Media|
    :Validasi lokasi; simpan foto;
    |Sistem|
    :Simpan data dan URL foto\nperubahan material: menunggu verifikasi;
    :Beritahu admin untuk peninjauan;
  else (Tidak / layanan gagal)
    :Tampilkan perbaikan\ntidak menerbitkan perubahan;
  endif
case (Nonaktifkan)
  :Sembunyikan listing\npertahankan layanan penghuni;
case (Hapus)
  if (Ada transaksi atau hunian berjalan?) then (Ya)
    :Tolak penghapusan;
  else (Tidak)
    :Arsipkan kos; pertahankan riwayat;
  endif
endswitch
stop
''', '''
U -> UI : Pilih operasi kos
UI -> S : kelolaKos(id, operasi, data)
S -> DB : Cek peran, kepemilikan, kapasitas dan alokasi
alt tambah / ubah
  S -> S : Validasi field, foto <= 10, JPG/PNG <= 2 MB
  alt data valid
    S -> MAP : Validasi koordinat pilihan pengguna
    MAP --> S : Koordinat / gagal
    S -> MEDIA : Unggah dan optimasi foto
    MEDIA --> S : URL foto / gagal
    alt layanan dan data sah
      S -> DB : TX: simpan kos, tipe, URL; status peninjauan jika material
      S -> DB : Simpan outbox admin
      S --> UI : Tersimpan; menunggu verifikasi bila diperlukan
    else gagal
      S --> UI : Jangan publish; retry; bersihkan unggahan yatim
    end
  else data tidak valid
    S --> UI : Kesalahan; kapasitas tidak boleh < alokasi + hold
  end
else nonaktifkan
  S -> DB : Matikan visibilitas; pertahankan layanan sewa
  S --> UI : Kos tidak ditampilkan
else hapus
  alt ada pemesanan / hold / sewa / kewajiban berjalan
    S --> UI : Tolak hapus
  else tidak ada proses berjalan
    S -> DB : Arsipkan kos dan audit; pertahankan FK/riwayat
    S --> UI : Kos diarsipkan
  end
end
''', {'MAP':'Layanan Peta','MEDIA':'Penyimpanan Media'})

uc(7, 'Verifikasi kos', ['Admin'], [14], 'Ada kos dengan status menunggu verifikasi.', 'Disetujui menjadi terverifikasi; ditolak tetap tidak tayang dan menyimpan alasan.',
   ['Penolakan wajib beralasan; keputusan berulang atau versi data telah berubah tidak menimpa keputusan terbaru.'], ['kos','audit_log','outbox'], '''
|Admin|
start
:Buka antrean; tinjau data,\nlokasi, tipe kamar dan foto;
:Pilih keputusan dan alasan;
|Sistem|
:Cek status serta versi data;
if (Keputusan sah?) then (Ya)
  if (Disetujui?) then (Ya)
    :Status terverifikasi\ntayang jika visibilitas aktif;
  else (Tidak)
    :Status ditolak; simpan alasan;
  endif
  :Audit; kirim hasil kepada pemilik;
else (Tidak)
  :Tolak keputusan; muat ulang data;
endif
stop
''', '''
U -> UI : Buka antrean verifikasi
UI -> S : detailKosMenunggu(id)
S -> DB : Ambil data, lokasi, foto dan versi
DB --> S : Detail kos
S --> UI : Detail untuk ditinjau
U -> UI : Setujui / tolak dan alasan
UI -> S : putuskan(id, versi, keputusan, alasan)
S -> DB : TX: cek status menunggu dan versi terkunci
alt sah
  S -> DB : Update verifikasi; audit; outbox pemilik
  S --> UI : Keputusan tersimpan
else stale / alasan penolakan kosong
  S --> UI : Tolak; muat ulang / lengkapi alasan
end
''')

uc(8, 'Cari dan lihat kos', ['Pengunjung','Penyewa'], list(range(15,20))+[46], 'Akses publik; geolokasi hanya dengan izin.', 'Daftar/detail hanya untuk kos terverifikasi, terlihat dan tidak diarsipkan; jarak garis lurus diberi label.',
   ['Hasil kosong: ubah kriteria.', 'Geolokasi ditolak: titik acuan; peta gagal: alamat/koordinat tetap tersedia.', 'Listing tidak lagi tayang: hentikan pemesanan; rating tanpa ulasan ditampilkan belum ada ulasan.'], ['kos','tipe_kamar','foto_kos','ulasan','reservasi_kamar','sewa'], '''
|Pengunjung / Penyewa|
start
:Buka penelusuran; isi kata kunci,\nfilter dan pengurutan;
|Sistem|
if (Urutkan jarak?) then (Ya)
  |Pengunjung / Penyewa|
  :Izinkan geolokasi atau pilih titik acuan;
  |Sistem|
  :Hitung jarak Haversine\ndari koordinat tersimpan;
endif
:Ambil hanya kos publik yang sah\nterapkan filter dan pengurutan;
if (Ada hasil?) then (Ya)
  |Pengunjung / Penyewa|
  :Lihat daftar; pilih kos atau\nubah kriteria pencarian;
  |Sistem|
  :Cek listing masih publik\ntampilkan detail dan rating terlihat;
  |Layanan Peta|
  :Sajikan peta lokasi bila tersedia;
else (Tidak)
  |Sistem|
  :Tampilkan hasil kosong\ntawarkan ubah kriteria;
endif
stop
''', '''
U -> UI : Cari/filter/sort kos
opt urutkan jarak
  UI -> U : Minta izin geolokasi / pilih titik acuan
  U --> UI : Koordinat / titik acuan jika izin ditolak
end
UI -> S : telusur(kriteria, titik_acuan)
S -> DB : Query kos sah + kapasitas + rating terlihat
DB --> S : Hasil; koordinat tersimpan
S -> S : Haversine bila ada acuan; urutkan hasil
S --> UI : Daftar / hasil kosong
opt pengguna memilih kos
  U -> UI : Buka detail
  UI -> S : detailKos(id)
  S -> DB : Cek publik; ambil tipe, foto, ulasan terlihat
  DB --> S : Detail / tidak lagi tersedia
  S --> UI : Detail atau hentikan akses publik
  UI -> MAP : Minta peta dengan koordinat publik
  MAP --> UI : Peta / gagal
  UI -> UI : Jika gagal, tetap tampilkan alamat dan koordinat
end
''', {'MAP':'Layanan Peta'})

uc(9, 'Ajukan pemesanan', ['Penyewa'], [20,22,35], 'Penyewa aktif; kos publik; tanggal tidak di masa lalu; kapasitas saat ini ada.',
   'Pemesanan menunggu konfirmasi dengan tenggat pemilik; belum menahan kamar dan belum membuat tagihan.',
   ['Kapasitas habis atau listing berubah: tolak.', 'Kirim ulang request dengan idempotency key yang sama menghasilkan pemesanan yang sama.'], ['pemesanan','kos','tipe_kamar','reservasi_kamar','sewa','outbox'], '''
|Penyewa|
start
:Buka detail; pilih tipe kamar,\ntanggal mulai, dan catatan;
:Kirim pengajuan;
|Sistem|
:Validasi akun, listing, tanggal\ncek kapasitas saat ini;
if (Pengajuan sah?) then (Ya)
  :Simpan menunggu_konfirmasi\nsnapshot harga, deposit, tenggat;
  :Kirim notifikasi pemilik\ntampilkan kode pengajuan;
else (Tidak)
  :Tolak; tampilkan alasan;
endif
stop
''', '''
U -> UI : Ajukan tipe dan tanggal mulai
UI -> S : ajukan(data, idempotency_key)
S -> DB : Cek akun aktif, listing sah, tanggal dan kapasitas
alt sah
  S -> DB : TX: simpan menunggu_konfirmasi + snapshot + deadline
  DB --> S : booking_id baru / hasil request sebelumnya
  S -> DB : Outbox pemilik unik per event
  S --> UI : Kode pengajuan; belum ditagih / belum ditahan
else tidak sah
  S --> UI : Tolak; pilih tipe / kos lain
end
''')

uc(10, 'Tanggapi pemesanan', ['Pemilik Kos'], [21,22,24,25,35], 'Pemesanan milik kos pemilik; masih menunggu dan belum lewat tenggat.',
   'Penerimaan menahan satu kapasitas dan membuat tagihan awal dalam transaksi yang sama; penolakan menyimpan alasan.',
   ['Persetujuan bersamaan kamar terakhir: hanya satu commit berhasil.', 'Tenggat lewat: kedaluwarsa; kapasitas hilang: tawarkan penolakan/tipe lain tanpa konfirmasi palsu.'], ['pemesanan','reservasi_kamar','tagihan','rincian_tagihan','outbox'], '''
|Pemilik Kos|
start
:Buka pengajuan; tinjau penyewa\npilih terima / tolak;
|Sistem|
:Cek kepemilikan, status dan tenggat;
if (Masih dapat ditanggapi?) then (Ya)
  if (Terima?) then (Ya)
    :Kunci kapasitas tipe kamar\ncek ulang alokasi dan hold;
    if (Kapasitas tersedia?) then (Ya)
      :TX: buat hold dan tagihan awal\nstatus dikonfirmasi; simpan outbox;
    else (Tidak)
      :Tolak konfirmasi; kapasitas habis;
    endif
  else (Tolak)
    :Simpan ditolak beserta alasan\nsimpan outbox;
  endif
else (Tidak)
  :Tolak aksi; kedaluwarsakan jika waktunya;
endif
:Kirim hasil setelah commit;
stop
''', '''
U -> UI : Tinjau; terima / tolak
UI -> S : tanggapi(booking_id, keputusan, alasan)
S -> DB : BEGIN; lock pemesanan; cek pemilik/status/tenggat
alt belum lewat tenggat dan menunggu
  alt terima
    S -> DB : Lock tipe; cek total - alokasi - hold aktif
    alt masih tersedia
      S -> DB : Buat hold; tagihan awal + rincian; dikonfirmasi; outbox
      S -> DB : COMMIT
      S --> UI : Diterima; menunggu pembayaran
    else kapasitas habis
      S -> DB : ROLLBACK
      S --> UI : Konfirmasi gagal; kapasitas berubah
    end
  else tolak dengan alasan
    S -> DB : Ditolak; alasan; outbox; COMMIT
    S --> UI : Penolakan tersimpan
  end
else stale / lewat tenggat / akses tidak sah
  S -> DB : Akhiri TX; expire secara sah jika diperlukan
  S --> UI : Aksi tidak dapat diproses
end
''')

uc(11, 'Batalkan pemesanan', ['Penyewa'], [23,24,22], 'Pemesanan milik penyewa belum dibayar; status menunggu/dikonfirmasi.',
   'Dibatalkan setelah dipastikan tidak sukses di gateway; hold dilepas dan tagihan ditutup.',
   ['Pembayaran sukses bersamaan: pembatalan ditolak.', 'Gateway tidak pasti: pembatalan_diproses; hold tetap; jangan menampilkan batal sukses.'], ['pemesanan','reservasi_kamar','tagihan','percobaan_pembayaran','outbox'], '''
|Penyewa|
start
:Pilih pemesanan; konfirmasi pembatalan;
|Sistem|
:Kunci status dan cek kepemilikan;
if (Belum dibayar dan dapat dibatalkan?) then (Ya)
  :Blok pembuatan pembayaran baru\nstatus pembatalan_diproses;
  if (Ada transaksi gateway?) then (Ya)
    |Midtrans|
    :Cek status; cancel/expire\ntransaksi yang masih dapat ditutup;
    |Sistem|
    if (Sudah sukses atau status tidak pasti?) then (Ya)
      :Sukses: tolak batal dan proses pembayaran\ntidak pasti: pertahankan hold, rekonsiliasi;
      stop
    endif
  endif
  :TX: dibatalkan; tutup tagihan\nlepas hold; simpan notifikasi;
else (Tidak)
  :Tolak pembatalan;
endif
stop
''', '''
U -> UI : Batalkan pemesanan
UI -> S : batalkan(id)
S -> DB : Lock; cek pemilik, status, tagihan dan attempt
alt belum dibayar dan memenuhi aturan
  S -> DB : Pembatalan_diproses; blok attempt baru; commit
  opt ada transaksi Midtrans
    S -> PAY : GET status; cancel/expire jika belum sukses
    PAY --> S : Sukses / terminal tidak dibayar / tidak pasti
  end
  alt sukses
    S -> DB : Proses sukses idempoten; pembatalan ditolak
    S --> UI : Sudah dibayar; gunakan jalur keluar/refund
  else tidak pasti
    S -> DB : Pertahankan hold; antrekan rekonsiliasi
    S --> UI : Pembatalan diproses; belum final
  else tidak ada attempt / dipastikan terminal tidak dibayar
    S -> DB : TX: dibatalkan; tutup tagihan; lepas hold; outbox
    S --> UI : Pembatalan berhasil
  end
else tidak memenuhi aturan
  S --> UI : Tolak pembatalan
end
''', {'PAY':'Midtrans'})

uc(12, 'Bayar tagihan', ['Penyewa'], list(range(26,32))+[37], 'Tagihan milik penyewa belum lunas; tagihan awal memerlukan hold sah; tagihan bulanan memerlukan sewa berjalan.',
   'Sukses diverifikasi server melunasi satu tagihan; kuitansi sekali; tagihan awal membuat sewa terjadwal, hunian aktif pada tanggal mulai.',
   ['Pending/ditutup pengguna: belum lunas, bisa lanjut token yang sama.', 'Timeout buat token: rekonsiliasi order_id sebelum membuat attempt baru.', 'Deny/failure/expire/cancel: attempt terminal; retry bila tagihan dan hold masih berlaku.', 'Webhook palsu/duplikat/terlambat/tidak berurutan: validasi, deduplikasi dan rekonsiliasi.', 'Sukses setelah hold dilepas: catat pembayaran dan kasus refund, jangan membuat alokasi ganda.'],
   ['tagihan','rincian_tagihan','percobaan_pembayaran','event_pembayaran','sewa','reservasi_kamar','kuitansi','buku_besar','pencairan','outbox'], '''
|Penyewa|
start
:Buka tagihan; klik Bayar;
|Sistem|
:Validasi pemilik, status, nominal\nkunci tagihan dan attempt aktif;
if (Tagihan dan alokasi sah?) then (Ya)
  :Gunakan attempt aktif atau\nsimpan order_id baru sebelum API;
else (Tidak)
  :Tolak pembayaran baru;
  stop
endif
|Midtrans|
:Buat token Snap / lanjut transaksi;
|Sistem|
if (Token tersedia?) then (Ya)
else (Timeout / gagal)
  :Rekonsiliasi order_id; jangan\nbuat transaksi ganda;
  stop
endif
|Penyewa|
:Buka Snap; pilih metode\nselesaikan pembayaran;
|Midtrans|
:Proses pembayaran; kirim\nwebhook status ke server;
|Sistem|
:Verifikasi signature, order_id,\nnominal dan status aktual;
if (Event sah dan belum diterapkan?) then (Ya)
  switch (Status aktual)
  case (Sukses)
    if (Tagihan awal dan hold sudah dilepas?) then (Ya)
      :Catat dana diterima; kasus refund\njangan membuat alokasi baru;
    else (Tidak)
      :TX: lunasi tagihan; kuitansi\nledger sewa/deposit/komisi; outbox;
      :Awal: ubah hold menjadi alokasi\nsewa terjadwal / aktif sesuai tanggal;
    endif
  case (Pending)
    :Simpan menunggu\ntagihan belum lunas;
  case (Gagal / expire / cancel)
    :Catat attempt terminal; retry jika sah\nlepas hold hanya lewat rekonsiliasi;
  case (Refund / reversal)
    :Catat koreksi ledger\nantrekan penanganan tanpa melepas hunian;
  endswitch
else (Tidak)
  :Tolak event palsu\nabaikan efek duplikat;
endif
:UI mengambil status dari server\nnotifikasi dikirim setelah commit;
stop
''', '''
U -> UI : Klik Bayar tagihan
UI -> S : checkout(invoice_id, idempotency_key)
S -> DB : Lock; cek akses, nominal, hold/sewa, attempt aktif
alt eligible
  S -> DB : Reuse attempt / simpan order_id unik + nominal
  S -> PAY : Create Snap token(order_id, gross_amount)
  PAY --> S : token / timeout / error
  alt token tersedia
    S -> DB : Simpan token dan masa berlaku
    S --> UI : Snap token (tanpa ServerKey)
    UI -> PAY : Buka Snap
    U -> PAY : Pilih metode; lakukan pembayaran
    PAY --> UI : Callback tampilan (bukan otoritas lunas)
  else timeout / hasil tidak pasti
    S -> PAY : Rekonsiliasi order_id; ulang aman bila sesuai kontrak
    S --> UI : Diproses; jangan buat attempt ganda
  end
else tidak eligible
  S --> UI : Tolak checkout
end
PAY -> S : Webhook status (asinkron)
S -> S : Verifikasi signature SHA512; order_id; nominal
alt tidak sah
  S --> PAY : Tolak; tanpa efek keuangan
else sah
  opt status tidak berurutan / meragukan
    S -> PAY : GET Status(order_id)
    PAY --> S : Status aktual / 404 sebelum metode dipilih
  end
  S -> DB : TX: lock tagihan; simpan event dan deduplikasi
  alt sukses dan belum dilunasi
    alt awal dengan hold sudah dilepas
      S -> DB : Catat penerimaan; kasus refund; tanpa alokasi
    else hold sah / tagihan bulanan
      S -> DB : Lunasi; ledger; kuitansi; outbox
      opt tagihan awal
        S -> DB : Konversi hold ke alokasi; buat sewa terjadwal/aktif
      end
    end
  else pending
    S -> DB : Simpan attempt pending; tidak melunasi
  else deny / failure / expire / cancel
    S -> DB : Attempt terminal; tagihan tetap belum lunas bila retry sah
  else refund / reversal
    S -> DB : Koreksi ledger; kasus tindak lanjut; jangan lepas hunian
  else duplikat / sukses kedua untuk tagihan lunas
    S -> DB : Tanpa efek ulang; dana ekstra masuk kasus refund
  end
  S -> DB : COMMIT
  S --> PAY : HTTP 2xx setelah diterima secara persisten
end
UI -> S : Ambil status tagihan server
S -> DB : Ambil status dan kuitansi
DB --> S : Status authoritative
S --> UI : Lunas / menunggu / gagal / kasus refund
''', {'PAY':'Midtrans'})

uc(13, 'Ajukan keluar kos', ['Penyewa'], [32,38], 'Sewa aktif; pengguna adalah penghuni terkait.', 'Pengajuan keluar tersimpan; hunian, alokasi kamar, dan tagihan berjalan tetap ada sampai keluar efektif.',
   ['Pemberitahuan kurang 30 hari: minta persetujuan pengecualian pemilik; tanpa persetujuan tidak efektif.', 'Pengajuan aktif duplikat ditolak/reuse; penolakan pemilik tidak mengakhiri sewa.'], ['sewa','pengajuan_keluar','outbox'], '''
|Penyewa|
start
:Pilih sewa; isi tanggal keluar dan alasan;
|Sistem|
:Cek kepemilikan, sewa aktif,\ndan tidak ada pengajuan berjalan;
if (Pengajuan sah?) then (Ya)
  :Simpan pengajuan; tandai\npengecualian jika kurang H-30;
  :Kirim ke pemilik\nhunian dan kamar tetap dialokasikan;
else (Tidak)
  :Tolak / tampilkan pengajuan sebelumnya;
endif
stop
''', '''
U -> UI : Ajukan tanggal keluar dan alasan
UI -> S : ajukanKeluar(lease_id, tanggal, alasan)
S -> DB : Cek penghuni, sewa aktif, pengajuan berjalan
alt sah
  S -> DB : TX: pengajuan menunggu; pengecualian H-30 bila perlu
  S -> DB : Outbox pemilik; alokasi dan tagihan tidak dilepas
  S --> UI : Pengajuan terkirim; menunggu keputusan
else tidak sah / duplikat
  S --> UI : Tolak / tampilkan pengajuan yang ada
end
''')

uc(14, 'Kelola penghuni dan deposit', ['Pemilik Kos'], [13,32,33,34,38], 'Pemilik mengelola sewa kosnya sendiri; keputusan keluar/tunggakan memiliki alasan dan bukti.',
   'Keputusan keluar menjadwalkan akhir; keluar fisik efektif menyelesaikan sewa; keputusan deposit dan transfer dicatat terpisah.',
   ['Ditolak: sewa tetap berjalan.', 'Tunggakan hanya dapat diputus sesuai ambang kebijakan; tidak langsung membebaskan kamar.', 'Refund deposit tidak boleh melebihi deposit; potongan wajib beralasan; keputusan belum berarti transfer berhasil.'], ['sewa','pengajuan_keluar','tagihan','deposit','pengembalian_deposit','outbox','audit_log'], '''
|Pemilik Kos|
start
:Buka penghuni; pilih tindakan;
|Sistem|
:Cek kepemilikan dan status sewa;
switch (Tindakan)
case (Keputusan pengajuan keluar)
  |Pemilik Kos|
  :Terima / tolak; setujui\npengecualian H-30 jika diperlukan;
  |Sistem|
  :Simpan keputusan dan tanggal efektif\nkamar tetap dialokasikan;
case (Tindak lanjut tunggakan)
  :Cek tagihan terlambat dan\nambang pemutusan yang disepakati;
  |Pemilik Kos|
  :Kirim peringatan /\njadwalkan pemutusan beralasan;
  |Sistem|
  :Simpan tindakan jika sah\nkamar tetap dialokasikan;
case (Konfirmasi keluar efektif)
  |Pemilik Kos|
  :Konfirmasi penghuni sudah keluar\nperiksa kondisi kamar;
  |Sistem|
  if (Tanggal efektif dan keluar fisik sah?) then (Ya)
    :TX: sewa selesai; lepas alokasi\nstop periode tagihan setelah akhir;
    |Pemilik Kos|
    :Isi keputusan deposit,\npotongan dan alasan;
    |Sistem|
    :Validasi total; simpan keputusan\nrefund menunggu_transfer;
    |Pemilik Kos|
    :Lakukan transfer dan catat bukti;
    |Sistem|
    :Catat hasil transfer\nnotifikasi status faktual;
  else (Tidak)
    :Tolak penyelesaian dini;
  endif
endswitch
stop
''', '''
U -> UI : Pilih tindakan penghuni
UI -> S : kelolaPenghuni(lease_id, tindakan, data)
S -> DB : Cek pemilik, status dan aturan sewa
alt keputusan keluar
  S -> DB : Simpan terima/tolak + tanggal efektif + pengecualian
  S -> DB : Outbox; pertahankan alokasi dan tagihan sampai efektif
  S --> UI : Keputusan tersimpan
else tunggakan
  S -> DB : Ambil tunggakan dan ambang kebijakan snapshot
  alt syarat terpenuhi
    S -> DB : Simpan peringatan / jadwal pemutusan beralasan; audit
    S --> UI : Tindakan tersimpan; hunian tetap dialokasikan
  else belum memenuhi syarat
    S --> UI : Tolak pemutusan
  end
else keluar efektif
  S -> DB : Lock sewa; cek tanggal dan bukti keluar fisik
  alt sah
    S -> DB : TX: selesai; lepas alokasi; hentikan periode setelah akhir
    S --> UI : Hunian selesai; isi keputusan deposit
    U -> UI : Nominal kembali, potongan dan alasan
    UI -> S : putuskanDeposit(data)
    S -> DB : Validasi; simpan keputusan menunggu_transfer
    S --> UI : Keputusan dicatat; belum dianggap terkirim
    U -> UI : Catat bukti transfer / kegagalan
    UI -> S : catatTransferDeposit(bukti, hasil)
    S -> DB : Update transfer berdasarkan bukti; outbox
    S --> UI : Status pengembalian faktual
  else belum efektif / belum keluar
    S --> UI : Tolak pelepasan kamar
  end
end
''')

uc(15, 'Lihat notifikasi', ['Penyewa','Pemilik Kos','Admin'], [35,36,37,38,39], 'Pengguna memiliki sesi aktif; hanya notifikasi penerima sendiri.',
   'Daftar notifikasi ditampilkan; penandaan baca tidak mengubah transaksi asal.',
   ['Daftar kosong; ID notifikasi orang lain ditolak; email gagal tetap menyisakan notifikasi dalam aplikasi.'], ['notifikasi','pengiriman_notifikasi','outbox'], '''
|Pengguna|
start
:Buka pusat notifikasi;
|Sistem|
:Ambil notifikasi penerima sendiri;
:Tampilkan daftar atau keadaan kosong;
|Pengguna|
:Pilih notifikasi untuk dibaca;
|Sistem|
:Validasi penerima; tandai dibaca\nvalidasi akses objek tujuan;
stop
''', '''
U -> UI : Buka pusat notifikasi
UI -> S : daftarNotifikasi(sesi)
S -> DB : Query by penerima_id
DB --> S : Daftar / kosong
S --> UI : Daftar sudah/belum dibaca
U -> UI : Buka notifikasi
UI -> S : tandaiBaca(id)
S -> DB : Update hanya jika penerima = sesi pengguna
DB --> S : Hasil
S --> UI : Dibaca / akses ditolak; cek akses objek tautan
''')

uc(16, 'Lihat riwayat dan laporan', ['Penyewa','Pemilik Kos','Admin'], [40,41,42,43,44,31], 'Sesi aktif; lingkup data mengikuti peran dan kepemilikan.',
   'Riwayat/laporan benar menurut transaksi dan ledger; ekspor dengan filter dan lingkup yang sama.',
   ['Tidak ada data: keadaan kosong.', 'Ekspor data orang lain ditolak; belum dicairkan tidak ditulis sudah diterima pemilik.', 'Pendapatan, deposit titipan, refund, tunggakan dan okupansi dibedakan.'], ['pemesanan','sewa','tagihan','percobaan_pembayaran','buku_besar','pencairan','pengaduan','ulasan'], '''
|Pengguna|
start
:Buka riwayat/laporan; pilih periode;
|Sistem|
:Tentukan lingkup Penyewa / Pemilik / Admin;
:Ambil riwayat dan agregasi ledger\npisahkan sewa, deposit, komisi dan pencairan;
:Tampilkan data / keadaan kosong;
|Pengguna|
if (Minta ekspor?) then (Ya)
  |Sistem|
  :Validasi akses ulang; buat PDF/Excel\ndengan filter dan lingkup yang sama;
  :Sediakan unduhan aman;
endif
stop
''', '''
U -> UI : Buka riwayat/laporan(period, filter)
UI -> S : laporan(sesi, filter)
S -> S : Tentukan lingkup berdasarkan peran
S -> DB : Query riwayat; agregasi ledger dan okupansi
DB --> S : Data sewa, deposit, komisi, refund, payout
S --> UI : Laporan / kosong; status pencairan faktual
opt ekspor diminta
  U -> UI : Pilih PDF / Excel
  UI -> S : ekspor(filter, format)
  S -> DB : Validasi ulang akses; query snapshot yang sama
  DB --> S : Data laporan
  S -> S : Buat berkas; sanitasi formula spreadsheet
  S --> UI : Unduhan aman terbatas masa berlaku
end
''')

uc(17, 'Beri ulasan', ['Penyewa'], [45,46], 'Sewa milik penyewa benar-benar selesai; satu ulasan per sewa.',
   'Ulasan rating 1–5 tersimpan; rata-rata menghitung hanya ulasan terlihat.',
   ['Sewa belum selesai, rating salah, atau ulasan duplikat: ditolak; tidak memengaruhi rating.'], ['sewa','ulasan'], '''
|Penyewa|
start
:Buka riwayat sewa selesai\nisi rating dan teks ulasan;
|Sistem|
:Cek kepemilikan, selesai,\nrating 1-5 dan keunikan sewa;
if (Ulasan sah?) then (Ya)
  :Simpan ulasan; hitung rating\ndari ulasan yang terlihat;
  :Tampilkan konfirmasi;
else (Tidak)
  :Tolak dan jelaskan alasan;
endif
stop
''', '''
U -> UI : Berikan rating dan teks
UI -> S : kirimUlasan(lease_id, rating, teks)
S -> DB : Cek kepemilikan, sewa selesai, unique lease_id
S -> S : Validasi rating 1..5 dan teks
alt sah
  S -> DB : TX: simpan ulasan; rating hanya status terlihat
  DB --> S : commit / konflik duplikat
  S --> UI : Berhasil / ulasan sudah ada
else tidak sah
  S --> UI : Tolak ulasan
end
''')

uc(18, 'Moderasi ulasan', ['Admin'], [47,46], 'Admin aktif; ulasan dilaporkan/ditandai melanggar ketentuan.',
   'Ulasan disembunyikan/dihapus logis dengan alasan; agregasi rating mengecualikannya.',
   ['Tanpa alasan atau versi stale: ditolak; riwayat audit tetap tersimpan.'], ['ulasan','audit_log','outbox'], '''
|Admin|
start
:Tinjau ulasan dan konteks\npilih sembunyikan/hapus logis;
:Isi alasan moderasi;
|Sistem|
if (Keputusan dan versi sah?) then (Ya)
  :TX: ubah status; audit\nhitung ulang rating terlihat;
  :Konfirmasi hasil moderasi;
else (Tidak)
  :Tolak; minta alasan / muat ulang;
endif
stop
''', '''
U -> UI : Tinjau ulasan; kirim keputusan dan alasan
UI -> S : moderasi(id, versi, status, alasan)
S -> DB : Cek admin, versi dan keberadaan ulasan
alt sah dan alasan ada
  S -> DB : TX: update status; audit; refresh agregat terlihat
  S --> UI : Moderasi selesai
else tidak sah
  S --> UI : Tolak / muat ulang
end
''')

uc(19, 'Ajukan pengaduan', ['Penyewa','Pemilik Kos'], [48], 'Pengaju merupakan pihak dalam pemesanan/transaksi terkait.',
   'Pengaduan diproses tersimpan dengan bukti privat; penerimaan bukan keputusan refund.',
   ['Bukan pihak transaksi atau bukti tidak sah: ditolak.', 'Unggah gagal: pengajuan belum lengkap; bersihkan berkas yatim; akses bukti privat.'], ['pengaduan','bukti_pengaduan','pemesanan','outbox'], '''
|Penyewa / Pemilik Kos|
start
:Pilih transaksi; isi pengaduan dan bukti;
|Sistem|
:Cek pengaju pihak transaksi\nvalidasi keterangan dan berkas;
if (Pengaduan sah?) then (Ya)
  |Penyimpanan Media|
  :Simpan bukti privat;
  |Sistem|
  if (Unggah berhasil?) then (Ya)
    :TX: simpan diproses dan referensi bukti\noutbox admin dan pengaju;
    :Tampilkan nomor pengaduan;
  else (Tidak)
    :Tolak finalisasi; tawarkan retry;
  endif
else (Tidak)
  :Tolak pengajuan;
endif
stop
''', '''
U -> UI : Ajukan keluhan dan bukti untuk pemesanan
UI -> S : ajukanPengaduan(data, idempotency_key)
S -> DB : Validasi pihak transaksi dan akses
S -> S : Validasi teks, tipe/ukuran berkas
alt sah
  S -> MEDIA : Unggah bukti privat
  MEDIA --> S : Referensi privat / gagal
  alt tersimpan
    S -> DB : TX: pengaduan diproses + bukti + outbox
    S --> UI : Nomor pengaduan; belum ada keputusan keuangan
  else gagal
    S --> UI : Retry; belum final; bersihkan unggahan yatim
  end
else tidak sah
  S --> UI : Tolak pengaduan
end
''', {'MEDIA':'Penyimpanan Media'})

uc(20, 'Tangani pengaduan', ['Admin'], [49], 'Admin aktif; pengaduan diproses tersedia; akses bukti diaudit.',
   'Status diproses/selesai/ditolak sesuai hasil; klarifikasi, alasan dan tindak lanjut tersimpan.',
   ['Bukti belum cukup: tetap diproses, minta klarifikasi.', 'Ditolak wajib alasan; selesai wajib hasil; perubahan keuangan memerlukan prosedur refund terpisah.'], ['pengaduan','bukti_pengaduan','tindak_lanjut_pengaduan','audit_log','outbox'], '''
|Admin|
start
:Buka pengaduan; tinjau bukti dan transaksi;
:Minta klarifikasi kedua pihak;
|Pihak Terkait|
:Berikan tanggapan / belum merespons;
|Admin|
if (Bukti cukup untuk keputusan?) then (Ya)
  :Tentukan selesai atau ditolak\nisi hasil, alasan dan tindak lanjut;
  |Sistem|
  :Cek versi; simpan keputusan dan audit\nnotifikasi pengaju dan pihak terkait;
  :Jika perlu refund: buka kasus\nkeuangan terpisah; jangan tandai sudah dibayar;
else (Tidak)
  |Sistem|
  :Simpan klarifikasi; status tetap diproses;
endif
stop
''', '''
U -> UI : Buka detail pengaduan
UI -> S : detailPengaduan(id)
S -> DB : Cek admin; ambil transaksi, bukti dan tindak lanjut
DB --> S : Detail privat
S --> UI : Detail
U -> UI : Minta klarifikasi kedua pihak
UI -> S : mintaKlarifikasi(id, pertanyaan)
S -> DB : Simpan tindak lanjut; outbox untuk pihak terkait
PIHAK -> S : Tanggapan melalui kanal yang disimpan admin
S -> DB : Simpan tanggapan dengan sumber dan waktu
U -> UI : Keputusan / tetap diproses
UI -> S : putuskanPengaduan(id, versi, status, catatan)
alt bukti cukup dan keputusan sah
  S -> DB : TX: selesai/ditolak; alasan/hasil; audit; outbox
  opt perlu koreksi keuangan
    S -> DB : Buat kasus refund terpisah; belum berarti dana dikirim
  end
  S --> UI : Hasil tersimpan
else belum cukup / stale / alasan tidak lengkap
  S -> DB : Simpan tindak lanjut yang sah; tetap diproses
  S --> UI : Minta klarifikasi / muat ulang
end
''', {'PIHAK':'Pihak Terkait'})

def save(name, body, title, layout=False):
    text = '@startuml\n' + ('!pragma layout smetana\n' if layout else '') + STYLE
    text += f'title {title}\n' + body.strip() + '\n@enduml\n'
    (BASE/'uml'/f'{name}.puml').write_text(text)

# Correct explicit exits before emitting both views.
CAT[5]['activity'] = CAT[5]['activity'].replace(
    ':Simpan data dan URL foto\nperubahan material: menunggu verifikasi;\n    :Beritahu admin untuk peninjauan;',
    'if (Layanan berhasil?) then (Ya)\n      :Simpan data dan URL foto\\nperubahan material: menunggu verifikasi;\n      :Beritahu admin untuk peninjauan;\n    else (Tidak)\n      :Tidak publish; retry dan bersihkan unggahan yatim;\n    endif')
CAT[7]['activity'] = CAT[7]['activity'].replace(
    ':Cek listing masih publik\ntampilkan detail dan rating terlihat;\n  |Layanan Peta|\n  :Sajikan peta lokasi bila tersedia;',
    'if (Memilih kos?) then (Ya)\n    :Cek listing masih publik\\ntampilkan detail dan rating terlihat;\n    |Layanan Peta|\n    :Sajikan peta lokasi bila tersedia;\n  else (Ubah kriteria)\n    |Sistem|\n    :Kembali ke pencarian dengan kriteria baru;\n  endif')
CAT[11]['sequence'] = CAT[11]['sequence'].replace('PAY -> S : Webhook','PAY ->> S : Webhook')
CAT[13]['activity'] = CAT[13]['activity'].replace(
    '    |Pemilik Kos|\n    :Isi keputusan deposit,\npotongan dan alasan;\n    |Sistem|\n    :Validasi total; simpan keputusan\nrefund menunggu_transfer;\n    |Pemilik Kos|\n    :Lakukan transfer dan catat bukti;\n    |Sistem|\n    :Catat hasil transfer\nnotifikasi status faktual;',
    '''    if (Ada deposit diterima?) then (Ya)
      |Pemilik Kos|
      :Isi nominal kembali, potongan dan alasan;
      |Sistem|
      if (Total dan alasan sah?) then (Ya)
        if (Nominal kembali lebih dari nol?) then (Ya)
          :Simpan keputusan menunggu_transfer;
          |Pemilik Kos|
          :Lakukan transfer dan catat bukti;
          |Sistem|
          :Catat hasil nyata dan notifikasi;
        else (Tidak)
          :Catat selesai_tanpa_transfer\\ndengan alasan potongan; notifikasi;
        endif
      else (Tidak)
        :Tolak keputusan; minta perbaikan;
      endif
    else (Tidak)
      :Tidak ada pengembalian deposit;
    endif''')
CAT[13]['sequence'] = CAT[13]['sequence'].replace(
    '''    U -> UI : Nominal kembali, potongan dan alasan
    UI -> S : putuskanDeposit(data)
    S -> DB : Validasi; simpan keputusan menunggu_transfer
    S --> UI : Keputusan dicatat; belum dianggap terkirim
    U -> UI : Catat bukti transfer / kegagalan
    UI -> S : catatTransferDeposit(bukti, hasil)
    S -> DB : Update transfer berdasarkan bukti; outbox
    S --> UI : Status pengembalian faktual''',
    '''    opt deposit pernah diterima
      U -> UI : Nominal kembali, potongan dan alasan
      UI -> S : putuskanDeposit(data)
      S -> DB : Cek jumlah=deposit, nonnegatif, alasan potongan
      alt data tidak sah
        S --> UI : Tolak keputusan; minta perbaikan
      else nominal kembali nol
        S -> DB : Simpan selesai_tanpa_transfer; alasan; outbox
        S --> UI : Keputusan nihil; tidak ada transfer dana
      else nominal kembali positif
        S -> DB : Simpan keputusan menunggu_transfer
        S --> UI : Dicatat; belum berarti dana terkirim
        U -> UI : Catat bukti transfer / kegagalan
        UI -> S : catatTransferDeposit(bukti, hasil)
        S -> DB : Update hasil nyata; outbox
        S --> UI : Status pengembalian faktual
      end
    end''')
CAT[13]['alternatives'].append('Deposit tidak ada: lewati pengembalian. Nominal kembali nol karena seluruh deposit dipotong secara sah: selesai_tanpa_transfer, bukan transfer uang yang dibuat-buat.')
CAT[13]['post'] += ' Tidak ada deposit tidak memerlukan refund; nominal kembali nol dicatat selesai_tanpa_transfer.'

for item in CAT:
    key=item['id']
    save('AD-'+key, item['activity'], 'AD-'+key+' — '+item['title'])
    primary = ' / '.join(item['actors'])
    if len(primary)>45: primary='Pengguna / Pengunjung'
    decl=f'actor "{primary}" as U\nboundary "Antarmuka Web" as UI\ncontrol "Layanan Aplikasi" as S\ndatabase "Basis Data" as DB\n'
    for alias,label in item['external'].items(): decl+=f'participant "{label}" as {alias}\n'
    save('SD-'+key, decl+'autonumber\n'+item['sequence'], 'SD-'+key+' — '+item['title'])

DOMAINS = [
 ('01-akun', 'Akun dan akses', list(range(1,6))),
 ('02-kos', 'Kos dan penelusuran', [6,7,8]),
 ('03-sewa', 'Pemesanan, pembayaran dan hunian', list(range(9,15))),
 ('04-layanan', 'Informasi, reputasi dan pengaduan', list(range(15,21)))
]
for slug, title, ids in DOMAINS:
    actors=sorted(set(a for c in CAT if int(c['id'][-2:]) in ids for a in c['actors']))
    aliases={a:f'A{i}' for i,a in enumerate(actors)}
    body='left to right direction\n'
    for a,alias in aliases.items(): body+=f'actor "{a}" as {alias}\n'
    body+='rectangle "PAPIKOS — '+title+'" {\n'
    for c in CAT:
        if int(c['id'][-2:]) in ids: body+=f'usecase "{c["id"]}\\n{c["title"]}" as C{c["id"][-2:]}\n'
    body+='}\n'
    for c in CAT:
        if int(c['id'][-2:]) in ids:
            for a in c['actors']: body+=f'{aliases[a]} -- C{c["id"][-2:]}\n'
    # Supporting API actors interact with a goal, not internal tasks promoted to use cases.
    support = {'01-akun':{'Layanan Identitas':[1],'Gateway OTP':[1,4],'Layanan Email':[4]},
               '02-kos':{'Layanan Peta':[6,8],'Penyimpanan Media':[6]},
               '03-sewa':{'Midtrans':[11,12]},
               '04-layanan':{'Penyimpanan Media':[19]}}[slug]
    for i,(a,links) in enumerate(support.items()):
        body+=f'actor "{a}" as X{i}\n'
        for k in links: body+=f'C{k:02} -- X{i}\n'
    save('UCD-'+slug,body,'Use Case — '+title,True)

(BASE/'katalog-use-case.json').write_text(json.dumps(CAT,ensure_ascii=False,indent=2))
if Path('/tmp/papikos-reference/J_5rAwpuYWw.info.json').exists():
    meta=json.loads(Path('/tmp/papikos-reference/J_5rAwpuYWw.info.json').read_text())
    (BASE/'referensi'/'video-metadata.json').write_text(json.dumps({k:meta.get(k) for k in ['title','uploader','duration','upload_date','webpage_url']},ensure_ascii=False,indent=2))
print(f'Generated {len(CAT)} paired use cases and {len(DOMAINS)} use-case views.')
