import FinancePanel from '../components/admin/FinancePanel';
import ComplaintThread from '../components/common/ComplaintThread';
import CancellationSummary from '../components/booking/CancellationSummary';
import ListingAppeal from '../components/owner/ListingAppeal';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import {
  Building2,
  DollarSign,
  Users,
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Clock,
  Printer,
  FileSpreadsheet,
  Download,
  ShieldCheck,
  Send,
  LogOut,
} from 'lucide-react';

export default function OwnerDashboardPage() {
  const {
    currentUser,
    disputes,
    kostList,
    listingAppeals,
    bookings,
    transactions,
    respondBooking,
    deleteKos,
    toggleKosVisibility,
    sendLateWarning,
    terminateLease,
    openModal,
    showToast,
    ownerTab: activeTab,
    setOwnerTab: setActiveTab,
  } = useApp();

  if (!currentUser || currentUser.role !== 'owner') {
    return (
      <div className="max-w-[1280px] mx-auto p-12 text-center">
        <p className="text-[#3F3F46]">Silakan masuk sebagai Pemilik Kos untuk mengakses halaman ini.</p>
      </div>
    );
  }

  // Owner's properties
  const myKosts = kostList.filter((k) => k.ownerId === currentUser.id);
  const myKosIds = myKosts.map((k) => k.id);
  const latestAppeals = new Map();
  if (activeTab === 'my-kos') {
    for (const appeal of listingAppeals) {
      if (!latestAppeals.has(appeal.kosId)) latestAppeals.set(appeal.kosId, appeal);
    }
  }

  // Owner's bookings & tenants
  const myBookings = bookings.filter((b) => myKosIds.includes(b.kosId) || b.ownerId === currentUser.id);
  const pendingBookings = myBookings.filter((b) => b.status === 'pending');
  const cancelledBookings = myBookings.filter(b => b.status === 'cancelled' && b.cancellationResult);
  const activeTenants = myBookings.filter(
    (b) => ['active', 'scheduled', 'move_out_requested', 'completed'].includes(b.status)
  );
  const overdueTenants = activeTenants.filter(
    (b) => b.currentBillStatus === 'overdue' || b.currentBillStatus === 'overdue'
  );

  // Financial calculations (FR-31, FR-42)
  const myTransactions = transactions.filter(
    (t) => myKosIds.includes(t.kosId) || t.ownerId === currentUser.id
  );
  const totalGrossRevenue = myTransactions.reduce((sum, t) => sum + (t.subtotalRent || 0), 0);
  const totalPlatformFees = myTransactions.reduce((sum, t) => sum + (t.platformFee || 0), 0);
  const totalNetPayout = myTransactions.filter(t => t.status === 'success').reduce((sum, t) => sum + (t.ownerNetEntitlement || 0), 0);

  // Occupancy rate calculation (FR-42)
  const totalRooms = myKosts.reduce(
    (sum, k) => sum + k.roomTypes.reduce((s, rt) => s + rt.totalRooms, 0),
    0
  );
  const totalOccupied = myKosts.reduce(
    (sum, k) => sum + k.roomTypes.reduce((s, rt) => s + rt.occupiedRooms, 0),
    0
  );
  const occupancyRate = totalRooms > 0 ? Math.round((totalOccupied / totalRooms) * 100) : 0;

  const handleExport = format => { window.location.assign(`/api/reports?format=${format === 'excel' ? 'xlsx' : format}`); };

  return (
    <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-7 lg:px-8 py-8 space-y-8">
      {/* Header Pemilik & Aksi Tambah Kos */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#18181B] tracking-tight">
            Dasbor Pengelolaan Pemilik Kos
          </h1>
          <p className="text-[13px] text-[#27272A] mt-0.5">
            Selamat datang, <strong>{currentUser.name}</strong>: Kelola properti, pemesanan, dan laporan sewa
          </p>
        </div>

        <Button
          variant="primary"
          icon={Plus}
          onClick={() => openModal('kosForm')}
        >
          Daftarkan Kos Baru
        </Button>
      </div>

      {/* Ringkasan Kartu Atas (DESIGN.md §8.4) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Kos */}
        <div className="p-5 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between text-[#3F3F46] text-[13px]">
            <span>Total Properti Kos</span>
            <Building2 className="w-4 h-4 text-[#0F766E]" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-[#18181B]">
            {myKosts.length} Kos
          </div>
          <div className="mt-1 text-[12px] text-[#3F3F46]">
            {myKosts.filter((k) => k.status === 'verified').length} Tayang Aktif
          </div>
        </div>

        {/* Tingkat Hunian (FR-42) */}
        <div className="p-5 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between text-[#3F3F46] text-[13px]">
            <span>Tingkat Hunian (Okupansi)</span>
            <Users className="w-4 h-4 text-[#0F766E]" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-[#18181B]">
            {occupancyRate}%
          </div>
          <div className="mt-1 text-[12px] text-[#3F3F46]">
            {totalOccupied} terisi dari {totalRooms} total kamar
          </div>
        </div>

        {/* Pendapatan Bersih (FR-31) */}
        <div className="p-5 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between text-[#3F3F46] text-[13px]">
            <span>Hak Pendapatan Sewa</span>
            <DollarSign className="w-4 h-4 text-[#0F7B3A]" />
          </div>
          <div className="mt-2 text-[22px] font-bold text-[#0F7B3A]">
            Rp {totalNetPayout.toLocaleString('id-ID')}
          </div>
          <div className="mt-1 text-[11px] text-[#3F3F46]">
            Hak pendapatan setelah komisi (Rp {totalPlatformFees.toLocaleString('id-ID')})
          </div>
        </div>

        {/* Penyewa Menunggak (FR-34) */}
        <div className="p-5 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between text-[#3F3F46] text-[13px]">
            <span>Penyewa Menunggak</span>
            <AlertTriangle className="w-4 h-4 text-[#92400E]" />
          </div>
          <div className="mt-2 text-[26px] font-bold text-[#92400E]">
            {overdueTenants.length} Orang
          </div>
          <div className="mt-1 text-[12px] text-[#92400E]">
            {overdueTenants.length > 0 ? 'Perlu tindakan peringatan sewa' : 'Semua pembayaran lancar'}
          </div>
        </div>
      </div>

      {/* Navigation Tabs (DESIGN.md §7.7) */}
      <div className="flex border-b border-[#E4E4E7] overflow-x-auto text-[14px]">
        {[
          { id: 'summary', label: 'Laporan & Keuangan' },
          { id: 'my-kos', label: `Kos Saya (${myKosts.length})` },
          { id: 'bookings', label: `Pemesanan Masuk (${pendingBookings.length})` },
          { id: 'tenants', label: `Penghuni Aktif (${activeTenants.length})` },
          { id: 'transactions', label: `Riwayat Transaksi (${myTransactions.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 px-5 border-b-2 -mb-px font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-[#0F766E] text-[#18181B] font-bold'
                : 'border-transparent text-[#3F3F46] hover:text-[#18181B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Laporan Keuangan & Okupansi (FR-42, FR-43) */}
      {activeTab === 'summary' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[18px] font-bold text-[#18181B]">
                Laporan Keuangan Bulanan & Okupansi Properti
              </h2>
              <p className="text-[13px] text-[#27272A]">
                Rincian omzet, potongan komisi sesuai transaksi, dan daftar penghuni menunggak.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={Printer}
                onClick={() => handleExport('pdf')}
              >
                Cetak / Ekspor PDF
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={() => handleExport('excel')}
              >
                Ekspor Excel
              </Button>
            </div>
          </div>

          {/* Tabel Rincian Keuangan per Properti */}
          <div className="bg-white rounded-[12px] border border-[#E4E4E7] overflow-hidden">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F4F4F5] text-[#18181B] text-[12px] font-semibold border-b border-[#E4E4E7]">
                <tr>
                  <th className="p-3.5">Nama Properti Kos</th>
                  <th className="p-3.5">Kecamatan</th>
                  <th className="p-3.5 text-center">Kapasitas Kamar</th>
                  <th className="p-3.5 text-center">Okupansi</th>
                  <th className="p-3.5 text-right">Pendapatan Kotor</th>
                  <th className="p-3.5 text-right">Komisi Platform</th>
                  <th className="p-3.5 text-right">Pendapatan Bersih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {myKosts.map((kos) => {
                  const cap = kos.roomTypes.reduce((s, rt) => s + rt.totalRooms, 0);
                  const occ = kos.roomTypes.reduce((s, rt) => s + rt.occupiedRooms, 0);
                  const rate = cap > 0 ? Math.round((occ / cap) * 100) : 0;

                  const kosTrx = myTransactions.filter((t) => t.kosId === kos.id);
                  const gross = kosTrx.reduce((s, t) => s + t.subtotalRent, 0);
                  const fee = kosTrx.reduce((s, t) => s + t.platformFee, 0);
                  const net = gross - fee;

                  return (
                    <tr key={kos.id} className="hover:bg-[#FAFAFA]">
                      <td className="p-3.5 font-bold text-[#18181B]">{kos.name}</td>
                      <td className="p-3.5 text-[#3F3F46]">{kos.district}</td>
                      <td className="p-3.5 text-center">{cap} Kamar</td>
                      <td className="p-3.5 text-center font-medium">
                        <span className={rate >= 70 ? 'text-[#0F7B3A]' : 'text-[#92400E]'}>
                          {occ}/{cap} ({rate}%)
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-medium">
                        Rp {gross.toLocaleString('id-ID')}
                      </td>
                      <td className="p-3.5 text-right text-[#92400E] font-mono">
                        - Rp {fee.toLocaleString('id-ID')}
                      </td>
                      <td className="p-3.5 text-right font-bold text-[#0F7B3A]">
                        Rp {net.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Daftar Tunggakan Sewa (FR-34) */}
          <div className="bg-white rounded-[12px] border border-[#E4E4E7] p-5 space-y-4">
            <div className="flex items-center gap-2 text-[#B91C1C]">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <h3 className="text-[16px] font-bold">
                Daftar Penghuni Menunggak Pembayaran
              </h3>
            </div>
            <p className="text-[13px] text-[#27272A]">
              Sistem memberikan fasilitas peringatan berjenjang dan opsi pemutusan sewa bila batas keterlambatan terlampaui.
            </p>

            {overdueTenants.length === 0 ? (
              <div className="p-4 bg-[#DCFCE7] text-[#0F7B3A] rounded-[8px] text-[13px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Tidak ada penghuni yang menunggak sewa saat ini. Semua pembayaran tepat waktu!</span>
              </div>
            ) : (
              <div className="space-y-3">
                {overdueTenants.map((b) => (
                  <div key={b.id} className="p-4 bg-[#FAFAFA] rounded-[8px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-[14px] text-[#18181B]">
                        {b.roomNumber}, Kode: {b.bookingCode}
                      </div>
                      <div className="text-[12px] text-[#B91C1C] mt-0.5">
                        Jatuh Tempo: {b.currentBillDueDate}, Keterlambatan: 12 Hari
                      </div>
                      <div className="text-[12px] text-[#3F3F46]">
                        Tagihan Tertunggak: Rp {b.monthlyPrice.toLocaleString('id-ID')}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={Send}
                        onClick={() => sendLateWarning(b.id)}
                      >
                        Kirim Peringatan
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => terminateLease(b.id)}
                      >
                        Putus Sewa
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Kos Saya (FR-08 s.d. FR-13) */}
      {activeTab === 'my-kos' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {myKosts.map((kos) => {
              const totalCap = kos.roomTypes.reduce((s, rt) => s + rt.totalRooms, 0);
              const totalOcc = kos.roomTypes.reduce((s, rt) => s + rt.occupiedRooms, 0);
              const avail = kos.roomTypes.reduce((sum, rt) => sum + rt.availableRooms, 0);
              const appeal = latestAppeals.get(kos.id);

              return (
                <div
                  key={kos.id}
                  className="bg-white rounded-[12px] border border-[#E4E4E7] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[17px] font-bold text-[#18181B]">
                          {kos.name}
                        </h3>
                      </div>
                      <div className="text-[12px] text-[#3F3F46] mt-0.5">
                        {kos.address}, {kos.district}
                      </div>
                    </div>
                  </div>
                  {(kos.status === 'taken_down' || appeal) && <ListingAppeal kos={kos} appeal={appeal} />}
                  {kos.status === 'archived' && <p className="text-sm font-semibold">Diarsipkan</p>}

                  {/* Room status */}
                  <div className="p-3 bg-[#F4F4F5] rounded-[8px] flex items-center justify-between text-[13px]">
                    <div>
                      <span className="text-[#3F3F46]">Ketersediaan Kamar: </span>
                      <span className="font-bold text-[#0F766E]">{avail} Tersedia</span>
                      <span className="text-[#3F3F46]"> ({totalOcc} Terisi dari {totalCap} Kamar)</span>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  {!['taken_down', 'archived'].includes(kos.status) && <div className="pt-2 border-t border-[#E4E4E7] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={Edit}
                        onClick={() => openModal('kosForm', { kos })}
                      >
                        Ubah Data
                      </Button>
                      {['verified', 'inactive'].includes(kos.status) && <Button
                        variant="ghost"
                        size="sm"
                        icon={kos.status === 'verified' ? EyeOff : Eye}
                        onClick={() => toggleKosVisibility(kos.id)}
                      >
                        {kos.status === 'verified' ? 'Sembunyikan' : 'Tayangkan'}
                      </Button>}
                    </div>

                    <Button
                      variant="danger"
                      size="sm"
                      icon={Trash2}
                      onClick={() => deleteKos(kos.id)}
                    >
                      Hapus
                    </Button>
                  </div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Pemesanan Masuk (FR-21) */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {pendingBookings.length === 0 ? (
            <div className="bg-white p-12 rounded-[12px] text-center border border-[#E4E4E7] space-y-2">
              <Clock className="w-10 h-10 text-[#3F3F46] mx-auto" />
              <h3 className="text-[16px] font-bold text-[#18181B]">
                Tidak Ada Pemesanan yang Menunggu
              </h3>
              <p className="text-[13px] text-[#27272A]">
                Semua pemesanan calon penyewa telah Anda konfirmasi.
              </p>
            </div>
          ) : (
            pendingBookings.map((b) => {
              const kos = kostList.find((k) => k.id === b.kosId);
              const roomType = kos?.roomTypes.find((rt) => rt.id === b.roomTypeId);

              return (
                <div
                  key={b.id}
                  className="bg-white rounded-[12px] border border-[#E4E4E7] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E4E4E7] gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[14px] font-bold text-[#18181B]">
                          {b.bookingCode}
                        </span>
                      </div>
                      <div className="text-[12px] text-[#3F3F46] mt-0.5">
                        Properti: <strong>{kos?.name}</strong>, {roomType?.name}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[18px] font-bold text-[#18181B]">
                        Rp {b.monthlyPrice.toLocaleString('id-ID')}
                        <span className="text-[12px] text-[#3F3F46] font-normal"> /bln</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                    <div>
                      <div className="text-[#3F3F46]">Rencana Tanggal Masuk:</div>
                      <div className="font-semibold text-[#18181B]">{b.startDate}</div>
                    </div>
                    <div>
                      <div className="text-[#3F3F46]">Catatan Calon Penyewa:</div>
                      <div className="text-[#18181B] italic">"{b.notes || 'Tidak ada catatan'}"</div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E4E4E7] flex justify-end gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => respondBooking(b.id, 'reject', 'Kamar saat ini telah terisi penuh.')}
                    >
                      Tolak Pemesanan
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={CheckCircle2}
                      onClick={() => respondBooking(b.id, 'accept')}
                    >
                      Terima Pemesanan (Tahan Kamar 24 Jam)
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'bookings' && cancelledBookings.length > 0 && <section className="space-y-4" aria-label="Riwayat pembatalan">
        <h2 className="text-[18px] font-semibold">Riwayat pembatalan</h2>
        {cancelledBookings.map(b => <div key={b.id} className="space-y-3 rounded-[12px] border border-[#E4E4E7] bg-white p-5">
          <h3 className="font-semibold">{b.bookingCode} — {b.tenantName}</h3>
          <CancellationSummary result={b.cancellationResult} />
        </div>)}
      </section>}
      {activeTab === 'transactions' && <FinancePanel />}

      {activeTab === 'tenants' && disputes.length > 0 && <section className="space-y-4"><h2 className="text-[18px] font-semibold">Pengaduan dan klarifikasi</h2>{disputes.map(d => <div key={d.id} className="rounded-[12px] bg-white border border-[#E4E4E7] p-5 space-y-3"><h3 className="font-semibold">{d.kosName}</h3><p className="text-[13px]">{d.description}</p><p className="text-[12px] text-[#71717A]">{d.adminNotes}</p><ComplaintThread dispute={d} /></div>)}</section>}
      {/* Tab 4: Penghuni Aktif & Selesai (FR-32, FR-33) */}
      {activeTab === 'tenants' && (
        <div className="space-y-4">
          {activeTenants.length === 0 ? (
            <div className="bg-white p-12 rounded-[12px] text-center border border-[#E4E4E7]">
              <p className="text-[#3F3F46]">Belum ada penghuni kamar aktif saat ini.</p>
            </div>
          ) : (
            activeTenants.map((b) => {
              const kos = kostList.find((k) => k.id === b.kosId);

              return (
                <div
                  key={b.id}
                  className="bg-white rounded-[12px] border border-[#E4E4E7] p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#E4E4E7] gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[15px] text-[#18181B]">
                        {b.roomNumber}, {kos?.name}
                      </span>
                    </div>

                    <div className="text-[13px] font-medium text-[#3F3F46]">
                      Mulai: {b.startDate}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
                    <div>
                      <div className="text-[#3F3F46]">Deposit Tersimpan:</div>
                      <div className="font-bold text-[#18181B]">
                        Rp {b.depositAmount.toLocaleString('id-ID')}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#3F3F46]">Status Jatuh Tempo:</div>
                      <div className="font-semibold text-[#18181B]">
                        {b.currentBillDueDate}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#3F3F46]">Status Tagihan:</div>
                      <div>
                        {b.currentBillStatus === 'overdue' ? (
                          <span className="text-[#B91C1C] font-bold">Menunggak</span>
                        ) : (
                          <span className="text-[#0F7B3A] font-semibold">Lunas</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3"><Button size="sm" variant="ghost" onClick={() => openModal('dispute', { bookingId: b.id, transactionId: b.bookingCode, kosName: kos?.name, reportedUserId: b.tenantId, reportedUserName: b.tenantName })}>Ajukan pengaduan</Button></div>
                  {/* Move out refund action */}
                  {['active', 'scheduled', 'move_out_requested', 'completed'].includes(b.status) && (
                    <div className="pt-3 border-t border-[#0F766E] bg-[#0F766E] -mx-5 -mb-5 p-4 rounded-b-[12px] flex items-center justify-between">
                      <div className="text-[13px] text-white">
                        <strong>Pengajuan Keluar:</strong> Tanggal {b.moveOutDate}. Alasan: "{b.moveOutReason}"
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="bg-white! hover:bg-[#F0FDFA]! active:bg-[#CCFBF1]!"
                        onClick={() => openModal('moveOutRefund', { booking: b })}
                      >
                        Kelola keluar dan deposit
                      </Button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 5: Riwayat Transaksi & Komisi Platform (FR-31) */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-[12px] border border-[#E4E4E7] overflow-hidden">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#F4F4F5] text-[#18181B] text-[12px] font-semibold border-b border-[#E4E4E7]">
              <tr>
                <th className="p-3.5">No. Invoice</th>
                <th className="p-3.5">Deskripsi Periode</th>
                <th className="p-3.5">Metode Bayar</th>
                <th className="p-3.5 text-right">Nilai Sewa</th>
                <th className="p-3.5 text-right">Potongan Komisi</th>
                <th className="p-3.5 text-right">Dana Masuk ke Pemilik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7]">
              {myTransactions.map((trx) => (
                <tr key={trx.id} className="hover:bg-[#FAFAFA]">
                  <td className="p-3.5 font-mono font-semibold text-[#18181B]">
                    {trx.invoiceNumber}
                  </td>
                  <td className="p-3.5 text-[#27272A]">{trx.monthPeriod}</td>
                  <td className="p-3.5 text-[#3F3F46]">{trx.paymentMethod}</td>
                  <td className="p-3.5 text-right font-medium">
                    Rp {trx.subtotalRent.toLocaleString('id-ID')}
                  </td>
                  <td className="p-3.5 text-right text-[#92400E] font-mono">
                    - Rp {trx.platformFee.toLocaleString('id-ID')}
                  </td>
                  <td className="p-3.5 text-right font-bold text-[#0F7B3A]">
                    Rp {trx.ownerNetPayout.toLocaleString('id-ID')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
