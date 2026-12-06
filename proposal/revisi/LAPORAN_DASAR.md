# PERANCANGAN SISTEM MARKETPLACE KOST TANJUNGPINANG

Revisi 2 · 11 Oktober 2026 · PAPIKOS

Kelompok 6

| Nama | NIM |
|---|---|
| Rauf Hidayat | 2401020057 |
| Muhammad Rahman Afrialdi | 2401020058 |
| Meyky Ajmariadi | 2401020070 |
| Vito Hendriansyah | 2401020084 |
| Adib Farhan Sihombing | 2401020090 |

Identitas di atas mengikuti isi laporan PDF yang tersedia. Nama berkas PDF menyebut Kelompok 2, sedangkan PRD dan dokumen kebutuhan sebelumnya menyebut Kelompok 7. Revisi menyelaraskan metadata kepada isi laporan; fakta konflik sumber dipertahankan dalam audit. Dokumen ini merupakan rancangan target, bukan pernyataan bahwa seluruh integrasi telah diimplementasikan pada prototipe.

## 1. Ringkasan rancangan

PAPIKOS mempertemukan pencari dan pemilik kos di Tanjungpinang. Layanan mencakup registrasi terverifikasi, pengelolaan dan verifikasi kos, pencarian, pengajuan serta konfirmasi pemesanan, pembayaran tagihan, pengelolaan masa sewa, laporan, ulasan dan pengaduan. Admin menjaga kelayakan data dan menangani kasus yang membutuhkan kewenangan platform.

Revisi memusatkan model pada tujuan pengguna. Dua puluh use case dibagi menjadi empat tampilan menurut domain, bukan menjadi dua puluh langkah teknis. Setiap UC mempunyai AD dan SD dengan ID yang sama. Proses otomatis dicantumkan sebagai AUTO-01 sampai AUTO-03, dengan pasangan AD/SD tersendiri, dan tidak menambah jumlah use case pengguna. Katalog, tabel kebutuhan, status, aturan bisnis, antarmuka dan relasi data memakai istilah yang sama.

Alur inti: pemilik mengajukan kos → admin memverifikasi → penyewa menemukan kos → penyewa mengajukan pemesanan → pemilik mengecek ulang kapasitas dan menerima → sistem menahan kapasitas serta membuat tagihan awal → penyewa membayar → server mengonfirmasi pembayaran → hold menjadi alokasi sewa → sewa aktif pada tanggal mulai → tagihan bulanan selama masa sewa → keluar efektif → penyelesaian deposit dan ulasan.

Seluruh diagram memakai latar putih, teks hitam dan garis hitam. Format SVG mempertahankan ketajaman ketika diperbesar; sumber PlantUML dapat diedit dan dirender ulang. RAT dibagi menurut domain dan menyediakan tampilan relasi keseluruhan. Atlas PDF memakai ukuran halaman mengikuti diagram agar label tetap terbaca.

## 2. Dasar analisis dan referensi

Sumber internal adalah PRD.md, DESIGN.md, dokumen Kebutuhan_Fungsional_dan_Non-Fungsional_Marketplace_Kost_Revisi.docx, laporan PDF lama, gambar/XML yang diberikan, serta kode prototipe React dan tangkapan layar lokal. Seluruh 49 kode FR dan 29 kode NFR dipertahankan. Koreksi memperjelas perilaku yang sebelumnya ambigu; penambahan aturan transaksi ditandai sebagai keputusan rancangan dalam bagian 5.

Video referensi berjudul “Estimasi Biaya Pengembangan Software - 1 Hour Online Training”, kanal BrainmaticsID, terbit 20 Februari 2024. Materi dipelajari melalui subtitle otomatis Indonesia yang berhasil diambil. Sekitar 01:19:07–01:20:04, pembahasan menghubungkan use case dengan fitur besar dan aktor. Sekitar 01:20:31–01:21:39, perpindahan antarfom dibedakan dari transaksi yang dipakai dalam estimasi usaha. Karena video berfokus pada estimasi pengembangan, materi tersebut dipakai untuk menentukan tingkat abstraksi, bukan sebagai sumber seluruh aturan notasi AD, SD dan RAT. Tidak ada klaim bahwa video mewajibkan jumlah AD sama dengan jumlah UC. Pemetaan satu pasangan AD/SD per UC adalah pilihan dokumentasi proyek ini. [Video referensi](https://www.youtube.com/watch?v=J_5rAwpuYWw).

Untuk aturan notasi, acuan formal adalah [OMG UML 2.5.1](https://www.omg.org/spec/UML/2.5.1/PDF). Use case menggambarkan perilaku bernilai bagi aktor di luar batas sistem. Aktivitas menjelaskan aliran kontrol; keputusan mempunyai kondisi yang membedakan cabang. Sequence menjelaskan pesan antarpartisipan dengan urutan dan fragmen kondisi. Jumlah diagram bukan ketentuan universal UML; keterlacakan dan ketepatan semantik menjadi dasar konsistensi.

Untuk pembayaran, [panduan integrasi Snap](https://docs.midtrans.com/docs/snap-snap-integration-guide) menjelaskan token dari backend, tampilan pembayaran, aksi pelanggan dan pembaruan status backend. [Panduan webhook](https://docs.midtrans.com/docs/https-notification-webhooks) menjadi acuan validasi dan idempotensi. [Siklus status transaksi](https://docs.midtrans.com/docs/transaction-status-cycle) menjadi acuan kondisi pending, sukses, terminal, refund dan reversal. [GET Status](https://docs.midtrans.com/reference/get-transaction-status), [Cancel](https://docs.midtrans.com/reference/cancel-transaction) dan [Expire](https://docs.midtrans.com/reference/expire-transaction) dipakai dalam rancangan rekonsiliasi. Aturan kapasitas kamar, tagihan, deposit dan penanganan kasus merupakan keputusan bisnis PAPIKOS, bukan aturan yang diklaim berasal dari Midtrans.

## 3. Batas sistem dan aktor

| Aktor | Tujuan dan batas kewenangan |
|---|---|
| Pengunjung | Registrasi, pencarian/detail publik; reset sandi tanpa sesi. Tidak mengajukan atau membayar pemesanan. |
| Penyewa | Mengelola akun sendiri, mengajukan/membatalkan pemesanan sendiri, membayar tagihan sendiri, mengajukan keluar, melihat riwayat/notifikasi, ulasan dan pengaduan terkait. |
| Pemilik Kos | Mengelola kosnya sendiri, menanggapi pemesanan, mengelola penghuni dan deposit serta melihat laporan. Tidak mengonfirmasi pembayaran digital secara manual. |
| Admin | Mengelola akun, memverifikasi kos, memoderasi ulasan, menangani pengaduan dan melihat statistik. Tidak mendaftar sebagai admin melalui formulir publik. |
| Layanan Identitas | Membantu verifikasi identitas; produksi hanya memakai akses resmi. Mode uji diberi label dan tidak diklaim sebagai verifikasi pemerintah nyata. |
| Gateway OTP / Email | Mengirim bukti verifikasi atau tautan reset; tidak mengaktifkan akun tanpa validasi aplikasi. |
| Midtrans | Menangani pembayaran pelanggan dan menyediakan status; bukan pembuat keputusan ketersediaan kos. |
| Layanan Peta / Penyimpanan Media | Menyajikan peta atau menyimpan media; bukan aktor yang mengambil keputusan bisnis. |

Sistem PAPIKOS berada di dalam batas use case. Penjadwal, worker, controller, database dan penyimpanan lokal bukan aktor eksternal bagi sistem yang sama. Pada SD, unsur tersebut dapat menjadi partisipan internal. Pada AD, lane menunjukkan penanggung jawab aktivitas; lane Sistem tetap sah walaupun Sistem tidak menjadi aktor pada UCD.

UC-04 dan UC-16 menggabungkan beberapa variasi operasi dalam satu tujuan pengelolaan akun/informasi. Cabangnya dijelaskan dalam AD/SD dan spesifikasi, bukan diperlihatkan sebagai rangkaian wajib. UC-13 dan UC-14 dipisah karena penyewa mengajukan keluar, sedangkan pemilik mengambil keputusan dan menyelesaikan hunian/deposit. UC-06 dan UC-07 dipisah karena pemilik mengelola data, admin memverifikasi.

Login merupakan prasyarat operasi terlindungi. Hubungan include tidak dipakai untuk memaksakan login berulang di setiap tujuan. Reset sandi dan pembatalan bukan perluasan dari proses registrasi/pengajuan yang selalu berjalan. Rancangan tidak memakai include/extend ketika hubungan tersebut tidak diperlukan. Layanan notifikasi latar belakang adalah konsekuensi transaksi; tujuan pengguna adalah melihat notifikasi.

## 4. Hasil audit dan koreksi

| ID | Temuan pada sumber lama | Dampak | Koreksi rancangan |
|---|---|---|---|
| A-01 | Sistem internal digambar sebagai aktor use case | Batas sistem kabur | Aktor hanya pihak luar; otomasi sebagai AUTO |
| A-02 | Use case memuat detail teknis dan relasi yang tidak jelas | Tujuan pengguna sulit dibaca | Katalog 20 tujuan dalam empat domain |
| A-03 | Hanya lima AD untuk use case yang lebih banyak | Cakupan alur tidak lengkap | Satu pasangan AD/SD per UC; matriks 49 FR |
| A-04 | Registrasi, login, logout digabung dalam satu SD | Skenario tidak terpisah | UC-01, UC-02, UC-03 dengan kontrak tersendiri |
| A-05 | Cabang alt persetujuan dan penolakan ditempatkan sebagai urutan | Seolah keduanya terjadi | Fragmen alt/switch bercabang dan terminal jelas |
| A-06 | Data tidak lengkap/reject/approval memakai panah bertumpuk | Tujuan cabang ambigu | Guard dan hasil setiap cabang eksplisit |
| A-07 | Pembayaran dilakukan sebelum transaksi dibuat | Urutan integrasi salah | Validasi tagihan → token backend → Snap → status server |
| A-08 | Midtrans memproses pembayaran lagi sesudah status sukses | Efek pembayaran ganda | Tidak ada proses bayar kedua setelah webhook |
| A-09 | Pembayaran hanya berhasil/gagal | Pending dan hasil ambigu hilang | Status attempt dan rekonsiliasi dipisah |
| A-10 | Callback browser dianggap bukti sukses | Pelunasan dapat dipalsukan | Otoritas status di server |
| A-11 | Webhook tidak diaudit untuk duplikat/urutan terbalik | Ledger, kuitansi atau hunian berulang | Deduplikasi event, lock tagihan dan query status |
| A-12 | Cek kamar hanya saat pengajuan | Persetujuan serentak overbooking | Lock dan cek ulang saat konfirmasi |
| A-13 | Hold tidak dikurangi dari kapasitas | Kamar yang ditahan dijual lagi | View stok = total − alokasi − hold |
| A-14 | Waktu habis langsung melepaskan hold | Pembayaran terlambat dapat bentrok | Tutup/reconcile gateway sebelum release |
| A-15 | Tidak ada handling sukses setelah release | Alokasi ganda atau dana hilang | Catat penerimaan; kasus refund; tanpa alokasi baru |
| A-16 | Tagihan dan transaksi pembayaran satu entitas | Retry/periode tidak bisa dibedakan | Tagihan 1:N attempt; event dan kuitansi tersendiri |
| A-17 | Pembayaran awal langsung disebut penghuni aktif | Hunian sebelum tanggal mulai | Sewa terjadwal lalu aktif; alokasi dihitung sekali |
| A-18 | Bayar bulanan memakai total awal | Deposit ditagih berulang | Invoice_id per periode; deposit hanya awal |
| A-19 | Tagihan bulanan otomatis disamakan transaksi gateway/auto-debit | Transaksi tak diminta | Scheduler buat tagihan; checkout memulai gateway |
| A-20 | Keluar disetujui langsung membebaskan kamar | Hunian yang masih ada terjual lagi | Release setelah tanggal efektif dan keluar fisik |
| A-21 | Keputusan deposit disamakan transfer selesai | Informasi keuangan salah | Menunggu_transfer dan bukti hasil terpisah |
| A-22 | Settlement disamakan payout pemilik | Laporan dana menyesatkan | Ledger hak dana dan pencairan terpisah |
| A-23 | Deposit dan komisi dicampur dengan pendapatan | Salah laporan/potongan | Deposit titipan; komisi hanya sewa |
| A-24 | Hapus kos menghilangkan konteks transaksi | FK dan audit rusak | Arsip logis; blok proses berjalan |
| A-25 | Ulasan tidak unik dan rating tidak diperbarui setelah moderasi | Reputasi tidak akurat | Unique sewa; hanya ulasan terlihat |
| A-26 | Pengaduan tanpa verifikasi pihak transaksi | Akses bukti pribadi bocor | Pengaju wajib pihak terkait; bukti privat |
| A-27 | Email gagal dapat dianggap kegagalan transaksi | Efek bisnis tidak konsisten | Outbox setelah commit; retry kanal terpisah |
| A-28 | RAT memakai panah biasa tanpa kardinalitas | Makna 1:N tidak terlihat | PK/FK, optionalitas dan crow's foot |
| A-29 | Kelompok 2/6/7 berbeda antarsumber | Identitas laporan tidak konsisten | Isi laporan PDF menjadi baseline metadata |
| A-30 | Prototype UI dianggap backend produksi | Klaim kemampuan tidak teruji | Pisahkan target desain dan bukti implementasi |

Audit ini memperbaiki hubungan dalam rancangan. Pemeriksaan struktural dan skenario tidak membuktikan bahwa tidak ada kemungkinan kesalahan di implementasi produksi. Bagian 11 mencatat celah prototipe yang masih perlu dikerjakan.

## 5. Aturan bisnis yang menjadi acuan seluruh model

| Aturan | Ketentuan |
|---|---|
| BR-01 | Akun publik hanya Penyewa/Pemilik; email, HP dan identitas unik. Identitas dan OTP valid sebelum aktif. Status identitas uji tidak diklaim validasi produksi. |
| BR-02 | Akses berdasarkan peran, pemilik objek dan status aktif. Admin terakhir terlindungi. Akun nonaktif tidak menghapus kewajiban; admin menangani kasus berjalan. |
| BR-03 | Kos publik harus terverifikasi, terlihat dan tidak diarsipkan. Perubahan material membutuhkan peninjauan ulang; nonaktif tidak memutus layanan penghuni. |
| BR-04 | Koordinat valid wajib dikonfirmasi; peta dan geocoding boleh gagal. Jarak baseline adalah garis lurus, bukan estimasi perjalanan. |
| BR-05 | Kapasitas tersedia = total − sewa terjadwal/aktif − hold ditahan/direkonsiliasi. Angka tidak boleh negatif; kapasitas baru tidak boleh di bawah alokasi + hold. |
| BR-06 | Pengajuan belum menahan kapasitas; ketersediaan saat itu bukan jaminan penerimaan. Snapshot harga/deposit/kebijakan disimpan. |
| BR-07 | Penerimaan lock kapasitas dan membuat hold, tagihan awal, status serta outbox dalam satu commit. Maksimum satu konfirmasi untuk kapasitas terakhir. |
| BR-08 | Tenggat konfirmasi dan pembayaran berupa parameter kebijakan, disimpan pada objek. Tidak menyatakan 24 jam sebagai ketetapan final. |
| BR-09 | Tagihan berbeda dari attempt gateway. Satu attempt berjalan per tagihan; order_id dan request key unik. Timeout tidak boleh menciptakan retry pembayaran ambigu. |
| BR-10 | Nominal checkout berasal dari server. Awal = sewa pertama + deposit; bulanan = sewa periode tersebut. Bunga/denda/prorata tidak ditambahkan tanpa kebijakan eksplisit. |
| BR-11 | Status server menentukan pelunasan. Validasi signature, order_id dan nominal; lock tagihan; kuitansi dan ledger tidak diterbitkan dua kali. Dana pembayaran ekstra dicatat dan ditangani sebagai refund. |
| BR-12 | Pending, penutupan popup, callback tampilan dan timeout bukan bukti tagihan lunas/batal. Rekonsiliasi memperlakukan status ambigu sebagai perlu pemeriksaan. |
| BR-13 | Pembatalan/kedaluwarsa dengan attempt aktif melewati proses blok checkout dan penutupan gateway. Hold tetap sampai status dipastikan. GET Status 404 setelah token dibuat belum selalu berarti gateway aman dilepas. |
| BR-14 | Pembayaran awal sukses mengubah hold menjadi alokasi; sewa terjadwal sampai tanggal mulai. Pembayaran bulanan melunasi invoice tanpa membuat hunian baru. |
| BR-15 | Baseline kapasitas konservatif: reservasi/alokasi langsung memakan kapasitas hingga akhir. Pemesanan interval masa depan yang saling bergantian belum dijanjikan; pengembangan itu membutuhkan kalender kapasitas dan aturan overlap. |
| BR-16 | Scheduler idempoten membuat tagihan unik per periode. Tanggal siklus yang melampaui akhir bulan memakai hari terakhir bulan tersebut. Zona tampilan Asia/Jakarta; waktu kejadian tersimpan UTC. Tidak ada auto-debit. |
| BR-17 | Pengajuan keluar minimal H-30 kalender atau pengecualian pemilik tertulis. Persetujuan hanya menjadwalkan akhir; penolakan mempertahankan sewa. |
| BR-18 | Sewa selesai dan kapasitas dilepas setelah tanggal efektif serta keluar fisik. Tagihan periode sesudah akhir tidak dibuat; tunggakan dan tagihan sebelumnya tidak hilang. Baseline tanpa prorata; kebijakan baru memerlukan revisi yang disetujui. |
| BR-19 | Tunggakan diturunkan dari due_at dan belum_lunas, bukan status sewa tunggal. Pemutusan memenuhi ambang kebijakan, alasan dan jadwal; tidak menganggap penghuni langsung pergi. |
| BR-20 | Deposit kembali + potongan = deposit diterima; semua nominal nonnegatif. Potongan wajib alasan. Keputusan dan transfer dibedakan; gagal transfer tetap kewajiban. Tanpa deposit, proses dilewati; pengembalian nol setelah potongan sah dicatat selesai_tanpa_transfer. |
| BR-21 | Komisi = pembulatan half-up rupiah dari sewa × basis poin / 10000; deposit tidak dikenai komisi. Snapshot persentase menjaga transaksi lama tetap konsisten. Buku besar penerimaan seimbang, koreksi memakai entri baru. |
| BR-22 | Payout pemilik bukan otomatis konsekuensi settlement. Operator mencatat proses dan bukti pencairan; belum ada klaim integrasi disbursement. Dana deposit dicatat sebagai titipan, bukan pendapatan sewa. |
| BR-23 | Satu ulasan per sewa selesai. Rating 1–5; jumlah dan rerata hanya ulasan terlihat. Moderasi menyimpan alasan dan tidak menghilangkan audit. |
| BR-24 | Pengaduan hanya pihak transaksi; bukti privat; keputusan beralasan dan versi diperiksa. Refund gateway, pengembalian deposit dan penyelesaian pengaduan merupakan proses berbeda. |
| BR-25 | Event bisnis dan outbox disimpan satu transaksi; notifikasi setelah commit. Unique penerima/event mencegah ganda di aplikasi. Pengiriman kanal dapat minimal sekali; tepat sekali di provider tidak dijanjikan tanpa dukungan provider. |

Parameter final yang belum diberikan—tarif komisi, jumlah deposit, batas konfirmasi, batas bayar, ambang tunggakan, batas retry dan kebijakan potongan—dibuat dapat dikonfigurasi. Angka 5% dan 24 jam pada prototipe adalah contoh, bukan keputusan baru. Semua perubahan parameter memiliki versi dan berlaku terhadap snapshot baru. Usulan teknis hari terakhir bulan dan pembulatan half-up dicatat agar pengujian dapat deterministik.

## 6. Model status dan transisi

| Objek | Status | Transisi penting / kondisi |
|---|---|---|
| Akun | tertunda, aktif, nonaktif | Tertunda → aktif setelah identitas+OTP; admin aktif ↔ nonaktif; nonaktif mencabut sesi. |
| Verifikasi kos | draft, menunggu, terverifikasi, ditolak | Draft/revisi → menunggu → terverifikasi/ditolak; visibilitas dan arsip terpisah. |
| Pemesanan | menunggu_konfirmasi, dikonfirmasi, pembatalan_diproses, ditolak, dibatalkan, kedaluwarsa, terbayar | Menunggu → dikonfirmasi dengan hold+tagihan; dikonfirmasi → terbayar setelah pelunasan awal; batal hanya sebelum sukses. |
| Hold | ditahan, direkonsiliasi, dikonversi, dilepas | Ditahan/direkonsiliasi memakan kapasitas; dikonversi membentuk satu alokasi; dilepas setelah kepastian unpaid. |
| Sewa | terjadwal, aktif, selesai | Terjadwal → aktif pada tanggal mulai; aktif → selesai setelah akhir efektif+keluar fisik. Tunggakan dan pengajuan keluar terpisah. |
| Tagihan | belum_lunas, lunas, ditutup, dipersengketakan | Attempt gagal tidak otomatis menutup tagihan bulanan. Refund/reversal memberi status sengketa/koreksi sesuai jenis kasus dan utang baru yang benar. |
| Attempt | dibuat, tidak_pasti, pending, settlement, capture, deny, cancel, expire, failure, refund, partial_refund, chargeback, partial_chargeback | Dibuat mendahului gateway; tidak_pasti memerlukan rekonsiliasi; hanya sukses sah melunasi; koreksi tidak menghapus penerimaan sebelumnya. |
| Pengajuan keluar | menunggu, disetujui, ditolak, ditarik | Disetujui menyimpan tanggal efektif; kamar belum dilepas. |
| Deposit kembali | menunggu_transfer, diproses, berhasil, gagal, selesai_tanpa_transfer | Nominal positif: keputusan → menunggu_transfer; bukti transfer → berhasil. Nominal kembali nol: selesai_tanpa_transfer dengan alasan faktual. |
| Pencairan | menunggu, diproses, berhasil, gagal | Memerlukan operator/provider serta bukti aktual, terpisah dari payment gateway. |
| Pengaduan | diproses, selesai, ditolak | Klarifikasi belum cukup tetap diproses; hasil/penolakan beralasan. |

Pembayaran yang sudah sukses tidak boleh turun ke pending hanya karena event terlambat. Koreksi yang benar-benar terkonfirmasi, seperti refund/reversal, tetap boleh terjadi dan dicatat. Payment after release, dana ganda dan reversal membuka kasus keuangan. Sewa yang sudah dihuni tidak dibebaskan otomatis akibat koreksi pembayaran; penanganan tunggakan/keluar memakai prosedur tersendiri.

## 7. Kontrak pemesanan dan pembayaran

### 7.1 Pengajuan dan konfirmasi

Penyewa membuka detail yang masih tersedia lalu mengirim tipe kamar dan tanggal. Server memeriksa akun, listing, tanggal dan kapasitas. Pemesanan menunggu tidak merupakan hold. Pemilik membaca pengajuan, lalu penerimaan mengunci tipe kamar dan menghitung ulang kapasitas. Jika kapasitas tidak ada, konfirmasi ditolak. Jika ada, satu transaksi menyimpan hold, tagihan pertama dengan rincian sewa/deposit, tenggat bayar, status dikonfirmasi dan event notifikasi. Harga atau kapasitas dari browser tidak digunakan sebagai kebenaran server.

### 7.2 Checkout dan konfirmasi gateway

Checkout dimulai dari invoice_id. Server memeriksa kepemilikan, nominal dan status, menggunakan attempt berjalan bila ada, atau menyimpan order_id baru sebelum meminta token. Snap ditampilkan kepada penyewa untuk memilih metode. Callback frontend hanya memperbarui tampilan sementara; UI membaca hasil server. ServerKey berada di backend. Alur ini mengikuti [panduan Snap](https://docs.midtrans.com/docs/snap-snap-integration-guide).

Webhook diperiksa sebelum menulis efek bisnis: signature SHA512(order_id + status_code + gross_amount + ServerKey), pasangan order/attempt, serta nominal tagihan. Deduplikasi, lock dan penyimpanan event menghindari efek berulang; event yang meragukan/tidak berurutan direkonsiliasi. Respons berhasil dikirim setelah penerimaan persisten; pekerjaan pesan berjalan kemudian. [Panduan webhook Midtrans](https://docs.midtrans.com/docs/https-notification-webhooks).

VA/QRIS/e-wallet menjadi metode baseline. Settlement berarti sukses; capture hanya relevan jika kartu diaktifkan dan kondisi fraud menerima. Pending belum lunas. Deny, failure, expire dan cancel menjadi hasil terminal attempt. Refund/chargeback dan reversal memerlukan koreksi. Snap yang belum dipilih metodenya dapat belum ditemukan oleh GET Status; 404 tidak boleh disamakan dengan gagal pasti. [Siklus status Midtrans](https://docs.midtrans.com/docs/transaction-status-cycle).

### 7.3 Pelunasan dan efek bisnis

Satu commit pelunasan menghasilkan ledger, kuitansi dan outbox. Tagihan awal mengonversi hold menjadi alokasi serta membentuk sewa terjadwal/aktif sesuai tanggal; invoice bulanan hanya melunasi periode. Dua event sukses untuk tagihan yang sama tidak menghasilkan dua kuitansi atau hunian. Bila dana ekstra benar-benar masuk, penerimaan ekstra dicatat dalam kasus refund. Keberhasilan setelah hold dilepas tidak mengambil kamar yang kini sudah dialokasikan untuk pihak lain.

### 7.4 Pembatalan, kedaluwarsa dan kondisi tidak pasti

Pembatalan terlebih dahulu mengunci objek, memblokir checkout baru dan masuk pembatalan_diproses. Jika gateway attempt ada, server memeriksa/menutup sesuai status. Tidak ada transaksi database yang dibiarkan terbuka sepanjang panggilan jaringan: perubahan sementara dipersistenkan, hasil jaringan kemudian diaplikasikan pada transaksi baru dengan pemeriksaan versi. Gateway sukses bersamaan menang atas pembatalan. Timeout/hasil ambigu tetap mempertahankan kapasitas dalam direkonsiliasi dan mengantre pemeriksaan. Hanya kepastian tidak dibayar memungkinkan penutupan tagihan dan pelepasan hold. [Cancel](https://docs.midtrans.com/reference/cancel-transaction) dan [Expire](https://docs.midtrans.com/reference/expire-transaction) digunakan sesuai status dan dukungan metode.

Pembayaran terlambat tidak diselesaikan dengan mengubah data menjadi seolah-olah tidak ada dana. Kasus mencatat nominal, attempt, alasan, keputusan, reference, hasil dan audit. Refund ditinjau oleh operator/admin yang berwenang; kemampuan refund bergantung metode dan fasilitas akun merchant. Keputusan belum sama dengan berhasil transfer.

### 7.5 Contoh rekonsiliasi keuangan

Contoh rancangan menggunakan sewa Rp1.000.000, deposit Rp500.000 dan komisi ilustratif 5%. Tagihan awal Rp1.500.000, komisi sewa Rp50.000, hak sewa pemilik Rp950.000 dan titipan deposit Rp500.000. Ledger mencatat debit kas gateway Rp1.500.000 dan kredit tiga akun tersebut yang jumlahnya sama. Pembayaran bulan berikutnya Rp1.000.000 tanpa deposit baru. Pencairan Rp950.000 baru berstatus berhasil setelah bukti faktual. Besaran 5% hanya ilustrasi hitung; konfigurasi final mengikuti keputusan proyek.

## 8. RAT dan integritas data

Pemesanan, sewa, tagihan, attempt dan event berbeda objek dengan siklus hidup berbeda. Pengguna 1:N kos dan pemesanan; kos 1:N tipe/foto; tipe kamar 1:N pemesanan. Pemesanan 1:0..1 hold dan sewa; pemesanan 1:N tagihan. Tagihan 1:N rincian serta attempt dan 1:0..1 kuitansi. Attempt 1:N event/ledger/kasus keuangan. Sewa 1:N pengajuan keluar, 1:0..1 deposit dan ulasan. Pengaduan mengacu pemesanan dan pengaju, dengan banyak bukti dan tindak lanjut. Notifikasi mengacu penerima, dengan pengiriman terpisah tiap kanal.

Model fisik referensi terdiri atas 29 tabel agar detail internal tidak dipindahkan ke use case. Lima RAT mencakup relasi keseluruhan dan empat tampilan domain. Entitas yang muncul di beberapa tampilan adalah tabel yang sama, bukan duplikasi tabel. Outbox menggunakan referensi event generik; audit mengizinkan pelaku null untuk job internal. Rincian PK/FK, nullable, indeks unik dan tipe diberikan pada kamus data serta schema.sql.

Rupiah menggunakan integer; penggunaan float untuk nominal tidak dibenarkan. NIK mentah tidak menjadi primary key: gunakan ciphertext untuk penyimpanan dan HMAC yang berkunci server untuk lookup unik. Hash sandi menggunakan algoritme password hashing; OTP/reset disimpan sebagai hash dengan tenggat dan konsumsi sekali pakai. Referensi bukti privat tidak berupa URL publik permanen. Koordinat terpisah sebagai lat/lng dengan batas valid.

Constraint yang dimodelkan mencakup FK, keunikan email/HP/NIK lookup, order_id, satu attempt berjalan, satu tagihan per periode, satu kuitansi per tagihan, satu sewa/hold per pemesanan, rating 1–5 dan nominal nonnegatif. Aturan lintastabel—jumlah rincian = nominal tagihan, kapasitas tidak negatif, penerima/role valid, deposit kembali+potongan = deposit diterima, ledger seimbang dan eligibility ulasan—memerlukan validasi layanan/transaksi; schema referensi tidak diklaim sudah menegakkan seluruhnya sendirian.

## 9. Kebutuhan non-fungsional dan rancangan pengendali

Target pada dokumen kebutuhan tetap merupakan target yang harus diukur pada implementasi. Prototipe belum menjadi bukti capaian. Matriks berikut menghubungkan seluruh NFR dengan pengendali dan bukti penerimaan yang direncanakan.

| NFR | Pengendali dan bukti yang diperlukan |
|---|---|
| 01–02 | Query terindeks, paginasi, media teroptimasi; uji muat halaman/pencarian serta 100 pengguna sesuai kondisi pengujian terdokumentasi. |
| 03–04 | Password hash; HTTPS; inspeksi database tidak berisi sandi mentah dan komunikasi terenkripsi. |
| 05–07 | Peran+kepemilikan pada server; perlindungan injeksi/XSS/CSRF; sesi idle 30 menit dan pencabutan teruji. |
| 08 | Data instrumen pembayaran ditangani gateway; periksa bahwa aplikasi menyimpan reference, bukan data kartu. |
| 09–10 | Pembatasan akses PII/bukti, enkripsi identitas dan HMAC lookup; audit akses serta retensi sesuai kebijakan proyek. |
| 11–12 | ServerKey/secret di server; webhook palsu dan nominal salah ditolak. ClientKey publik diperlakukan berbeda dari ServerKey. |
| 13 | Fault injection timeout/5xx; state tidak_pasti/direkonsiliasi; tidak ada konfirmasi palsu atau pemesanan ulang ambigu. |
| 14–15 | Target availability 99%/bulan; backup harian dan latihan restore. RPO/RTO final perlu disepakati, tidak diklaim terukur. |
| 16 | Transaksi, lock, idempotency, unique keys; uji konkurensi kapasitas terakhir, webhook ulang dan pembatalan bersamaan. |
| 17–19 | Usability maksimal lima interaksi pengajuan inti setelah memilih kos, tidak menghitung login/verifikasi/pembayaran eksternal; responsif ≥360px dan peramban modern. |
| 20 | Haversine satu desimal; koordinat valid, titik identik menghasilkan 0; label tidak mengklaim jarak rute. |
| 21 | Validasi server; JPG/PNG ≤2MB, maksimal 10 foto; bukti privat mengikuti whitelist/limit kebijakan. |
| 22–23 | Modul dipisah berdasarkan domain; indeks/normalisasi; sumber model dan generator terdokumentasi. |
| 24 | Audit pelaku, waktu, aksi, objek dan alasan; append-only di produksi, rahasia tidak bocor dalam log. |
| 25 | Outbox setelah commit; target enqueue ≤1 menit; retry/dead letter dan metrik delivery provider terpisah. |
| 26 | Pembatasan lima kegagalan/15 menit sesuai kebutuhan, anti-bot dan pembatasan OTP/reset; uji tidak membuka akun terkunci. |
| 27 | Fokus keyboard, teks alternatif, label field dan pesan error; uji aksesibilitas alur inti. |
| 28 | Mode uji identitas dapat dikonfigurasi; lingkungan/uji diberi label; produksi tidak mengubah timeout menjadi terverifikasi. |
| 29 | Rupiah integer, snapshot rate, ledger seimbang, bukti payout/deposit dan koreksi yang terlacak. |

## 10. Hubungan dengan antarmuka

Tampilan menjadi boundary pada SD; perpindahan modal/halaman bukan use case baru. Tabel berikut menjelaskan pemetaan layar dan perilaku target. Tangkapan layar yang ada merupakan bukti prototipe sebelumnya; tampilan itu belum membuktikan backend, webhook atau integritas transaksi.

| UC | Layar yang tersedia / target | Perilaku yang harus diselaraskan |
|---|---|---|
| 01 | Modal register dan OTP | Tertunda saat identitas/OTP gagal; tidak login otomatis sebelum valid. |
| 02–03 | Modal login dan tombol logout | Verifikasi sandi nyata dan status akun; cabut sesi server. |
| 04 | Profile/ForgotPassword | Pisahkan profil, ganti sandi, reset; verifikasi kontak baru dan token sekali pakai. |
| 05 | Admin pengguna | Alasan perubahan, perlindungan admin terakhir, audit dan pencabutan sesi. |
| 06 | Pemilik kos/KosForm | Validasi kepemilikan, foto, kapasitas; perubahan material masuk peninjauan. |
| 07 | Admin verifikasi | Tinjau versi; penolakan wajib alasan; tampilkan hasil kepada pemilik. |
| 08 | Beranda, pencarian, detail | Kos publik sah; kosong/geolokasi ditolak/peta gagal; rating terlihat dan label jarak. |
| 09 | BookingModal, penyewa pemesanan | Pengajuan menunggu belum memiliki instruksi pembayaran; request ulang idempoten. |
| 10 | Pemilik pemesanan | Konfirmasi memvalidasi kapasitas terakhir; tampilkan konflik ketika stok habis. |
| 11 | Penyewa pemesanan | Konfirmasi batal; bedakan diproses/final; sukses pembayaran dapat menolak batal. |
| 12 | Tagihan, MidtransModal, ReceiptModal | Invoice per periode, token backend/Snap, pending dan server status; deposit tidak dibayar ulang. |
| 13 | MoveOutModal | Ajukan tanggal/pengecualian; tidak mengubah kamar menjadi tersedia. |
| 14 | Pemilik penghuni/MoveOutRefundModal | Tindakan terpisah: persetujuan, keluar efektif, keputusan deposit, bukti transfer. |
| 15 | Pusat notifikasi | Hanya penerima; baca/unread dan akses tautan diverifikasi. |
| 16 | Riwayat, pemilik laporan/transaksi, admin statistik | Lingkup peran; ledger bersih/deposit/payout; ekspor aman dengan filter yang sama. |
| 17–18 | ReviewModal dan admin ulasan | Sewa selesai, ulasan unik; moderasi memperbarui rerata. |
| 19–20 | DisputeModal, penyewa pengaduan, admin sengketa | Pihak transaksi, bukti privat, klarifikasi, hasil/alasan; refund bukan otomatis selesai. |

## 11. Status implementasi dan batas validasi

Inspeksi src/context/AppContext.jsx menunjukkan login mencari identifier tanpa memverifikasi parameter password. Data demo disimpan di localStorage dan perpindahan peran tersedia melalui simulator. processPayment melakukan simulasi sukses, memakai total awal, menambah occupiedRooms, dan tidak menerima HTTP webhook server. respondBooking memperbarui status tetapi tidak menerapkan lock kapasitas/hold database nyata. Fungsi keluar/deposit langsung menggabungkan akhir sewa dan keputusan pengembalian; sebagian fungsi belum memeriksa pemilik objek pada lapisan layanan.

src/components/booking/MidtransModal.jsx membuat nomor VA/QR ilustratif dan menjalankan simulasi pembayaran melalui timer. Istilah webhook atau keamanan pada tampilan tersebut tidak membuktikan integrasi gateway. RAT dan layanan server pada SD adalah rancangan target. Revisi dokumentasi ini tidak mengubah kode aplikasi atau mengklaim bug implementasi tersebut telah diperbaiki.

Validasi paket meliputi parsing seluruh sumber PlantUML, render tanpa galat sintaks, pasangan 20 UC/AD/SD, cakupan 49 FR dan 29 NFR, kesesuaian nama tabel pada katalog/schema, constraint relasi, uji skenario referensi transaksi, serta inspeksi visual. Uji referensi menunjukkan keputusan rancangan dapat dijalankan pada model terbatas; bukan uji penetrasi, uji beban atau pengujian Midtrans sandbox terhadap aplikasi nyata. Daftar hasil terperinci tersedia pada hasil/VALIDASI.json.

## 12. Susunan artefak dan pengembangan berikutnya

Laporan revisi ini menggantikan penjelasan model lama. Dokumen kebutuhan dan PRD/DESIGN telah diselaraskan; baseline sebelumnya disimpan sebagai referensi. Atlas berisi semua UCD, RAT, AD dan SD hitam putih. File PlantUML merupakan sumber yang dapat diedit; SVG/PNG/PDF merupakan hasil render. File drawio menyediakan objek vektor yang dapat diedit sebagai hasil konversi visual; relasi sumber/target semantik tetap dikelola dalam PlantUML.

Implementasi berikutnya menggunakan layanan backend, database transaksional dan integrasi sandbox nyata; kemudian menguji konkurensi, fault injection, akses objek, rekonsiliasi, ledger dan status antarmuka. Finalisasi parameter kebijakan dilakukan sebelum produksi. Bukti integrasi Dukcapil/peta/payout, pengukuran NFR dan persetujuan kebijakan bisnis tetap menjadi pekerjaan implementasi, bukan diasumsikan sudah selesai oleh gambar diagram.

## 13. Katalog use case dan keterlacakan

Bagian berikut dihasilkan dari katalog yang juga menghasilkan AD/SD. Sebuah FR boleh muncul pada beberapa UC karena perilaku bersama; hal itu bukan duplikasi kebutuhan. Tiap UC menyebut prasyarat, hasil, variasi/gagal dan tabel yang dipakai. Semua AD/SD tertaut dengan ID yang sama.
