import KosCard from '../components/listing/KosCard';
import ComplaintThread from '../components/common/ComplaintThread';
import { rupiah, localDate, jakartaToday } from '../lib/domain';
import CancellationSummary from '../components/booking/CancellationSummary';
import React from 'react';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import {
  Calendar,
  CreditCard,
  Building,
  Star,
  Receipt,
  LogOut,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Shield,
  ShieldCheck,
  MessageSquare,
  MapPin,
} from 'lucide-react';

export default function TenantDashboardPage() {
  const {
    savedKosIds, toggleSavedKos,
    currentUser,
    invoices,
    bookings,
    kostList,
    transactions,
    disputes,
    openModal,
    cancelBooking,
    withdrawMoveOut,
    busy,
    navigate,
    tenantTab: activeTab,
    setTenantTab: setActiveTab,
  } = useApp();

  if (!currentUser || currentUser.role !== 'tenant') {
    return (
      <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-7 lg:px-8 py-20 text-center">
        <div className="max-w-md mx-auto p-8 bg-white rounded-[16px] border border-[#E4E4E7] space-y-4">
          <Building className="w-10 h-10 text-[#3F3F46] mx-auto" />
          <h2 className="text-xl font-bold text-[#18181B]">Akses Dasbor Penyewa</h2>
          <p className="text-sm text-[#3F3F46]">
            Silakan masuk dengan akun penyewa Anda untuk memantau hunian, tagihan bulanan, dan kuitansi sewa kos.
          </p>
          <Button variant="primary" onClick={() => openModal('login')} className="w-full">
            Masuk Akun Sekarang
          </Button>
        </div>
      </div>
    );
  }

  const myBookings = bookings.filter((b) => b.tenantId === currentUser.id);
  const myTransactions = transactions.filter((t) => t.tenantId === currentUser.id);
  const myDisputes = disputes.filter(d => myBookings.some(b => b.id === d.bookingId));

  const activeBooking = myBookings.find((b) => b.status === 'active');
  const totalDeposit = myBookings.filter(b => !['berhasil', 'selesai_tanpa_transfer'].includes(b.depositReturnStatus)).reduce((sum, b) => sum + (b.depositReceived || 0), 0);

  return (
    <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-7 lg:px-8 py-8 space-y-8">
      {/* 1. Header Halaman Sewa Aktif - Bersih, Tegas, Tanpa Titik Berwarna / Label Pudar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E4E4E7]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#18181B] tracking-tight">
            Sewa Aktif & Manajemen Hunian
          </h1>
          <p className="text-sm text-[#3F3F46] mt-1 max-w-2xl">
            Pantau kontrak sewa, riwayat pembayaran Midtrans, dan status pengajuan kos Anda di Kota Tanjungpinang.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('search')}
          >
            Telusur Kos Lain
          </Button>
        </div>
      </div>

      {/* 2. Ringkasan Status Finansial & Hunian (KPI Netral & Bersih) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Status Hunian */}
        <div className="p-5 bg-white rounded-[18px] shadow-[0_8px_28px_rgba(29,55,49,.07)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#465d58] text-xs font-bold">
            <span>Status Hunian</span>
            <Building className="w-4 h-4 text-[#3F3F46]" />
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-[#18181B]">
              {activeBooking ? 'Penghuni Aktif' : myBookings.length > 0 ? 'Pemesanan Diproses' : 'Belum Ada Sewa'}
            </div>
            <div className="text-xs text-[#3F3F46] mt-0.5">
              {activeBooking ? activeBooking.bookingCode : `${myBookings.length} total pengajuan kos`}
            </div>
          </div>
        </div>

        {/* Tagihan / Jatuh Tempo */}
        <div className="p-5 bg-white rounded-[18px] shadow-[0_8px_28px_rgba(29,55,49,.07)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#465d58] text-xs font-bold">
            <span>Jatuh Tempo Tagihan</span>
            <Clock className="w-4 h-4 text-[#3F3F46]" />
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-[#18181B]">
              {activeBooking?.currentBillDueDate || 'Tidak Ada Tagihan'}
            </div>
            <div className="text-xs text-[#3F3F46] mt-0.5">
              {activeBooking?.paymentStatus === 'paid' ? 'Tagihan bulan ini lunas' : 'Periksa tagihan yang tersedia'}
            </div>
          </div>
        </div>

        {/* Deposit Jaminan */}
        <div className="p-5 bg-white rounded-[18px] shadow-[0_8px_28px_rgba(29,55,49,.07)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#465d58] text-xs font-bold">
            <span>Deposit Garansi</span>
            <ShieldCheck className="w-4 h-4 text-[#3F3F46]" />
          </div>
          <div className="mt-3">
            <div className="text-xl font-bold text-[#18181B]">
              Rp {totalDeposit.toLocaleString('id-ID')}
            </div>
            <div className="text-xs text-[#3F3F46] mt-0.5">
              Titipan deposit tercatat terpisah
            </div>
          </div>
        </div>
      </div>

      {/* 3. Tab Navigasi Dasbor Penyewa */}
      <div className="flex border-b border-[#E4E4E7] overflow-x-auto text-[14px]">
        {[
          { id: 'saved', label: `Kos Tersimpan (${savedKosIds.length})` },
          { id: 'bookings', label: `Pengajuan & Hunian (${myBookings.length})` },
          { id: 'payments', label: `Tagihan & Kuitansi (${myTransactions.length})` },
          { id: 'disputes', label: `Pengaduan & Bantuan (${myDisputes.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 px-5 border-b-2 -mb-px font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-[#0F766E] text-[#0F766E] font-bold'
                : 'border-transparent text-[#3F3F46] hover:text-[#18181B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4. Konten Tab 1: Pemesanan & Hunian Aktif */}
      {activeTab === 'saved' && <div className="space-y-4">
        {!savedKosIds.length && <p>Belum ada kos tersimpan. Pilih Simpan kos dari pencarian atau detail kos.</p>}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{kostList.filter(k => savedKosIds.includes(k.id)).map(k => <KosCard key={k.id} kos={k} />)}</div>
        {savedKosIds.filter(id => !kostList.some(k => k.id === id)).map(id => <div key={id} className="flex items-center gap-4 rounded-lg bg-white p-4 text-sm"><span>Kos tersimpan sedang tidak tersedia.</span><Button variant="secondary" size="sm" onClick={() => toggleSavedKos(id)}>Hapus dari tersimpan</Button></div>)}
      </div>}
      {activeTab === 'bookings'  && (
        <div className="space-y-4">
          {myBookings.length === 0 ? (
            <div className="bg-white p-12 rounded-[12px] text-center border border-[#E4E4E7] space-y-4 max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-full bg-[#F4F4F5] text-[#3F3F46] flex items-center justify-center mx-auto">
                <Building className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#18181B]">
                  Belum Ada Riwayat Sewa
                </h3>
                <p className="text-xs text-[#3F3F46] mt-1">
                  Mulai cari kos terverifikasi di dekat kampus atau kantor Anda di Kota Tanjungpinang.
                </p>
              </div>
              <Button variant="primary" size="sm" onClick={() => navigate('search')}>
                Mulai Cari Kos Sekarang
              </Button>
            </div>
          ) : (
            myBookings.map((b) => {
              const kos = kostList.find((k) => k.id === b.kosId);
              const roomType = kos?.roomTypes.find((rt) => rt.id === b.roomTypeId);

              const statusMeta = {
                pending: { label: 'Menunggu konfirmasi pemilik', text: 'text-[#a44f0a]', dot: 'bg-[#d97706]' },
                confirmed_waiting_payment: { label: 'Menunggu pembayaran awal', text: 'text-[#0f766e]', dot: 'bg-[#0f766e]' },
                scheduled: { label: 'Sewa terjadwal', text: 'text-[#0f766e]', dot: 'bg-[#0f766e]' },
                cancelling: { label: 'Pembatalan menunggu rekonsiliasi', text: 'text-[#a44f0a]', dot: 'bg-[#d97706]' },
                expired: { label: 'Kedaluwarsa', text: 'text-[#53615f]', dot: 'bg-[#71807d]' },
                active: { label: 'Penghuni aktif', text: 'text-[#147a45]', dot: 'bg-[#159154]' },
                move_out_requested: { label: 'Pengajuan keluar diproses', text: 'text-[#a44f0a]', dot: 'bg-[#d97706]' },
                completed: { label: 'Selesai sewa', text: 'text-[#53615f]', dot: 'bg-[#71807d]' },
                rejected: { label: 'Ditolak pemilik', text: 'text-[#b42318]', dot: 'bg-[#c4322b]' },
                cancelled: { label: 'Dibatalkan', text: 'text-[#53615f]', dot: 'bg-[#71807d]' },
              }[b.status] || { label: b.status, text: 'text-[#53615f]', dot: 'bg-[#71807d]' };

              return (
                <div
                  key={b.id}
                  className="bg-white rounded-[20px] shadow-[0_12px_36px_rgba(29,55,49,.09)] overflow-hidden"
                >
                  {/* Bagian Konten Card */}
                  <div className="p-5 flex flex-col md:flex-row gap-5">
                    {/* Thumbnail Foto Kos */}
                    <div className="w-full md:w-52 h-40 rounded-[14px] bg-[#F4F4F5] shrink-0 overflow-hidden">
                      <img
                        src={kos?.images?.[0] || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600&q=80'}
                        alt={kos?.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Rincian Properti & Sewa */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#3F3F46] mb-2">
                          <span className="font-mono font-bold text-[#18181B]">
                            {b.bookingCode}
                          </span>
                          <span>•</span>
                          <span>
                            Diajukan: {new Date(b.createdAt).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span className={`ml-auto flex items-center gap-1.5 font-bold ${statusMeta.text}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                            {statusMeta.label}
                          </span>
                        </div>

                        <h2 className="text-lg font-bold text-[#18181B] hover:text-[#0F766E] transition-colors cursor-pointer"
                            onClick={() => kos && navigate('detail', { kosId: kos.id })}>
                          {kos?.name || 'Properti Kos'}
                        </h2>

                        <p className="text-xs text-[#3F3F46] mt-1 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#3F3F46] shrink-0" />
                          <span className="truncate">{kos?.address || 'Kota Tanjungpinang'}</span>
                        </p>
                      </div>

                      {/* Detail Kamar & Jadwal */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 text-xs">
                        <div>
                          <span className="text-[#3F3F46] block">Kamar & Tipe</span>
                          <span className="font-semibold text-[#18181B]">
                            {b.roomNumber} ({roomType?.name || 'Standard'})
                          </span>
                        </div>
                        <div>
                          <span className="text-[#3F3F46] block">Mulai Menempati</span>
                          <span className="font-semibold text-[#18181B]">{b.startDate}</span>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <span className="text-[#3F3F46] block">Sewa Bulanan</span>
                          <span className="font-bold text-[#18181B]">
                            Rp {b.monthlyPrice.toLocaleString('id-ID')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Strip Status Tagihan & Escrow - Bebas Label Pudar */}
                  <div className="mx-5 rounded-[12px] bg-[#f6f8f7] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[#3F3F46] font-semibold">Status Tagihan:</span>
                      {b.paymentStatus === 'paid' ? (
                        <span className="text-[#0F7B3A] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Lunas Terverifikasi
                        </span>
                      ) : b.paymentStatus === 'overdue' ? (
                        <span className="text-[#B91C1C] font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Menunggak ({b.currentBillDueDate})
                        </span>
                      ) : (
                        <span className="text-[#78350F] font-bold">
                          Menunggu Pembayaran
                        </span>
                      )}
                    </div>

                    {b.depositAmount > 0 && (
                      <div className="text-[#3F3F46]">
                        Deposit Garansi: <strong className="text-[#18181B]">Rp {b.depositAmount.toLocaleString('id-ID')}</strong> (titipan deposit)
                      </div>
                    )}
                  </div>

                  {/* Aksi & Status Penjelasan */}
                  {b.cancellationResult && <div className="mx-5 my-3"><CancellationSummary result={b.cancellationResult} /></div>}
                  <div className="p-4 sm:p-5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="text-xs text-[#3F3F46] leading-relaxed max-w-xl">
                      {b.status === 'confirmed_waiting_payment' && (
                        <span>
                          Pemesanan telah diterima. Lakukan pembayaran sewa bulan pertama via Midtrans agar kamar resmi dialokasikan.
                        </span>
                      )}
                      {b.leaseStatus === 'aktif' && !['menunggu', 'disetujui'].includes(b.exitStatus) && (
                        <span>
                          Hunian berstatus aktif. Tagihan sewa bulan berikutnya jatuh tempo pada <strong>{b.currentBillDueDate}</strong>.
                        </span>
                      )}
                      {b.status === 'move_out_requested' && (
                        <span>
                          Pengajuan keluar kos ({b.moveOutDate}) sedang ditinjau pemilik untuk pemeriksaan fisik kamar & pencairan sisa deposit.
                        </span>
                      )}
                      {b.exitStatus === 'ditarik' && <p>Pengajuan keluar telah ditarik. Sewa tetap berjalan.</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {/* Bayar Sekarang */}
                      {(b.status === 'pending' || (b.status === 'scheduled' && b.startDate > jakartaToday())) && <Button variant="secondary" size="sm" onClick={() => cancelBooking(b.id)}>
                        {b.status === 'scheduled' ? 'Batalkan sewa terjadwal' : 'Batalkan pengajuan'}
                      </Button>}
                      {b.status === 'confirmed_waiting_payment' && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => cancelBooking(b.id)}
                          >
                            Batalkan
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            icon={CreditCard}
                            onClick={() => openModal('midtrans', { booking: b, kos })}
                          >
                            Bayar Tagihan
                          </Button>
                        </>
                      )}

                      {/* Ajukan Keluar */}
                      {b.leaseStatus === 'aktif' && b.exitStatus === 'menunggu' && (
                        <Button variant="secondary" size="sm" disabled={busy} onClick={() => withdrawMoveOut(b.id, b.exitRequestId)}>
                          Tarik Pengajuan Keluar
                        </Button>
                      )}
                      {b.leaseStatus === 'aktif' && !['menunggu', 'disetujui'].includes(b.exitStatus) && (
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={LogOut}
                          onClick={() => openModal('moveOut', { booking: b })}
                        >
                          Ajukan Berhenti Sewa
                        </Button>
                      )}

                      {b.depositReturnStatus && <p className="text-[12px] text-[#71717A]">Deposit: {b.depositReturnStatus.replaceAll('_', ' ')} {b.depositEvidenceUrl && <a href={b.depositEvidenceUrl} target="_blank" rel="noopener noreferrer" className="text-[#0F766E] underline">Bukti transfer</a>}</p>}
                      {/* Ulasan */}
                      {b.status === 'completed' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Star}
                          onClick={() =>
                            openModal('review', {
                              bookingId: b.id,
                              kosId: b.kosId,
                              kosName: kos?.name,
                            })
                          }
                        >
                          Beri Ulasan
                        </Button>
                      )}

                      {/* Bantuan / Sengketa */}
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={MessageSquare}
                        onClick={() =>
                          openModal('dispute', {
                            bookingId: b.id,
                            transactionId: b.bookingCode,
                            kosName: kos?.name,
                            reportedUserId: b.ownerId,
                            reportedUserName: 'Pemilik Kos',
                          })
                        }
                      >
                        Bantuan
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'payments' && <section className="space-y-4">
        <h2 className="text-[18px] font-semibold">Tagihan sewa</h2>
        {invoices.filter(i => i.status !== 'lunas').map(i => { const booking = myBookings.find(b => b.id === i.bookingId); return <div key={i.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#E4E4E7] bg-white p-5"><div><strong>{i.kind === 'awal' ? 'Tagihan awal' : 'Sewa bulanan'} {i.period}</strong><p className="text-[13px] text-[#71717A] mt-1">Jatuh tempo {localDate(i.dueAt)}. Status {i.status.replaceAll('_', ' ')}</p><p className="font-semibold mt-2">{rupiah(i.amount)}</p></div>{booking && <Button disabled={i.status !== 'belum_lunas'} onClick={() => openModal('midtrans', { booking, invoice: i })}>Bayar tagihan ini</Button>}</div>; })}
        {!invoices.some(i => i.status !== 'lunas') && <p className="text-[13px] text-[#71717A]">Tidak ada tagihan yang belum lunas.</p>}
        <div className="flex gap-3"><Button variant="secondary" size="sm" onClick={() => window.location.assign('/api/reports?format=pdf')}>Unduh laporan PDF</Button><Button variant="secondary" size="sm" onClick={() => window.location.assign('/api/reports?format=xlsx')}>Unduh Excel</Button></div>
      </section>}

      {/* 5. Konten Tab 2: Tagihan Bulanan & Kuitansi Digital */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="bg-white rounded-[12px] border border-[#E4E4E7] overflow-hidden">
            <div className="p-4 border-b border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#18181B]">Riwayat Pembayaran & Kuitansi Elektronik</h3>
                <p className="text-xs text-[#3F3F46]">Pembayaran dan kuitansi yang tercatat pada server.</p>
              </div>
              <span className="text-xs font-semibold text-[#3F3F46]">
                {myTransactions.length} Transaksi
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#F8FAFC] text-[#3F3F46] text-xs font-semibold border-b border-[#E4E4E7]">
                  <tr>
                    <th className="p-3.5">No. Invoice</th>
                    <th className="p-3.5">Periode Sewa</th>
                    <th className="p-3.5">Metode Bayar</th>
                    <th className="p-3.5 text-right">Total Bayar</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {myTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-[#3F3F46]">
                        Belum ada riwayat transaksi pembayaran sewa.
                      </td>
                    </tr>
                  ) : (
                    myTransactions.map((trx) => (
                      <tr key={trx.id} className="hover:bg-[#FAFAFA] transition-colors">
                        <td className="p-3.5 font-mono font-bold text-[#18181B]">
                          {trx.invoiceNumber}
                        </td>
                        <td className="p-3.5 text-[#27272A]">{trx.monthPeriod}</td>
                        <td className="p-3.5 text-[#3F3F46]">{trx.paymentMethod}</td>
                        <td className="p-3.5 text-right font-bold text-[#18181B]">
                          Rp {trx.totalAmount.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3.5 text-center">
                          <span className="text-xs font-bold text-[#0F7B3A]">
                            Lunas
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={Receipt}
                            onClick={() => openModal('receipt', { transaction: trx })}
                          >
                            Lihat Kuitansi
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. Konten Tab 3: Pengaduan & Bantuan Sengketa */}
      {activeTab === 'disputes' && (
        <div className="space-y-4">
          {myDisputes.length === 0 ? (
            <div className="bg-white p-12 rounded-[12px] text-center border border-[#E4E4E7] space-y-3 max-w-lg mx-auto">
              <div className="w-10 h-10 rounded-full bg-[#F4F4F5] text-[#3F3F46] flex items-center justify-center mx-auto">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-[#18181B]">
                Tidak Ada Sengketa Aktif
              </h3>
              <p className="text-xs text-[#3F3F46]">
                Semua transaksi hunian Anda berjalan tertib. Jika Anda mengalami kendala pemotongan deposit sepihak atau fasilitas rusak, ajukan penanganan pengaduan melalui Pusat Bantuan.
              </p>
            </div>
          ) : (
            myDisputes.map((d) => (
              <div
                key={d.id}
                className="bg-white rounded-[12px] border border-[#E4E4E7] p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E4E4E7] gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#18181B]">
                      {d.category}
                    </span>
                    <span className="text-xs font-semibold text-[#3F3F46]">
                      ({d.status === 'resolved' ? 'Selesai' : d.status === 'rejected' ? 'Ditolak' : 'Sedang Ditinjau'})
                    </span>
                  </div>
                  <span className="text-xs text-[#3F3F46]">
                    Diajukan: {new Date(d.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <div className="text-xs sm:text-sm space-y-2">
                  <p className="text-[#27272A] leading-relaxed">{d.description}</p>
                  {d.adminNotes && (
                    <div className="p-3 bg-[#F4F4F5] rounded-[8px] border border-[#E4E4E7] space-y-1">
                      <div className="font-semibold text-xs text-[#18181B]">
                        Catatan Mediasi Admin:
                      </div>
                      <div className="text-xs text-[#3F3F46]">{d.adminNotes}</div>
                    </div>
                  )}
                </div>
                <ComplaintThread dispute={d} />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
