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

| ID | Tujuan | Aktor | Kebutuhan | Activity | Sequence |
|---|---|---|---|---|---|
| UC-01 | Daftar akun | Pengunjung | FR-01, FR-02, FR-03 | AD-UC-01 | SD-UC-01 |
| UC-02 | Masuk akun | Penyewa, Pemilik Kos, Admin | FR-04 | AD-UC-02 | SD-UC-02 |
| UC-03 | Keluar akun | Penyewa, Pemilik Kos, Admin | FR-05 | AD-UC-03 | SD-UC-03 |
| UC-04 | Kelola profil dan kata sandi | Penyewa, Pemilik Kos, Admin, Pengunjung | FR-06 | AD-UC-04 | SD-UC-04 |
| UC-05 | Kelola pengguna | Admin | FR-07 | AD-UC-05 | SD-UC-05 |
| UC-06 | Kelola kos | Pemilik Kos | FR-08, FR-09, FR-10, FR-11, FR-12, FR-13 | AD-UC-06 | SD-UC-06 |
| UC-07 | Verifikasi kos | Admin | FR-14 | AD-UC-07 | SD-UC-07 |
| UC-08 | Cari dan lihat kos | Pengunjung, Penyewa | FR-15, FR-16, FR-17, FR-18, FR-19, FR-46 | AD-UC-08 | SD-UC-08 |
| UC-09 | Ajukan pemesanan | Penyewa | FR-20, FR-22, FR-35 | AD-UC-09 | SD-UC-09 |
| UC-10 | Tanggapi pemesanan | Pemilik Kos | FR-21, FR-22, FR-24, FR-25, FR-35 | AD-UC-10 | SD-UC-10 |
| UC-11 | Batalkan pemesanan | Penyewa | FR-23, FR-24, FR-22 | AD-UC-11 | SD-UC-11 |
| UC-12 | Bayar tagihan | Penyewa | FR-26, FR-27, FR-28, FR-29, FR-30, FR-31, FR-37 | AD-UC-12 | SD-UC-12 |
| UC-13 | Ajukan keluar kos | Penyewa | FR-32, FR-38 | AD-UC-13 | SD-UC-13 |
| UC-14 | Kelola penghuni dan deposit | Pemilik Kos | FR-13, FR-32, FR-33, FR-34, FR-38 | AD-UC-14 | SD-UC-14 |
| UC-15 | Lihat notifikasi | Penyewa, Pemilik Kos, Admin | FR-35, FR-36, FR-37, FR-38, FR-39 | AD-UC-15 | SD-UC-15 |
| UC-16 | Lihat riwayat dan laporan | Penyewa, Pemilik Kos, Admin | FR-40, FR-41, FR-42, FR-43, FR-44, FR-31 | AD-UC-16 | SD-UC-16 |
| UC-17 | Beri ulasan | Penyewa | FR-45, FR-46 | AD-UC-17 | SD-UC-17 |
| UC-18 | Moderasi ulasan | Admin | FR-47, FR-46 | AD-UC-18 | SD-UC-18 |
| UC-19 | Ajukan pengaduan | Penyewa, Pemilik Kos | FR-48 | AD-UC-19 | SD-UC-19 |
| UC-20 | Tangani pengaduan | Admin | FR-49 | AD-UC-20 | SD-UC-20 |

### Proses internal pendukung

| Proses | Pemicu | UC yang didukung |
|---|---|---|
| AUTO-01 | Tenggat / pembatalan tidak pasti | UC-09, 10, 11, 12 |
| AUTO-02 | Tanggal mulai / periode bulanan / jatuh tempo | UC-12, 13, 14, 16 |
| AUTO-03 | Outbox committed | UC transaksi dan UC-15 |

## 14. Spesifikasi use case dan diagram

### UC-01 — Daftar akun

Aktor: Pengunjung. Kebutuhan: FR-01, FR-02, FR-03.

Prasyarat: Belum memiliki akun; peran yang dipilih hanya Penyewa atau Pemilik Kos.

Hasil: Akun aktif setelah identitas dan OTP valid; akun tertunda tidak dapat bertransaksi.

Variasi dan kegagalan:

- Format salah atau email/HP/NIK duplikat: perbaiki data.
- Dukcapil tidak sesuai: perbaiki identitas; timeout: tetap tertunda, dapat dicoba ulang.
- OTP salah/kedaluwarsa: input ulang atau kirim ulang dengan batas percobaan; tidak mengaktifkan akun.

Data: pengguna, verifikasi_identitas, token_akun, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-01 — Daftar akun](uml/AD-UC-01.svg)

![SD-UC-01 — Daftar akun](uml/SD-UC-01.svg)

### UC-02 — Masuk akun

Aktor: Penyewa, Pemilik Kos, Admin. Kebutuhan: FR-04.

Prasyarat: Memiliki akun terdaftar.

Hasil: Sesi baru dibuat hanya untuk akun aktif dengan kredensial valid.

Variasi dan kegagalan:

- Kredensial salah, akun nonaktif/tertunda, atau percobaan terkunci: tidak ada sesi baru.

Data: pengguna, sesi, audit_log.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-02 — Masuk akun](uml/AD-UC-02.svg)

![SD-UC-02 — Masuk akun](uml/SD-UC-02.svg)

### UC-03 — Keluar akun

Aktor: Penyewa, Pemilik Kos, Admin. Kebutuhan: FR-05.

Prasyarat: Ada sesi atau cookie sebelumnya.

Hasil: Sesi dicabut; cookie dihapus; permintaan terlindungi berikutnya ditolak.

Variasi dan kegagalan:

- Sesi sudah habis: operasi tetap aman dan hasilnya tetap keluar.

Data: sesi, audit_log.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-03 — Keluar akun](uml/AD-UC-03.svg)

![SD-UC-03 — Keluar akun](uml/SD-UC-03.svg)

### UC-04 — Kelola profil dan kata sandi

Aktor: Penyewa, Pemilik Kos, Admin, Pengunjung. Kebutuhan: FR-06.

Prasyarat: Profil/ganti sandi memerlukan sesi aktif; reset sandi dapat dimulai tanpa login.

Hasil: Perubahan tersimpan setelah validasi; token reset sekali pakai; sandi berubah mencabut sesi lama.

Variasi dan kegagalan:

- Email/HP baru wajib diverifikasi sebelum menggantikan kontak lama.
- Identitas/peran tidak dapat diubah sendiri.
- Token reset salah/kedaluwarsa: ditolak; alamat tidak terdaftar tetap mendapat respons umum.

Data: pengguna, token_akun, sesi, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-04 — Kelola profil dan kata sandi](uml/AD-UC-04.svg)

![SD-UC-04 — Kelola profil dan kata sandi](uml/SD-UC-04.svg)

### UC-05 — Kelola pengguna

Aktor: Admin. Kebutuhan: FR-07.

Prasyarat: Admin aktif dan memiliki kewenangan pengelolaan pengguna.

Hasil: Status akun diperbarui dan diaudit; transaksi/hunian tidak dihapus.

Variasi dan kegagalan:

- Admin tidak boleh menonaktifkan admin terakhir; kewajiban transaksi akun nonaktif tetap dapat ditangani lewat admin.

Data: pengguna, sesi, audit_log.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-05 — Kelola pengguna](uml/AD-UC-05.svg)

![SD-UC-05 — Kelola pengguna](uml/SD-UC-05.svg)

### UC-06 — Kelola kos

Aktor: Pemilik Kos. Kebutuhan: FR-08, FR-09, FR-10, FR-11, FR-12, FR-13.

Prasyarat: Pemilik aktif; setiap mutasi memerlukan kepemilikan objek.

Hasil: Kos lengkap diajukan untuk verifikasi; stok dihitung dari kapasitas, alokasi, dan hold; penghapusan berupa arsip.

Variasi dan kegagalan:

- Formulir/foto/koordinat tidak sah: perbaiki tanpa menerbitkan kos.
- Kos ditolak dapat direvisi dan diajukan ulang.
- Perubahan material perlu verifikasi ulang; nonaktif tidak mengakhiri hunian.
- Tidak boleh mengurangi kapasitas di bawah alokasi/hold atau menghapus kos dengan transaksi/hunian berjalan.

Data: kos, tipe_kamar, foto_kos, pemesanan, reservasi_kamar, sewa, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-06 — Kelola kos](uml/AD-UC-06.svg)

![SD-UC-06 — Kelola kos](uml/SD-UC-06.svg)

### UC-07 — Verifikasi kos

Aktor: Admin. Kebutuhan: FR-14.

Prasyarat: Ada kos dengan status menunggu verifikasi.

Hasil: Disetujui menjadi terverifikasi; ditolak tetap tidak tayang dan menyimpan alasan.

Variasi dan kegagalan:

- Penolakan wajib beralasan; keputusan berulang atau versi data telah berubah tidak menimpa keputusan terbaru.

Data: kos, audit_log, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-07 — Verifikasi kos](uml/AD-UC-07.svg)

![SD-UC-07 — Verifikasi kos](uml/SD-UC-07.svg)

### UC-08 — Cari dan lihat kos

Aktor: Pengunjung, Penyewa. Kebutuhan: FR-15, FR-16, FR-17, FR-18, FR-19, FR-46.

Prasyarat: Akses publik; geolokasi hanya dengan izin.

Hasil: Daftar/detail hanya untuk kos terverifikasi, terlihat dan tidak diarsipkan; jarak garis lurus diberi label.

Variasi dan kegagalan:

- Hasil kosong: ubah kriteria.
- Geolokasi ditolak: titik acuan; peta gagal: alamat/koordinat tetap tersedia.
- Listing tidak lagi tayang: hentikan pemesanan; rating tanpa ulasan ditampilkan belum ada ulasan.

Data: kos, tipe_kamar, foto_kos, ulasan, reservasi_kamar, sewa.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-08 — Cari dan lihat kos](uml/AD-UC-08.svg)

![SD-UC-08 — Cari dan lihat kos](uml/SD-UC-08.svg)

### UC-09 — Ajukan pemesanan

Aktor: Penyewa. Kebutuhan: FR-20, FR-22, FR-35.

Prasyarat: Penyewa aktif; kos publik; tanggal tidak di masa lalu; kapasitas saat ini ada.

Hasil: Pemesanan menunggu konfirmasi dengan tenggat pemilik; belum menahan kamar dan belum membuat tagihan.

Variasi dan kegagalan:

- Kapasitas habis atau listing berubah: tolak.
- Kirim ulang request dengan idempotency key yang sama menghasilkan pemesanan yang sama.

Data: pemesanan, kos, tipe_kamar, reservasi_kamar, sewa, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-09 — Ajukan pemesanan](uml/AD-UC-09.svg)

![SD-UC-09 — Ajukan pemesanan](uml/SD-UC-09.svg)

### UC-10 — Tanggapi pemesanan

Aktor: Pemilik Kos. Kebutuhan: FR-21, FR-22, FR-24, FR-25, FR-35.

Prasyarat: Pemesanan milik kos pemilik; masih menunggu dan belum lewat tenggat.

Hasil: Penerimaan menahan satu kapasitas dan membuat tagihan awal dalam transaksi yang sama; penolakan menyimpan alasan.

Variasi dan kegagalan:

- Persetujuan bersamaan kamar terakhir: hanya satu commit berhasil.
- Tenggat lewat: kedaluwarsa; kapasitas hilang: tawarkan penolakan/tipe lain tanpa konfirmasi palsu.

Data: pemesanan, reservasi_kamar, tagihan, rincian_tagihan, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-10 — Tanggapi pemesanan](uml/AD-UC-10.svg)

![SD-UC-10 — Tanggapi pemesanan](uml/SD-UC-10.svg)

### UC-11 — Batalkan pemesanan

Aktor: Penyewa. Kebutuhan: FR-23, FR-24, FR-22.

Prasyarat: Pemesanan milik penyewa belum dibayar; status menunggu/dikonfirmasi.

Hasil: Dibatalkan setelah dipastikan tidak sukses di gateway; hold dilepas dan tagihan ditutup.

Variasi dan kegagalan:

- Pembayaran sukses bersamaan: pembatalan ditolak.
- Gateway tidak pasti: pembatalan_diproses; hold tetap; jangan menampilkan batal sukses.

Data: pemesanan, reservasi_kamar, tagihan, percobaan_pembayaran, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-11 — Batalkan pemesanan](uml/AD-UC-11.svg)

![SD-UC-11 — Batalkan pemesanan](uml/SD-UC-11.svg)

### UC-12 — Bayar tagihan

Aktor: Penyewa. Kebutuhan: FR-26, FR-27, FR-28, FR-29, FR-30, FR-31, FR-37.

Prasyarat: Tagihan milik penyewa belum lunas; tagihan awal memerlukan hold sah; tagihan bulanan memerlukan sewa berjalan.

Hasil: Sukses diverifikasi server melunasi satu tagihan; kuitansi sekali; tagihan awal membuat sewa terjadwal, hunian aktif pada tanggal mulai.

Variasi dan kegagalan:

- Pending/ditutup pengguna: belum lunas, bisa lanjut token yang sama.
- Timeout buat token: rekonsiliasi order_id sebelum membuat attempt baru.
- Deny/failure/expire/cancel: attempt terminal; retry bila tagihan dan hold masih berlaku.
- Webhook palsu/duplikat/terlambat/tidak berurutan: validasi, deduplikasi dan rekonsiliasi.
- Sukses setelah hold dilepas: catat pembayaran dan kasus refund, jangan membuat alokasi ganda.

Data: tagihan, rincian_tagihan, percobaan_pembayaran, event_pembayaran, sewa, reservasi_kamar, kuitansi, buku_besar, pencairan, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-12 — Bayar tagihan](uml/AD-UC-12.svg)

![SD-UC-12 — Bayar tagihan](uml/SD-UC-12.svg)

### UC-13 — Ajukan keluar kos

Aktor: Penyewa. Kebutuhan: FR-32, FR-38.

Prasyarat: Sewa aktif; pengguna adalah penghuni terkait.

Hasil: Pengajuan keluar tersimpan; hunian, alokasi kamar, dan tagihan berjalan tetap ada sampai keluar efektif.

Variasi dan kegagalan:

- Pemberitahuan kurang 30 hari: minta persetujuan pengecualian pemilik; tanpa persetujuan tidak efektif.
- Pengajuan aktif duplikat ditolak/reuse; penolakan pemilik tidak mengakhiri sewa.

Data: sewa, pengajuan_keluar, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-13 — Ajukan keluar kos](uml/AD-UC-13.svg)

![SD-UC-13 — Ajukan keluar kos](uml/SD-UC-13.svg)

### UC-14 — Kelola penghuni dan deposit

Aktor: Pemilik Kos. Kebutuhan: FR-13, FR-32, FR-33, FR-34, FR-38.

Prasyarat: Pemilik mengelola sewa kosnya sendiri; keputusan keluar/tunggakan memiliki alasan dan bukti.

Hasil: Keputusan keluar menjadwalkan akhir; keluar fisik efektif menyelesaikan sewa; keputusan deposit dan transfer dicatat terpisah. Tidak ada deposit tidak memerlukan refund; nominal kembali nol dicatat selesai_tanpa_transfer.

Variasi dan kegagalan:

- Ditolak: sewa tetap berjalan.
- Tunggakan hanya dapat diputus sesuai ambang kebijakan; tidak langsung membebaskan kamar.
- Refund deposit tidak boleh melebihi deposit; potongan wajib beralasan; keputusan belum berarti transfer berhasil.
- Deposit tidak ada: lewati pengembalian. Nominal kembali nol karena seluruh deposit dipotong secara sah: selesai_tanpa_transfer, bukan transfer uang yang dibuat-buat.

Data: sewa, pengajuan_keluar, tagihan, deposit, pengembalian_deposit, outbox, audit_log.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-14 — Kelola penghuni dan deposit](uml/AD-UC-14.svg)

![SD-UC-14 — Kelola penghuni dan deposit](uml/SD-UC-14.svg)

### UC-15 — Lihat notifikasi

Aktor: Penyewa, Pemilik Kos, Admin. Kebutuhan: FR-35, FR-36, FR-37, FR-38, FR-39.

Prasyarat: Pengguna memiliki sesi aktif; hanya notifikasi penerima sendiri.

Hasil: Daftar notifikasi ditampilkan; penandaan baca tidak mengubah transaksi asal.

Variasi dan kegagalan:

- Daftar kosong; ID notifikasi orang lain ditolak; email gagal tetap menyisakan notifikasi dalam aplikasi.

Data: notifikasi, pengiriman_notifikasi, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-15 — Lihat notifikasi](uml/AD-UC-15.svg)

![SD-UC-15 — Lihat notifikasi](uml/SD-UC-15.svg)

### UC-16 — Lihat riwayat dan laporan

Aktor: Penyewa, Pemilik Kos, Admin. Kebutuhan: FR-40, FR-41, FR-42, FR-43, FR-44, FR-31.

Prasyarat: Sesi aktif; lingkup data mengikuti peran dan kepemilikan.

Hasil: Riwayat/laporan benar menurut transaksi dan ledger; ekspor dengan filter dan lingkup yang sama.

Variasi dan kegagalan:

- Tidak ada data: keadaan kosong.
- Ekspor data orang lain ditolak; belum dicairkan tidak ditulis sudah diterima pemilik.
- Pendapatan, deposit titipan, refund, tunggakan dan okupansi dibedakan.

Data: pemesanan, sewa, tagihan, percobaan_pembayaran, buku_besar, pencairan, pengaduan, ulasan.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-16 — Lihat riwayat dan laporan](uml/AD-UC-16.svg)

![SD-UC-16 — Lihat riwayat dan laporan](uml/SD-UC-16.svg)

### UC-17 — Beri ulasan

Aktor: Penyewa. Kebutuhan: FR-45, FR-46.

Prasyarat: Sewa milik penyewa benar-benar selesai; satu ulasan per sewa.

Hasil: Ulasan rating 1–5 tersimpan; rata-rata menghitung hanya ulasan terlihat.

Variasi dan kegagalan:

- Sewa belum selesai, rating salah, atau ulasan duplikat: ditolak; tidak memengaruhi rating.

Data: sewa, ulasan.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-17 — Beri ulasan](uml/AD-UC-17.svg)

![SD-UC-17 — Beri ulasan](uml/SD-UC-17.svg)

### UC-18 — Moderasi ulasan

Aktor: Admin. Kebutuhan: FR-47, FR-46.

Prasyarat: Admin aktif; ulasan dilaporkan/ditandai melanggar ketentuan.

Hasil: Ulasan disembunyikan/dihapus logis dengan alasan; agregasi rating mengecualikannya.

Variasi dan kegagalan:

- Tanpa alasan atau versi stale: ditolak; riwayat audit tetap tersimpan.

Data: ulasan, audit_log, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-18 — Moderasi ulasan](uml/AD-UC-18.svg)

![SD-UC-18 — Moderasi ulasan](uml/SD-UC-18.svg)

### UC-19 — Ajukan pengaduan

Aktor: Penyewa, Pemilik Kos. Kebutuhan: FR-48.

Prasyarat: Pengaju merupakan pihak dalam pemesanan/transaksi terkait.

Hasil: Pengaduan diproses tersimpan dengan bukti privat; penerimaan bukan keputusan refund.

Variasi dan kegagalan:

- Bukan pihak transaksi atau bukti tidak sah: ditolak.
- Unggah gagal: pengajuan belum lengkap; bersihkan berkas yatim; akses bukti privat.

Data: pengaduan, bukti_pengaduan, pemesanan, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-19 — Ajukan pengaduan](uml/AD-UC-19.svg)

![SD-UC-19 — Ajukan pengaduan](uml/SD-UC-19.svg)

### UC-20 — Tangani pengaduan

Aktor: Admin. Kebutuhan: FR-49.

Prasyarat: Admin aktif; pengaduan diproses tersedia; akses bukti diaudit.

Hasil: Status diproses/selesai/ditolak sesuai hasil; klarifikasi, alasan dan tindak lanjut tersimpan.

Variasi dan kegagalan:

- Bukti belum cukup: tetap diproses, minta klarifikasi.
- Ditolak wajib alasan; selesai wajib hasil; perubahan keuangan memerlukan prosedur refund terpisah.

Data: pengaduan, bukti_pengaduan, tindak_lanjut_pengaduan, audit_log, outbox.

Urutan dan percabangan: ikuti guard pada activity diagram berikut; variasi bukan rangkaian yang wajib dijalankan semuanya.

![AD-UC-20 — Tangani pengaduan](uml/AD-UC-20.svg)

![SD-UC-20 — Tangani pengaduan](uml/SD-UC-20.svg)

## 15. Use case diagram per domain

![UCD-01-akun](uml/UCD-01-akun.svg)

![UCD-02-kos](uml/UCD-02-kos.svg)

![UCD-03-sewa](uml/UCD-03-sewa.svg)

![UCD-04-layanan](uml/UCD-04-layanan.svg)

## 16. Diagram proses internal

![AD-AUTO-01](uml/AD-AUTO-01.svg)

![SD-AUTO-01](uml/SD-AUTO-01.svg)

![AD-AUTO-02](uml/AD-AUTO-02.svg)

![SD-AUTO-02](uml/SD-AUTO-02.svg)

![AD-AUTO-03](uml/AD-AUTO-03.svg)

![SD-AUTO-03](uml/SD-AUTO-03.svg)

## 17. Diagram relasi antar tabel

![RAT-00-relasi-lengkap](uml/RAT-00-relasi-lengkap.svg)

![RAT-01-akun-kos](uml/RAT-01-akun-kos.svg)

![RAT-02-transaksi](uml/RAT-02-transaksi.svg)

![RAT-03-keuangan](uml/RAT-03-keuangan.svg)

![RAT-04-layanan](uml/RAT-04-layanan.svg)

## 18. Kamus data

Constraint lintastabel dijelaskan pada bagian 8 dan aturan BR; kolom berikut berasal langsung dari schema referensi.

### audit_log

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pelaku_id | INTEGER | FK → pengguna.id; opsional |
| aksi | TEXT | —; wajib |
| objek | TEXT | —; wajib |
| alasan | TEXT | —; opsional |
| created_at | TEXT | —; wajib |

### bukti_pengaduan

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pengaduan_id | INTEGER | FK → pengaduan.id; wajib |
| storage_key_privat | TEXT | —; wajib |
| jenis | TEXT | —; wajib |
| ukuran_byte | INTEGER | —; wajib |

### buku_besar

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| percobaan_id | INTEGER | FK → percobaan_pembayaran.id; wajib |
| event_key | TEXT | —; wajib |
| akun | TEXT | —; wajib |
| debit | INTEGER | —; wajib |
| kredit | INTEGER | —; wajib |

Unik: event_key, akun.

### deposit

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| sewa_id | INTEGER | FK → sewa.id; wajib |
| nominal_diterima | INTEGER | —; wajib |

Unik: sewa_id.

### event_pembayaran

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| percobaan_id | INTEGER | FK → percobaan_pembayaran.id; wajib |
| dedupe_key | TEXT | —; wajib |
| status_gateway | TEXT | —; wajib |
| received_at | TEXT | —; wajib |
| applied_at | TEXT | —; opsional |
| valid_signature | INTEGER | —; wajib |

Unik: dedupe_key.

### foto_kos

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| kos_id | INTEGER | FK → kos.id; wajib |
| tipe_kamar_id | INTEGER | FK → tipe_kamar.id; opsional |
| url | TEXT | —; wajib |
| urutan | INTEGER | —; wajib |

### kasus_refund

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| percobaan_id | INTEGER | FK → percobaan_pembayaran.id; wajib |
| alasan | TEXT | —; wajib |
| nominal | INTEGER | —; wajib |
| status | TEXT | —; wajib |
| reference | TEXT | —; opsional |

Unik: reference.

### kos

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pemilik_id | INTEGER | FK → pengguna.id; wajib |
| nama | TEXT | —; wajib |
| alamat | TEXT | —; wajib |
| kecamatan | TEXT | —; wajib |
| tipe | TEXT | —; wajib |
| deskripsi | TEXT | —; wajib |
| peraturan | TEXT | —; wajib |
| kontak | TEXT | —; wajib |
| lat | REAL | —; wajib |
| lng | REAL | —; wajib |
| verifikasi | TEXT | —; wajib |
| terlihat | INTEGER | —; wajib |
| alasan_verifikasi | TEXT | —; opsional |
| versi | INTEGER | —; wajib |
| archived_at | TEXT | —; opsional |

### kuitansi

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| tagihan_id | INTEGER | FK → tagihan.id; wajib |
| percobaan_id | INTEGER | FK → percobaan_pembayaran.id; wajib |
| nomor | TEXT | —; wajib |
| issued_at | TEXT | —; wajib |

Unik: nomor; tagihan_id.

### notifikasi

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| penerima_id | INTEGER | FK → pengguna.id; wajib |
| event_key | TEXT | —; wajib |
| pesan | TEXT | —; wajib |
| tautan_objek | TEXT | —; opsional |
| sent_at | TEXT | —; wajib |
| read_at | TEXT | —; opsional |

Unik: penerima_id, event_key.

### outbox

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| event_key | TEXT | —; wajib |
| jenis | TEXT | —; wajib |
| payload_json | TEXT | —; wajib |
| created_at | TEXT | —; wajib |
| processed_at | TEXT | —; opsional |
| attempts | INTEGER | —; wajib |

Unik: event_key.

### pemesanan

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| penyewa_id | INTEGER | FK → pengguna.id; wajib |
| tipe_kamar_id | INTEGER | FK → tipe_kamar.id; wajib |
| kode | TEXT | —; wajib |
| idempotency_key | TEXT | —; wajib |
| tanggal_mulai | TEXT | —; wajib |
| harga_snapshot | INTEGER | —; wajib |
| deposit_snapshot | INTEGER | —; wajib |
| komisi_basis_poin | INTEGER | —; wajib |
| status | TEXT | —; wajib |
| tenggat_konfirmasi | TEXT | —; wajib |
| tenggat_bayar | TEXT | —; opsional |
| alasan | TEXT | —; opsional |
| versi | INTEGER | —; wajib |

Unik: idempotency_key; kode.

### pencairan

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pemilik_id | INTEGER | FK → pengguna.id; wajib |
| percobaan_id | INTEGER | FK → percobaan_pembayaran.id; wajib |
| nominal | INTEGER | —; wajib |
| reference | TEXT | —; opsional |
| status | TEXT | —; wajib |
| paid_at | TEXT | —; opsional |

Unik: reference.

### pengaduan

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pemesanan_id | INTEGER | FK → pemesanan.id; wajib |
| pengaju_id | INTEGER | FK → pengguna.id; wajib |
| keterangan | TEXT | —; wajib |
| status | TEXT | —; wajib |
| catatan_hasil | TEXT | —; opsional |
| versi | INTEGER | —; wajib |

### pengajuan_keluar

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| sewa_id | INTEGER | FK → sewa.id; wajib |
| tanggal_pengajuan | TEXT | —; wajib |
| tanggal_usulan | TEXT | —; wajib |
| alasan | TEXT | —; wajib |
| status | TEXT | —; wajib |
| pengecualian_h30 | INTEGER | —; wajib |
| tanggal_efektif | TEXT | —; opsional |
| catatan_pemilik | TEXT | —; opsional |

Unik: sewa_id (parsial).

### pengembalian_deposit

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| deposit_id | INTEGER | FK → deposit.id; wajib |
| nominal_kembali | INTEGER | —; wajib |
| nominal_potongan | INTEGER | —; wajib |
| alasan_potongan | TEXT | —; opsional |
| status | TEXT | —; wajib |
| bukti_privat | TEXT | —; opsional |
| transferred_at | TEXT | —; opsional |

Unik: deposit_id.

### pengguna

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| nama | TEXT | —; wajib |
| email | TEXT | —; wajib |
| hp | TEXT | —; wajib |
| password_hash | TEXT | —; wajib |
| peran | TEXT | —; wajib |
| status | TEXT | —; wajib |
| nik_ciphertext | TEXT | —; opsional |
| nik_lookup_hash | TEXT | —; opsional |
| created_at | TEXT | —; wajib |

Unik: nik_lookup_hash; hp; email.

### pengiriman_notifikasi

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| notifikasi_id | INTEGER | FK → notifikasi.id; wajib |
| kanal | TEXT | —; wajib |
| status | TEXT | —; wajib |
| attempts | INTEGER | —; wajib |

Unik: notifikasi_id, kanal.

### percobaan_pembayaran

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| tagihan_id | INTEGER | FK → tagihan.id; wajib |
| order_id | TEXT | —; wajib |
| idempotency_key | TEXT | —; wajib |
| nominal | INTEGER | —; wajib |
| status | TEXT | —; wajib |
| gateway_transaction_id | TEXT | —; opsional |
| snap_token | TEXT | —; opsional |
| expires_at | TEXT | —; wajib |
| needs_reconciliation | INTEGER | —; wajib |

Unik: tagihan_id (parsial); gateway_transaction_id; idempotency_key; order_id.

### reservasi_kamar

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pemesanan_id | INTEGER | FK → pemesanan.id; wajib |
| status | TEXT | —; wajib |
| expires_at | TEXT | —; wajib |
| released_at | TEXT | —; opsional |

Unik: pemesanan_id.

### rincian_tagihan

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| tagihan_id | INTEGER | FK → tagihan.id; wajib |
| jenis | TEXT | —; wajib |
| nominal | INTEGER | —; wajib |

Unik: tagihan_id, jenis.

### sesi

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pengguna_id | INTEGER | FK → pengguna.id; wajib |
| token_hash | TEXT | —; wajib |
| expires_at | TEXT | —; wajib |
| revoked_at | TEXT | —; opsional |

Unik: token_hash.

### sewa

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pemesanan_id | INTEGER | FK → pemesanan.id; wajib |
| status | TEXT | —; wajib |
| tanggal_mulai | TEXT | —; wajib |
| tanggal_akhir_disepakati | TEXT | —; opsional |
| tanggal_keluar_aktual | TEXT | —; opsional |
| alasan_akhir | TEXT | —; opsional |
| ambang_tunggakan_hari | INTEGER | —; wajib |

Unik: pemesanan_id.

### tagihan

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pemesanan_id | INTEGER | FK → pemesanan.id; wajib |
| sewa_id | INTEGER | FK → sewa.id; opsional |
| jenis | TEXT | —; wajib |
| periode | TEXT | —; wajib |
| nominal | INTEGER | —; wajib |
| status | TEXT | —; wajib |
| due_at | TEXT | —; wajib |
| paid_at | TEXT | —; opsional |

Unik: pemesanan_id, jenis, periode.

### tindak_lanjut_pengaduan

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pengaduan_id | INTEGER | FK → pengaduan.id; wajib |
| pelaku_id | INTEGER | FK → pengguna.id; wajib |
| catatan | TEXT | —; wajib |
| created_at | TEXT | —; wajib |

### tipe_kamar

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| kos_id | INTEGER | FK → kos.id; wajib |
| nama | TEXT | —; wajib |
| fasilitas_json | TEXT | —; wajib |
| kapasitas | INTEGER | —; wajib |
| harga_bulanan | INTEGER | —; wajib |
| deposit | INTEGER | —; wajib |
| archived_at | TEXT | —; opsional |

Unik: kos_id, nama.

### token_akun

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pengguna_id | INTEGER | FK → pengguna.id; wajib |
| jenis | TEXT | —; wajib |
| token_hash | TEXT | —; wajib |
| expires_at | TEXT | —; wajib |
| used_at | TEXT | —; opsional |
| attempts | INTEGER | —; wajib |

Unik: token_hash.

### ulasan

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| sewa_id | INTEGER | FK → sewa.id; wajib |
| rating | INTEGER | —; wajib |
| teks | TEXT | —; wajib |
| status | TEXT | —; wajib |
| alasan_moderasi | TEXT | —; opsional |
| versi | INTEGER | —; wajib |

Unik: sewa_id.

### verifikasi_identitas

| Kolom | Tipe | Kunci / wajib |
|---|---|---|
| id | INTEGER | PK; wajib |
| pengguna_id | INTEGER | FK → pengguna.id; wajib |
| provider | TEXT | —; wajib |
| mode | TEXT | —; wajib |
| status | TEXT | —; wajib |
| reference | TEXT | —; opsional |
| verified_at | TEXT | —; opsional |

## 19. Kebutuhan lengkap hasil sinkronisasi

### Kebutuhan fungsional

#### 7.1 Autentikasi dan Akun (Fitur 1)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-01 | Registrasi akun | Sistem menyediakan formulir registrasi untuk Pemilik Kos dan Penyewa (nama lengkap, email, nomor HP, kata sandi, dan peran). Email dan nomor HP harus unik. | Wajib |
| FR-02 | Verifikasi identitas | Saat registrasi, pengguna memasukkan NIK dan nama sesuai KTP, lalu sistem memverifikasi kesesuaian data melalui API Dukcapil sebelum akun diaktifkan. NIK yang sudah terverifikasi pada satu akun tidak dapat digunakan untuk mendaftarkan akun lain. Jika verifikasi gagal, pengguna diminta memperbaiki data. | Wajib |
| FR-03 | Verifikasi nomor HP | Sistem mengirimkan kode OTP ke nomor HP yang didaftarkan; akun baru aktif sepenuhnya setelah OTP dimasukkan dan diverifikasi benar. | Penting |
| FR-04 | Login | Pengguna masuk menggunakan email/nomor HP dan kata sandi, lalu diarahkan ke dasbor sesuai perannya. | Wajib |
| FR-05 | Logout | Pengguna dapat keluar dari sistem dan sesi diakhiri. | Wajib |
| FR-06 | Kelola profil dan kata sandi | Pengguna dapat mengubah profil yang diizinkan, mengganti kata sandi setelah verifikasi sandi lama, dan mereset melalui token email sekali pakai. Perubahan email/HP memerlukan verifikasi kontak baru; perubahan sandi mencabut sesi lama. NIK dan peran tidak dapat diubah sendiri. | Wajib |
| FR-07 | Kelola pengguna | Admin dapat melihat pengguna serta mengaktifkan/nonaktifkan akun dengan alasan dan audit. Penonaktifan mencabut sesi, tidak menghapus transaksi/hunian; admin terakhir tidak dapat dinonaktifkan. | Wajib |

#### 7.2 Pengelolaan Kos (Fitur 2)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-08 | Pendaftaran kos | Pemilik mengisi formulir data kos: nama kos, alamat lengkap, kecamatan/kelurahan, tipe (putra/putri/campur), deskripsi, peraturan kos, dan kontak. | Wajib |
| FR-09 | Penentuan lokasi | Pemilik memilih lokasi kos pada peta digital atau memasukkan alamat, lalu mengonfirmasi koordinat lintang/bujur. Koordinat tersimpan digunakan untuk perhitungan jarak; kegagalan geocoding tidak boleh menghasilkan lokasi palsu. | Wajib |
| FR-10 | Kelola tipe kamar dan harga | Setiap kos memiliki satu atau lebih tipe kamar berisi fasilitas, harga sewa per bulan, dan jumlah total kamar per tipe. | Wajib |
| FR-11 | Unggah foto kos | Pemilik dapat mengunggah (maksimal 10 foto per kos), mengganti, dan menghapus foto kos dan kamar. Admin dapat meminta penggantian foto yang tidak layak saat proses verifikasi. | Wajib |
| FR-12 | Ubah, nonaktifkan, dan hapus kos | Pemilik dapat mengubah kosnya, menonaktifkan visibilitas, atau mengarsipkan kos. Penghapusan ditolak selama ada pemesanan, hold, sewa, atau kewajiban berjalan. Riwayat tetap disimpan; perubahan material memerlukan verifikasi ulang. Nonaktif tidak menghentikan layanan penghuni. | Wajib |
| FR-13 | Kelola ketersediaan kamar | Ketersediaan per tipe = kapasitas total dikurangi alokasi sewa terjadwal/aktif dan hold ditahan/direkonsiliasi. Nilai dihitung sistem, bukan diedit pemilik; kapasitas tidak boleh kurang dari alokasi + hold. Alokasi dilepas setelah keluar fisik efektif; hold dilepas setelah pembatalan/kedaluwarsa terkonfirmasi. | Wajib |
| FR-14 | Verifikasi kos | Admin meninjau kos yang baru didaftarkan, lalu menyetujui (kos tayang) atau menolak disertai alasan. | Wajib |

#### 7.3 Pencarian dan Penelusuran Kos

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-15 | Menu telusur kos | Sistem menampilkan daftar kos yang telah tayang dan dapat ditelusuri melalui menu kategori (tipe kos, rentang harga, dan kecamatan). | Wajib |
| FR-16 | Pencarian kata kunci | Penyewa dapat mencari kos berdasarkan nama kos, alamat, atau kawasan. | Wajib |
| FR-17 | Filter dan pengurutan | Hasil pencarian dapat difilter (harga, tipe, fasilitas, ketersediaan) dan diurutkan (harga, terbaru, jarak, rating). | Wajib |
| FR-18 | Pencarian jarak terdekat | Sistem mengurutkan berdasarkan jarak garis lurus Haversine dari koordinat pengguna dengan izin geolokasi atau titik acuan. Jarak ditampilkan dalam kilometer dengan satu desimal dan label jarak garis lurus; Satu Maps/OSM menyediakan tampilan peta, bukan otomatis API kalkulasi jarak. Jika izin ditolak, pengguna dapat memilih titik acuan. | Wajib |
| FR-19 | Detail kos | Sistem menampilkan detail kos: foto, fasilitas, harga, peraturan, lokasi pada peta Satu Maps, ketersediaan kamar, kontak pemilik, serta rata-rata rating dan jumlah ulasan. | Wajib |

#### 7.4 Pemesanan dan Konfirmasi Ketersediaan (Fitur 3)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-20 | Pengajuan pemesanan | Penyewa aktif yang login memilih tipe kamar dan tanggal mulai tidak di masa lalu, lalu mengajukan untuk kos yang masih tayang dan memiliki kapasitas saat ini. Pengajuan idempoten berstatus menunggu_konfirmasi; belum membuat tagihan atau menahan kamar. Harga, deposit, komisi, dan kebijakan disalin sebagai snapshot. | Wajib |
| FR-21 | Konfirmasi ketersediaan | Pemilik kos terkait menerima/menolak pengajuan sebelum tenggat konfirmasi. Penerimaan mengecek ulang dan mengunci kapasitas agar persetujuan bersamaan tidak overbooking; penolakan menyimpan alasan. Lewat tenggat: kedaluwarsa otomatis melalui proses internal. | Wajib |
| FR-22 | Status pemesanan | Status pemesanan: menunggu_konfirmasi, dikonfirmasi, pembatalan_diproses, ditolak, dibatalkan, kedaluwarsa, terbayar. Status sewa dipisahkan: terjadwal, aktif, selesai. Status pengajuan keluar, tagihan, dan pembayaran disimpan terpisah; tidak ditumpuk pada satu kolom. | Wajib |
| FR-23 | Pembatalan pemesanan | Penyewa membatalkan pemesanan miliknya selama belum lunas dan masih menunggu/dikonfirmasi. Jika transaksi gateway sudah ada, sistem merekonsiliasi dan menutup transaksi yang dapat dibatalkan sebelum melepas hold. Sukses bersamaan menolak pembatalan; hasil tidak pasti tetap diproses dan hold tidak dilepas. | Wajib |
| FR-24 | Penahanan kamar | Konfirmasi pemilik membuat satu hold kapasitas hingga tenggat pembayaran, secara atomik bersama tagihan awal dan status dikonfirmasi. Hold berubah menjadi alokasi saat pembayaran awal sukses; pembatalan/kedaluwarsa hanya melepasnya setelah dipastikan tidak dibayar. Hold direkonsiliasi tetap dihitung dalam stok. | Wajib |

#### 7.5 Pembayaran dan Konfirmasi Penempatan (Fitur 4)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-25 | Tagihan awal | Setelah konfirmasi sah, sistem membuat satu tagihan awal berisi sewa bulan pertama dan deposit bila ada, berikut rincian dan batas pembayaran, dalam transaksi yang sama dengan hold. Nominal bersumber snapshot server; deposit hanya pada tagihan awal. | Wajib |
| FR-26 | Pembayaran melalui web | Penyewa membuka tagihan dan klik Bayar. Server memvalidasi kepemilikan, nominal, status dan alokasi; membuat/menggunakan percobaan pembayaran dengan order_id unik lalu meminta token Snap Midtrans. Pengguna memilih metode pada Snap. Attempt aktif digunakan kembali; timeout direkonsiliasi sebelum retry baru. | Wajib |
| FR-27 | Konfirmasi pembayaran | Konfirmasi dilakukan server lewat webhook tervalidasi dan/atau rekonsiliasi status Midtrans. Event dideduplikasi; nominal/order_id harus cocok; callback browser tidak melunasi tagihan. Pending belum lunas; status terminal gagal dapat dicoba ulang jika tagihan masih eligible. Refund/reversal dicatat sebagai koreksi terpisah. | Wajib |
| FR-28 | Konfirmasi penempatan | Pembayaran awal terkonfirmasi melunasi tagihan dan mengubah hold menjadi satu alokasi sewa. Bila tanggal mulai belum tiba, sewa terjadwal; menjadi aktif pada tanggal mulai, tanpa menambah alokasi lagi. Pembayaran bulanan tidak membuat penghuni atau alokasi baru. Sukses setelah hold dilepas masuk penanganan refund tanpa overbooking. | Wajib |
| FR-29 | Tagihan bulanan berulang | Penjadwal internal membuat satu tagihan bulanan unik per sewa dan periode selama sewa berjalan hingga akhir efektif. Percobaan pembayaran Midtrans dibuat ketika penyewa memilih Bayar, bukan otomatis untuk semua bulan. Deposit tidak ditagih ulang; tidak ada auto-debit tanpa persetujuan/integrasi khusus. | Wajib |
| FR-30 | Bukti pembayaran | Setiap tagihan yang lunas menghasilkan satu kuitansi digital yang dapat dilihat/diunduh pemilik hak akses. Webhook ulang dan pembayaran bulanan tidak menggandakan kuitansi untuk tagihan yang sama. | Wajib |
| FR-31 | Komisi dan pencairan dana pemilik | Setiap pembayaran sewa sukses dicatat pada ledger dengan komisi berdasarkan snapshot persentase sewa, tanpa komisi atas deposit. Deposit dicatat sebagai titipan terpisah. Hak pendapatan pemilik dan status pencairan menunggu/diproses/berhasil/gagal dibedakan; penerimaan Midtrans tidak otomatis berarti dana sudah diteruskan. Pencairan v1 dilakukan operator dan dicatat dengan bukti; integrasi disbursement memerlukan cakupan tersendiri. | Penting |
| FR-32 | Pengajuan keluar kos | Penyewa aktif mengajukan tanggal keluar dengan pemberitahuan H-30 atau pengecualian pemilik yang tercatat. Persetujuan menjadwalkan akhir, tanpa langsung melepas kamar. Sewa diselesaikan dan alokasi dilepas ketika tanggal efektif tercapai dan keluar fisik dikonfirmasi; periode tagihan sesudah akhir dihentikan, utang lama tetap tercatat. | Wajib |
| FR-33 | Pengembalian deposit | Setelah keluar efektif, pemilik mencatat keputusan deposit: nominal kembali + potongan = deposit diterima; potongan wajib alasan. Pengembalian positif berstatus menunggu_transfer; dana baru disebut dikembalikan setelah bukti transfer/hasil nyata tercatat. Tanpa deposit proses dilewati; nominal kembali nol dicatat selesai_tanpa_transfer. Pengembalian deposit berbeda dari refund transaksi gateway. | Penting |
| FR-34 | Penanganan tunggakan | Tagihan lewat jatuh tempo yang belum lunas menghasilkan status tunggakan pada laporan dan peringatan bertingkat. Pemutusan sewa hanya oleh pemilik setelah ambang kebijakan yang disepakati; keputusan menjadwalkan akhir, tidak langsung melepas hunian yang masih ditempati. Pelunasan memperbarui tunggakan tanpa membuat sewa baru. | Penting |

#### 7.6 Notifikasi Keberlanjutan (Fitur 5)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-35 | Notifikasi pemesanan | Pemilik menerima notifikasi pemesanan baru, dan Penyewa menerima notifikasi hasil konfirmasi ketersediaan. | Wajib |
| FR-36 | Pengingat jatuh tempo | Sistem mengirim pengingat pembayaran sebelum jatuh tempo (misalnya H-3, H-1, dan hari H) serta pemberitahuan keterlambatan. | Wajib |
| FR-37 | Notifikasi pembayaran | Penyewa dan Pemilik menerima notifikasi ketika pembayaran diterima, gagal, atau menunggu konfirmasi. | Wajib |
| FR-38 | Notifikasi keberlanjutan sewa | Sistem memberi tahu status keberlanjutan sewa, termasuk pengajuan keluar kos dan berakhirnya masa sewa. | Wajib |
| FR-39 | Pusat notifikasi | Pusat notifikasi menampilkan hanya notifikasi penerima sendiri dengan status baca. Event setelah commit menghasilkan notifikasi aplikasi dan pengiriman email/WhatsApp yang dikonfigurasi; kegagalan kanal dicoba ulang tanpa membatalkan transaksi asal atau menghilangkan notifikasi aplikasi. | Wajib |

#### 7.7 Riwayat dan Laporan Penggunaan (Fitur 6)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-40 | Riwayat penyewa | Penyewa dapat melihat riwayat pemesanan, pembayaran, dan masa tinggal di setiap kos. | Wajib |
| FR-41 | Riwayat pemilik | Pemilik dapat melihat riwayat pemesanan, daftar penghuni, dan transaksi untuk setiap kosnya. | Wajib |
| FR-42 | Laporan pemilik | Laporan pemilik mengagregasi pendapatan sewa bersih, komisi, deposit titipan, refund, pencairan, okupansi dan tunggakan secara terpisah berdasarkan ledger dan alokasi. Sewa terjadwal dibedakan dari hunian aktif; deposit bukan pendapatan sewa. | Wajib |
| FR-43 | Ekspor laporan | Laporan dan riwayat dapat diekspor ke format PDF atau Excel. | Tambahan |
| FR-44 | Laporan admin | Admin dapat melihat statistik platform: jumlah pengguna, kos, pemesanan, transaksi, ulasan, dan pengaduan. | Wajib |

#### 7.8 Ulasan dan Reputasi (Fitur 7 — Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-45 | Pemberian ulasan | Penyewa yang memiliki sewa berstatus selesai dan keluar efektif terkonfirmasi dapat mengirim satu ulasan per sewa dengan rating 1–5 dan teks. Kepemilikan, eligibility dan duplikasi divalidasi server. | Penting |
| FR-46 | Tampilan rating kos | Rata-rata rating, jumlah dan daftar ulasan hanya menghitung ulasan terlihat. Tanpa ulasan ditampilkan belum ada ulasan; perubahan moderasi memperbarui agregasi agar tidak menghitung ulasan tersembunyi/dihapus. | Penting |
| FR-47 | Moderasi ulasan | Admin menyembunyikan/menghapus logis ulasan melanggar ketentuan dengan alasan dan audit. Versi data diperiksa; agregasi rating diperbarui; jejak moderasi dipertahankan. | Penting |

#### 7.9 Pengaduan dan Resolusi Sengketa (Fitur 8 — Baru)

| Kode | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| FR-48 | Pengajuan pengaduan | Penyewa/pemilik sebagai pihak dalam pemesanan terkait dapat mengajukan pengaduan berketerangan dan bukti privat. Akses bukti dibatasi; validasi berkas, idempotensi pengajuan dan penanganan unggah gagal wajib diterapkan. | Penting |
| FR-49 | Penanganan pengaduan | Admin meninjau bukti, mencatat klarifikasi kedua pihak, lalu memperbarui diproses/selesai/ditolak dengan hasil/alasan dan tindak lanjut. Bukti belum cukup tetap diproses. Keputusan yang membutuhkan refund membuka kasus keuangan terpisah, bukan langsung menandai transfer berhasil. | Penting |

### Kebutuhan non-fungsional

| ID | Kategori | Deskripsi | Ukuran / Acuan |
|---|---|---|---|
| NFR-01 | Kinerja | Halaman utama dan hasil pencarian kos dimuat dengan cepat. | Halaman utama ≤ 3 detik dan pencarian ≤ 2 detik pada koneksi 4G |
| NFR-02 | Kapasitas | Sistem melayani banyak pengguna secara bersamaan tanpa penurunan kinerja yang berarti. | ≥ 100 pengguna bersamaan |
| NFR-03 | Keamanan | Kata sandi disimpan dalam bentuk hash, tidak pernah dalam teks biasa. | bcrypt atau Argon2 |
| NFR-04 | Keamanan | Seluruh komunikasi data antara pengguna dan server dienkripsi. | HTTPS/TLS |
| NFR-05 | Keamanan | Hak akses dibatasi berdasarkan peran; Penyewa tidak dapat mengakses fitur Pemilik atau Admin, dan Pemilik hanya dapat mengelola kosnya sendiri. | Role-based access control |
| NFR-06 | Keamanan | Sistem terlindung dari serangan web umum. | Perlindungan SQL injection, XSS, dan CSRF |
| NFR-07 | Keamanan | Sesi pengguna berakhir otomatis setelah tidak aktif. | Timeout sesi 30 menit |
| NFR-08 | Keamanan | Sistem tidak menyimpan data sensitif pembayaran seperti nomor kartu; proses pembayaran ditangani Midtrans. | Tidak menyimpan data kartu/rekening |
| NFR-09 | Privasi | Data pribadi pengguna (nomor HP, alamat, identitas) hanya ditampilkan kepada pihak yang berkepentingan dalam transaksi. | Selaras dengan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi |
| NFR-10 | Privasi | Data NIK hanya digunakan untuk verifikasi identitas melalui Dukcapil, disimpan secara terenkripsi, dan tidak ditampilkan kepada pengguna lain. | Enkripsi data NIK pada basis data |
| NFR-11 | Keamanan | Kunci API dan kredensial layanan eksternal disimpan di sisi server dan tidak ditampilkan pada kode sisi klien. | Konfigurasi server / variabel lingkungan |
| NFR-12 | Keamanan | Webhook Midtrans diverifikasi signature, order_id, nominal dan status; event berulang/tidak berurutan tidak menghasilkan efek keuangan ganda. | Signature SHA512; deduplikasi; rekonsiliasi GET Status |
| NFR-13 | Keandalan | Timeout layanan eksternal tidak ditafsirkan sebagai sukses/gagal pasti. Attempt pembayaran berstatus tidak_pasti direkonsiliasi; layanan identitas gagal tidak mengaktifkan akun. | Retry terbatas, backoff dan penanganan hasil ambigu |
| NFR-14 | Ketersediaan | Sistem dapat diakses setiap saat kecuali saat pemeliharaan terjadwal. | Ketersediaan ≥ 99% per bulan |
| NFR-15 | Keandalan | Data dicadangkan secara berkala dan dapat dipulihkan. | Backup otomatis harian |
| NFR-16 | Keandalan | Konfirmasi, hold, alokasi, pelunasan, kuitansi dan ledger dijaga dengan transaksi basis data serta idempotensi. Dana ekstra yang benar-benar diterima tidak dihilangkan dan masuk kasus refund. | Lock kapasitas/tagihan; unique event, order_id, tagihan-periode; invariants ledger |
| NFR-17 | Kegunaan | Antarmuka berbahasa Indonesia, konsisten, dan mudah dipelajari; pengguna baru dapat mencari dan memesan kos tanpa panduan khusus. | Pemesanan dapat diselesaikan dalam ≤ 5 langkah |
| NFR-18 | Kegunaan | Tampilan responsif dan nyaman digunakan pada desktop, tablet, dan ponsel. | Lebar layar 360 px ke atas |
| NFR-19 | Kompatibilitas | Aplikasi berjalan pada peramban modern tanpa perlu instalasi tambahan. | Chrome, Firefox, Edge, Safari (versi terbaru) |
| NFR-20 | Akurasi | Jarak garis lurus dihitung Haversine dari koordinat valid; jarak rute hanya bila layanan routing khusus ditambahkan. | Km satu desimal; label jarak garis lurus; fallback titik acuan |
| NFR-21 | Integritas data | Seluruh masukan divalidasi di sisi klien dan server, termasuk format dan ukuran berkas unggahan. | Foto JPG/PNG, maks. 2 MB per berkas |
| NFR-22 | Pemeliharaan | Kode dibuat modular dan terdokumentasi sehingga mudah dikembangkan, misalnya untuk menambah wilayah selain Tanjungpinang. | Struktur modular dan dokumentasi kode |
| NFR-23 | Skalabilitas | Penambahan jumlah kos, pengguna, dan transaksi tidak memerlukan perancangan ulang sistem. | Basis data terindeks dan ternormalisasi |
| NFR-24 | Keterlacakan | Perubahan status akun/kos/pemesanan/sewa, pembayaran, pencairan, deposit, moderasi dan pengaduan dicatat beserta pelaku, waktu, alasan serta versi. | Audit append-only; data rahasia tidak dicatat mentah |
| NFR-25 | Ketepatan waktu | Event bisnis memasuki antrean notifikasi setelah commit; pengiriman eksternal dicatat, dicoba ulang dan dapat ditangani bila gagal. | Target enqueue <= 1 menit; latensi delivery mengikuti provider |
| NFR-26 | Keamanan | Sistem membatasi percobaan login dan registrasi berulang dari sumber yang sama untuk mencegah serangan brute-force dan bot. | Maks. 5 percobaan gagal lalu penguncian 15 menit; CAPTCHA pada formulir publik |
| NFR-27 | Aksesibilitas | Antarmuka mengikuti pedoman aksesibilitas dasar agar dapat digunakan pengguna dengan keterbatasan tertentu. | Kontras warna memadai, navigasi keyboard, teks alternatif gambar (mengacu WCAG 2.1 level A) |
| NFR-28 | Keandalan | Apabila kerja sama resmi dengan Dukcapil belum tersedia, sistem tetap dapat didemonstrasikan menggunakan data uji tanpa mengganggu alur lain. | Mode data uji dapat diaktifkan/nonaktifkan melalui konfigurasi server |
| NFR-29 | Keuangan | Sewa, komisi, deposit, refund dan pencairan dicatat terpisah; entri koreksi tidak menimpa penerimaan sebelumnya. | Rupiah integer; pembulatan konsisten; ledger seimbang; payout berdasarkan bukti |


## 20. Hasil validasi

Lihat hasil/VALIDASI.json untuk rincian pemeriksaan yang dijalankan; cakupannya model dokumentasi dan skenario referensi. Tidak merupakan sertifikasi implementasi produksi.
