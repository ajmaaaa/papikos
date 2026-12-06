"""Preserve source baselines once, then synchronize existing requirements without renumbering."""
from pathlib import Path
import re, shutil
from docx import Document
from docx.enum.style import WD_STYLE_TYPE
BASE=Path(__file__).resolve().parent
ROOT=BASE.parent.parent
FR={
 6:'Pengguna dapat mengubah profil yang diizinkan, mengganti kata sandi setelah verifikasi sandi lama, dan mereset melalui token email sekali pakai. Perubahan email/HP memerlukan verifikasi kontak baru; perubahan sandi mencabut sesi lama. NIK dan peran tidak dapat diubah sendiri.',
 7:'Admin dapat melihat pengguna serta mengaktifkan/nonaktifkan akun dengan alasan dan audit. Penonaktifan mencabut sesi, tidak menghapus transaksi/hunian; admin terakhir tidak dapat dinonaktifkan.',
 9:'Pemilik memilih lokasi kos pada peta digital atau memasukkan alamat, lalu mengonfirmasi koordinat lintang/bujur. Koordinat tersimpan digunakan untuk perhitungan jarak; kegagalan geocoding tidak boleh menghasilkan lokasi palsu.',
 12:'Pemilik dapat mengubah kosnya, menonaktifkan visibilitas, atau mengarsipkan kos. Penghapusan ditolak selama ada pemesanan, hold, sewa, atau kewajiban berjalan. Riwayat tetap disimpan; perubahan material memerlukan verifikasi ulang. Nonaktif tidak menghentikan layanan penghuni.',
 13:'Ketersediaan per tipe = kapasitas total dikurangi alokasi sewa terjadwal/aktif dan hold ditahan/direkonsiliasi. Nilai dihitung sistem, bukan diedit pemilik; kapasitas tidak boleh kurang dari alokasi + hold. Alokasi dilepas setelah keluar fisik efektif; hold dilepas setelah pembatalan/kedaluwarsa terkonfirmasi.',
 18:'Sistem mengurutkan berdasarkan jarak garis lurus Haversine dari koordinat pengguna dengan izin geolokasi atau titik acuan. Jarak ditampilkan dalam kilometer dengan satu desimal dan label jarak garis lurus; Satu Maps/OSM menyediakan tampilan peta, bukan otomatis API kalkulasi jarak. Jika izin ditolak, pengguna dapat memilih titik acuan.',
 20:'Penyewa aktif yang login memilih tipe kamar dan tanggal mulai tidak di masa lalu, lalu mengajukan untuk kos yang masih tayang dan memiliki kapasitas saat ini. Pengajuan idempoten berstatus menunggu_konfirmasi; belum membuat tagihan atau menahan kamar. Harga, deposit, komisi, dan kebijakan disalin sebagai snapshot.',
 21:'Pemilik kos terkait menerima/menolak pengajuan sebelum tenggat konfirmasi. Penerimaan mengecek ulang dan mengunci kapasitas agar persetujuan bersamaan tidak overbooking; penolakan menyimpan alasan. Lewat tenggat: kedaluwarsa otomatis melalui proses internal.',
 22:'Status pemesanan: menunggu_konfirmasi, dikonfirmasi, pembatalan_diproses, ditolak, dibatalkan, kedaluwarsa, terbayar. Status sewa dipisahkan: terjadwal, aktif, selesai. Status pengajuan keluar, tagihan, dan pembayaran disimpan terpisah; tidak ditumpuk pada satu kolom.',
 23:'Penyewa membatalkan pemesanan miliknya selama belum lunas dan masih menunggu/dikonfirmasi. Jika transaksi gateway sudah ada, sistem merekonsiliasi dan menutup transaksi yang dapat dibatalkan sebelum melepas hold. Sukses bersamaan menolak pembatalan; hasil tidak pasti tetap diproses dan hold tidak dilepas.',
 24:'Konfirmasi pemilik membuat satu hold kapasitas hingga tenggat pembayaran, secara atomik bersama tagihan awal dan status dikonfirmasi. Hold berubah menjadi alokasi saat pembayaran awal sukses; pembatalan/kedaluwarsa hanya melepasnya setelah dipastikan tidak dibayar. Hold direkonsiliasi tetap dihitung dalam stok.',
 25:'Setelah konfirmasi sah, sistem membuat satu tagihan awal berisi sewa bulan pertama dan deposit bila ada, berikut rincian dan batas pembayaran, dalam transaksi yang sama dengan hold. Nominal bersumber snapshot server; deposit hanya pada tagihan awal.',
 26:'Penyewa membuka tagihan dan klik Bayar. Server memvalidasi kepemilikan, nominal, status dan alokasi; membuat/menggunakan percobaan pembayaran dengan order_id unik lalu meminta token Snap Midtrans. Pengguna memilih metode pada Snap. Attempt aktif digunakan kembali; timeout direkonsiliasi sebelum retry baru.',
 27:'Konfirmasi dilakukan server lewat webhook tervalidasi dan/atau rekonsiliasi status Midtrans. Event dideduplikasi; nominal/order_id harus cocok; callback browser tidak melunasi tagihan. Pending belum lunas; status terminal gagal dapat dicoba ulang jika tagihan masih eligible. Refund/reversal dicatat sebagai koreksi terpisah.',
 28:'Pembayaran awal terkonfirmasi melunasi tagihan dan mengubah hold menjadi satu alokasi sewa. Bila tanggal mulai belum tiba, sewa terjadwal; menjadi aktif pada tanggal mulai, tanpa menambah alokasi lagi. Pembayaran bulanan tidak membuat penghuni atau alokasi baru. Sukses setelah hold dilepas masuk penanganan refund tanpa overbooking.',
 29:'Penjadwal internal membuat satu tagihan bulanan unik per sewa dan periode selama sewa berjalan hingga akhir efektif. Percobaan pembayaran Midtrans dibuat ketika penyewa memilih Bayar, bukan otomatis untuk semua bulan. Deposit tidak ditagih ulang; tidak ada auto-debit tanpa persetujuan/integrasi khusus.',
 30:'Setiap tagihan yang lunas menghasilkan satu kuitansi digital yang dapat dilihat/diunduh pemilik hak akses. Webhook ulang dan pembayaran bulanan tidak menggandakan kuitansi untuk tagihan yang sama.',
 31:'Setiap pembayaran sewa sukses dicatat pada ledger dengan komisi berdasarkan snapshot persentase sewa, tanpa komisi atas deposit. Deposit dicatat sebagai titipan terpisah. Hak pendapatan pemilik dan status pencairan menunggu/diproses/berhasil/gagal dibedakan; penerimaan Midtrans tidak otomatis berarti dana sudah diteruskan. Pencairan v1 dilakukan operator dan dicatat dengan bukti; integrasi disbursement memerlukan cakupan tersendiri.',
 32:'Penyewa aktif mengajukan tanggal keluar dengan pemberitahuan H-30 atau pengecualian pemilik yang tercatat. Persetujuan menjadwalkan akhir, tanpa langsung melepas kamar. Sewa diselesaikan dan alokasi dilepas ketika tanggal efektif tercapai dan keluar fisik dikonfirmasi; periode tagihan sesudah akhir dihentikan, utang lama tetap tercatat.',
 33:'Setelah keluar efektif, pemilik mencatat keputusan deposit: nominal kembali + potongan = deposit diterima; potongan wajib alasan. Pengembalian positif berstatus menunggu_transfer; dana baru disebut dikembalikan setelah bukti transfer/hasil nyata tercatat. Tanpa deposit proses dilewati; nominal kembali nol dicatat selesai_tanpa_transfer. Pengembalian deposit berbeda dari refund transaksi gateway.',
 34:'Tagihan lewat jatuh tempo yang belum lunas menghasilkan status tunggakan pada laporan dan peringatan bertingkat. Pemutusan sewa hanya oleh pemilik setelah ambang kebijakan yang disepakati; keputusan menjadwalkan akhir, tidak langsung melepas hunian yang masih ditempati. Pelunasan memperbarui tunggakan tanpa membuat sewa baru.',
 39:'Pusat notifikasi menampilkan hanya notifikasi penerima sendiri dengan status baca. Event setelah commit menghasilkan notifikasi aplikasi dan pengiriman email/WhatsApp yang dikonfigurasi; kegagalan kanal dicoba ulang tanpa membatalkan transaksi asal atau menghilangkan notifikasi aplikasi.',
 42:'Laporan pemilik mengagregasi pendapatan sewa bersih, komisi, deposit titipan, refund, pencairan, okupansi dan tunggakan secara terpisah berdasarkan ledger dan alokasi. Sewa terjadwal dibedakan dari hunian aktif; deposit bukan pendapatan sewa.',
 45:'Penyewa yang memiliki sewa berstatus selesai dan keluar efektif terkonfirmasi dapat mengirim satu ulasan per sewa dengan rating 1–5 dan teks. Kepemilikan, eligibility dan duplikasi divalidasi server.',
 46:'Rata-rata rating, jumlah dan daftar ulasan hanya menghitung ulasan terlihat. Tanpa ulasan ditampilkan belum ada ulasan; perubahan moderasi memperbarui agregasi agar tidak menghitung ulasan tersembunyi/dihapus.',
 47:'Admin menyembunyikan/menghapus logis ulasan melanggar ketentuan dengan alasan dan audit. Versi data diperiksa; agregasi rating diperbarui; jejak moderasi dipertahankan.',
 48:'Penyewa/pemilik sebagai pihak dalam pemesanan terkait dapat mengajukan pengaduan berketerangan dan bukti privat. Akses bukti dibatasi; validasi berkas, idempotensi pengajuan dan penanganan unggah gagal wajib diterapkan.',
 49:'Admin meninjau bukti, mencatat klarifikasi kedua pihak, lalu memperbarui diproses/selesai/ditolak dengan hasil/alasan dan tindak lanjut. Bukti belum cukup tetap diproses. Keputusan yang membutuhkan refund membuka kasus keuangan terpisah, bukan langsung menandai transfer berhasil.'
}
NFR={
 12:('Webhook Midtrans diverifikasi signature, order_id, nominal dan status; event berulang/tidak berurutan tidak menghasilkan efek keuangan ganda.', 'Signature SHA512; deduplikasi; rekonsiliasi GET Status'),
 13:('Timeout layanan eksternal tidak ditafsirkan sebagai sukses/gagal pasti. Attempt pembayaran berstatus tidak_pasti direkonsiliasi; layanan identitas gagal tidak mengaktifkan akun.', 'Retry terbatas, backoff dan penanganan hasil ambigu'),
 16:('Konfirmasi, hold, alokasi, pelunasan, kuitansi dan ledger dijaga dengan transaksi basis data serta idempotensi. Dana ekstra yang benar-benar diterima tidak dihilangkan dan masuk kasus refund.', 'Lock kapasitas/tagihan; unique event, order_id, tagihan-periode; invariants ledger'),
 20:('Jarak garis lurus dihitung Haversine dari koordinat valid; jarak rute hanya bila layanan routing khusus ditambahkan.', 'Km satu desimal; label jarak garis lurus; fallback titik acuan'),
 24:('Perubahan status akun/kos/pemesanan/sewa, pembayaran, pencairan, deposit, moderasi dan pengaduan dicatat beserta pelaku, waktu, alasan serta versi.', 'Audit append-only; data rahasia tidak dicatat mentah'),
 25:('Event bisnis memasuki antrean notifikasi setelah commit; pengiriman eksternal dicatat, dicoba ulang dan dapat ditangani bila gagal.', 'Target enqueue <= 1 menit; latensi delivery mengikuti provider'),
 29:('Sewa, komisi, deposit, refund dan pencairan dicatat terpisah; entri koreksi tidak menimpa penerimaan sebelumnya.', 'Rupiah integer; pembulatan konsisten; ledger seimbang; payout berdasarkan bukti')
}
prd=ROOT/'PRD.md'
original=BASE/'referensi'/'PRD-sebelum.md'
if not original.exists(): shutil.copy2(prd,original)
text=prd.read_text()
text=text.replace('Kelompok 7 — Mohammad Rahman Afrialdi, Vito Hendriansyah, Adib Farhan Sihombing', 'Kelompok 6 — Rauf Hidayat, Muhammad Rahman Afrialdi, Meyky Ajmariadi, Vito Hendriansyah, Adib Farhan Sihombing')
text=text.replace('Draft v1 (lengkap)','Baseline rancangan revisi 2 — 11 Oktober 2026')
text=text.replace('Mendaftarkan dan mengelola kos, mengonfirmasi pemesanan dan pembayaran, serta melihat laporan','Mendaftarkan dan mengelola kos, menanggapi pemesanan, mengelola penghuni/deposit, serta melihat laporan; pembayaran dikonfirmasi server')
text=text.replace('| Sistem | Menjalankan proses otomatis seperti tagihan bulanan, pengingat, pembaruan status, dan perhitungan ketersediaan kamar |','| Proses internal (bukan aktor use case) | Penjadwal/worker membuat tagihan, pengingat, rekonsiliasi dan perhitungan ketersediaan di dalam batas PAPIKOS |')
for i,desc in FR.items():
    pat=rf'^(\| FR-{i:02} \| [^|]+ \| )[^|]*(\| [^|]+ \|)$'
    text=re.sub(pat,lambda m:m[1]+desc+' '+m[2],text,flags=re.M)
for i,(desc,metric) in NFR.items():
    pat=rf'^(\| NFR-{i:02} \| [^|]+ \| )[^|]*\| [^|]+ \|$'
    text=re.sub(pat,lambda m:m[1]+desc+' | '+metric+' |',text,flags=re.M)
marker='\n## 14. Baseline UML dan aturan transaksi revisi 2'
text=text.split(marker)[0]
text+=marker+'\n\nRancangan rinci dan aturan BR-01 s.d. BR-25 terdapat pada [laporan revisi](docs/revisi/LAPORAN_REVISI.md). Katalog UC-01 s.d. UC-20 menjadi acuan yang sama untuk use case, activity dan sequence. AUTO-01 s.d. AUTO-03 adalah proses internal pendukung; tidak dihitung sebagai aktor/use case baru. Seluruh 49 FR dan 29 NFR dipertahankan kodenya.\n\nIdentitas tim mengikuti isi laporan PDF: Kelompok 6, lima anggota. Nama berkas lama menyebut Kelompok 2 dan dokumen kebutuhan lama menyebut Kelompok 7; konflik metadata dicatat pada audit.\n\nTenggat konfirmasi/pembayaran, komisi, deposit dan ambang tunggakan merupakan parameter kebijakan yang disimpan sebagai snapshot. Angka demo 24 jam atau 5% bukan ketentuan final. Cakupan v1 menggunakan alokasi konservatif sejak pembayaran/hold hingga keluar; tidak menjanjikan pemesanan interval masa depan yang saling bergantian. Prorata dan auto-debit tidak aktif pada baseline. Integrasi produksi dan kode prototipe masih memerlukan implementasi backend.\n'
prd.write_text(text)

source=ROOT/'Kebutuhan_Fungsional_dan_Non-Fungsional_Marketplace_Kost_Revisi.docx'
backup=BASE/'referensi'/'Kebutuhan-sebelum.docx'
if not backup.exists(): shutil.copy2(source,backup)
doc=Document(str(backup))
for name,typ in [('Heading 1',WD_STYLE_TYPE.PARAGRAPH),('Table Grid',WD_STYLE_TYPE.TABLE)]:
    if name not in doc.styles: doc.styles.add_style(name,typ)
for p in doc.paragraphs:
    if p.text.strip()=='Kelompok 7': p.text='Kelompok 6'
    if 'Mohammad Rahman Afrialdi | Vito' in p.text:
        p.text='Rauf Hidayat | Muhammad Rahman Afrialdi | Meyky Ajmariadi | Vito Hendriansyah | Adib Farhan Sihombing'
for table in doc.tables:
    for row in table.rows:
        cells=row.cells
        if len(cells)<4: continue
        code=cells[0].text.strip()
        if re.fullmatch(r'FR-\d{2}',code):
            i=int(code[-2:])
            if i in FR: cells[2].text=FR[i]
        if re.fullmatch(r'NFR-\d{2}',code):
            i=int(code[-2:])
            if i in NFR: cells[2].text=NFR[i][0]; cells[3].text=NFR[i][1]
        if code=='Sistem': cells[0].text='Proses internal'; cells[1].text='Penjadwal/worker di dalam PAPIKOS; bukan aktor pada use case diagram.'
        if code=='Pemilik Kos' and 'mengonfirmasi' in cells[1].text:
            cells[1].text='Mengelola kos, menanggapi pemesanan, mengelola penghuni/deposit dan laporan; pembayaran dikonfirmasi server.'
doc.add_page_break()
doc.add_heading('Baseline konsistensi rancangan revisi 2',level=1)
doc.add_paragraph('Revisi 11 Oktober 2026. Kode 49 FR dan 29 NFR dipertahankan. Detail aturan bisnis, status, UML, RAT dan validasi terdapat pada paket docs/revisi. Identitas tim mengikuti isi laporan PDF Kelompok 6; konflik label Kelompok 2/7 dicatat pada audit.')
doc.add_paragraph('Sistem bukan aktor bagi dirinya sendiri. Proses penjadwalan/worker bersifat internal. Pembayaran awal tidak otomatis membuat hunian fisik aktif sebelum tanggal mulai. Persetujuan keluar tidak langsung membebaskan kamar. Tagihan bulanan berbeda dari percobaan pembayaran gateway.')
import json
cat=json.loads((BASE/'katalog-use-case.json').read_text())
t=doc.add_table(rows=1,cols=3);t.style='Table Grid'
for c,label in zip(t.rows[0].cells,['Use case','Tujuan','FR']): c.text=label
for c in cat:
    cells=t.add_row().cells
    for cell,value in zip(cells,[c['id'],c['title'],', '.join(f'FR-{i:02}' for i in c['fr'])]):cell.text=value
doc.save(str(source));doc.save(str(BASE/'hasil'/'KEBUTUHAN_REVISI.docx'))

design=ROOT/'DESIGN.md'
previous=BASE/'referensi'/'DESIGN-sebelum.md'
if not previous.exists():shutil.copy2(design,previous)
dt=design.read_text().split('\n## 13. Kesesuaian antarmuka dengan rancangan UML')[0]
dt+='''
## 13. Kesesuaian antarmuka dengan rancangan UML

Gunakan UC-01 s.d. UC-20 pada [laporan revisi](docs/revisi/LAPORAN_REVISI.md) sebagai acuan alur. Semua artefak diagram/laporan rancangan menggunakan latar putih, garis dan teks hitam, tanpa gradasi atau warna status. Palet UI di bagian 3 tetap merupakan spesifikasi prototipe aplikasi; perubahan ini mengatur tampilan diagram.

- Detail kos → ajukan pemesanan → menunggu konfirmasi. Tombol Bayar baru tersedia sesudah konfirmasi dan tagihan awal dibuat.
- Pembayaran: tagihan → token server → Snap → status server. Tombol simulasi prototipe tidak merupakan bukti webhook/integrasi nyata. Tutup Snap tidak sama dengan gagal atau batal.
- Pisahkan label pemesanan, tagihan, pembayaran, sewa terjadwal/aktif, pengajuan keluar dan pengembalian deposit.
- Persetujuan keluar menjadwalkan tanggal; tindakan keluar efektif dan keputusan/transfer deposit dipisahkan. Jangan membebaskan kamar hanya karena pengajuan disetujui.
- Sewa bulanan dibayar melalui invoice_id per periode; jangan selalu menggunakan totalInitialAmount. Pembayaran ulang tidak boleh menambah occupiedRooms.
- Notifikasi sukses pembayaran terpisah dari status pencairan pemilik. Tampilkan deposit titipan terpisah dari pendapatan.
- UI perlu keadaan kosong, validasi, akses ditolak, layanan timeout, proses tidak pasti, retry dan rekonsiliasi. Matriks layar dan gap prototipe dijelaskan dalam laporan.
'''
design.write_text(dt)
print('Synchronized PRD, DESIGN and requirements DOCX; originals preserved.')
