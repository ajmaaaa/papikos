import FinancePanel from '../components/admin/FinancePanel';
import ComplaintThread from '../components/common/ComplaintThread';
import ListingManagement from '../components/admin/ListingManagement';
import ListingAppeals from '../components/admin/ListingAppeals';
import DecisionReasonModal from '../components/admin/DecisionReasonModal';
import ListingPhoto from '../components/listing/ListingPhoto';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import { localDate } from '../lib/domain';
import {
  Shield,
  Users,
  Building2,
  DollarSign,
  Star,
  Scale,
  CheckCircle2,
  XCircle,
  Eye,
  AlertTriangle,
  FileText,
  Search,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const {
    currentUser,
    users,
    kostList,
    listingAppeals,
    transactions,
    reviews,
    disputes,
    settings,
    verifyKos,
    toggleUserStatus,
    moderateReview,
    openModal,
    resolveDispute,
    showToast,
    adminTab: activeTab,
    setAdminTab: setActiveTab,
  } = useApp();

  // Admin Verification Reject Modal State
  const [rejectModalKosId, setRejectModalKosId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Review moderation modal state
  const [reviewDecision, setReviewDecision] = useState(null);

  // Dispute resolution state
  const [selectedDisputeId, setSelectedDisputeId] = useState(null);
  const [disputeNotes, setDisputeNotes] = useState('');
  const [disputeStatusAction, setDisputeStatusAction] = useState('resolved');

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-[1280px] mx-auto p-12 text-center">
        <p className="text-[#3F3F46]">Halaman ini khusus untuk Administrator PAPIKOS.</p>
      </div>
    );
  }

  // Calculated Platform Stats (FR-44)
  const pendingKosts = kostList.filter((k) => k.status === 'pending');
  const verifiedKosts = kostList.filter((k) => k.status === 'verified');
  const realTransactions = transactions.filter(t => !t.isDemo);
  const totalVolume = realTransactions.reduce((sum, t) => sum + t.totalAmount, 0);
  const totalCommissionRevenue = realTransactions.reduce((sum, t) => sum + t.platformFee, 0);
  const verifiedPhones = users.filter(u => u.isPhoneVerified).length;
  const visibleReviews = reviews.filter(r => r.isVisible);
  const averageRating = visibleReviews.length ? visibleReviews.reduce((sum, r) => sum + r.rating, 0) / visibleReviews.length : null;
  const openDisputes = disputes.filter((d) => d.status === 'in_review');
  const listingNames = activeTab === 'reviews' ? new Map(kostList.map(kos => [kos.id, kos.name])) : null;
  const selectedDispute = disputes.find(dispute => dispute.id === selectedDisputeId);

  const handleApproveKos = (kosId) => {
    verifyKos(kosId, 'verified');
  };

  const handleRejectKosSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModalKosId) return;
    if (!await verifyKos(rejectModalKosId, 'rejected', rejectReason)) return;
    setRejectModalKosId(null);
    setRejectReason('');
  };

  const handleResolveDisputeSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDisputeId) return;
    if (!await resolveDispute(selectedDisputeId, disputeStatusAction, disputeNotes)) return;
    setSelectedDisputeId(null);
    setDisputeNotes('');
  };

  return (
    <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-7 lg:px-8 py-8 space-y-8">
      {/* Header Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E4E4E7] gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[26px] font-extrabold text-[#18181B] tracking-tight">
              Pusat Kendali Administrator Sistem
            </h1>
          </div>
          <p className="text-[13px] text-[#27272A] mt-0.5">
            Verifikasi properti kos, manajemen akun pengguna, moderasi ulasan, dan mediasi sengketa transaksi
          </p>
        </div>
      </div>

      <div className="flex gap-3"><Button variant="secondary" size="sm" onClick={() => window.location.assign('/api/reports?format=pdf')}>Unduh laporan PDF</Button><Button variant="secondary" size="sm" onClick={() => window.location.assign('/api/reports?format=xlsx')}>Unduh Excel</Button></div>
      {activeTab === 'stats' && <FinancePanel />}

      {/* Ringkasan Angka Besar Platform (FR-44 & DESIGN.md §8.5) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Pengguna */}
        <div className="p-4 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between text-[#3F3F46] text-[12px]">
            <span>Total Pengguna</span>
            <Users className="w-4 h-4 text-[#0F766E]" />
          </div>
          <div className="mt-2 text-[24px] font-bold text-[#18181B]">
            {users.length}
          </div>
          <div className="text-[11px] text-[#0F7B3A] mt-0.5">
            {users.filter((u) => u.status === 'active').length} akun aktif
          </div>
        </div>

        {/* Antrean Verifikasi Kos */}
        <div className="p-4 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between text-[#3F3F46] text-[12px]">
            <span>Antrean Kos Baru</span>
            <Building2 className="w-4 h-4 text-[#92400E]" />
          </div>
          <div className="mt-2 text-[24px] font-bold text-[#92400E]">
            {pendingKosts.length} Properti
          </div>
          <div className="text-[11px] text-[#3F3F46] mt-0.5">
            {verifiedKosts.length} Kos Tayang Aktif
          </div>
        </div>

        {/* Volume Transaksi Sewa */}
        <div className="p-4 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between text-[#3F3F46] text-[12px]">
            <span>Volume Transaksi</span>
            <DollarSign className="w-4 h-4 text-[#0F766E]" />
          </div>
          <div className="mt-2 text-[20px] font-bold text-[#18181B]">
            Rp {totalVolume.toLocaleString('id-ID')}
          </div>
          <div className="text-[11px] text-[#3F3F46] mt-0.5">
            {realTransactions.length} transaksi Midtrans
          </div>
        </div>

        {/* Komisi Platform */}
        <div className="p-4 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between text-[#3F3F46] text-[12px]">
            <span>Komisi platform</span>
            <DollarSign className="w-4 h-4 text-[#0F7B3A]" />
          </div>
          <div className="mt-2 text-[20px] font-bold text-[#0F7B3A]">
            Rp {totalCommissionRevenue.toLocaleString('id-ID')}
          </div>
          <div className="text-[11px] text-[#3F3F46] mt-0.5">
            Pendapatan Marketplace
          </div>
        </div>

        {/* Sengketa Aktif */}
        <div className="p-4 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between text-[#3F3F46] text-[12px]">
            <span>Sengketa Terbuka</span>
            <Scale className="w-4 h-4 text-[#B91C1C]" />
          </div>
          <div className="mt-2 text-[24px] font-bold text-[#B91C1C]">
            {openDisputes.length} Kasus
          </div>
          <div className="text-[11px] text-[#3F3F46] mt-0.5">
            Perlu mediasi Admin
          </div>
        </div>
      </div>

      {/* Navigation Tabs (DESIGN.md §7.7) */}
      <div className="flex border-b border-[#E4E4E7] overflow-x-auto text-[14px]">
        {[
          { id: 'stats', label: 'Ringkasan & Metrik' },
          { id: 'verification', label: `Verifikasi Kos (${pendingKosts.length})` },
          { id: 'listings', label: `Kelola Kos (${kostList.length})` },
          { id: 'listing-appeals', label: `Banding Kos (${listingAppeals.filter(appeal => appeal.status === 'pending').length})` },
          { id: 'users', label: `Kelola Pengguna (${users.length})` },
          { id: 'reviews', label: `Moderasi Ulasan (${reviews.length})` },
          { id: 'disputes', label: `Resolusi Sengketa (${openDisputes.length})` },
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

      {/* Tab 1: Metrik Platform (FR-44) */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="bg-white rounded-[12px] border border-[#E4E4E7] p-6 space-y-4">
            <h2 className="text-[18px] font-bold text-[#18181B]">
              Kinerja Ekosistem Marketplace Kost Tanjungpinang
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-[13px]">
              <div className="p-4 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
                <div className="font-semibold text-[#18181B]">Distribusi Wilayah Kos:</div>
                <div className="space-y-1 text-[#3F3F46]">
                  <div>Bukit Bestari: {kostList.filter((k) => k.district === 'Bukit Bestari').length} Properti</div>
                  <div>Tanjungpinang Timur: {kostList.filter((k) => k.district === 'Tanjungpinang Timur').length} Properti</div>
                  <div>Tanjungpinang Kota: {kostList.filter((k) => k.district === 'Tanjungpinang Kota').length} Properti</div>
                  <div>Tanjungpinang Barat: {kostList.filter((k) => k.district === 'Tanjungpinang Barat').length} Properti</div>
                </div>
              </div>

              <div className="p-4 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
                <div className="font-semibold text-[#18181B]">Verifikasi Kontak</div>
                <div className="text-[#3F3F46]">{verifiedPhones} dari {users.length} akun memiliki nomor HP terverifikasi.</div>
              </div>

              <div className="p-4 rounded-[8px] bg-[#FAFAFA] border border-[#E4E4E7] space-y-2">
                <div className="font-semibold text-[#18181B]">Integritas Transaksi:</div>
                <div className="space-y-1 text-[#3F3F46]">
                  <div>Midtrans: {settings.paymentConfigured ? 'Dikonfigurasi' : 'Belum dikonfigurasi'}</div>
                  <div>Kuitansi tercatat: {realTransactions.length}</div>
                  <div>Sengketa menunggu mediasi: {openDisputes.length}</div>
                  <div>Rating rata-rata: {averageRating === null ? 'Belum ada ulasan' : `${averageRating.toLocaleString('id-ID', { maximumFractionDigits: 1 })} / 5`}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'listings' && <ListingManagement />}
      {activeTab === 'listing-appeals' && <ListingAppeals />}

      {/* Tab 2: Verifikasi Kos Baru (FR-14) */}
      {activeTab === 'verification' && (
        <div className="space-y-4">
          {pendingKosts.length === 0 ? (
            <div className="bg-white p-12 rounded-[12px] text-center border border-[#E4E4E7] space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#0F7B3A] mx-auto" />
              <h3 className="text-[16px] font-bold text-[#18181B]">
                Semua Pendaftaran Kos Telah Diverifikasi
              </h3>
              <p className="text-[13px] text-[#27272A]">
                Tidak ada antrean properti baru yang menunggu persetujuan saat ini.
              </p>
            </div>
          ) : (
            pendingKosts.map((kos) => (
              <div
                key={kos.id}
                className="bg-white rounded-[12px] border border-[#E4E4E7] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#E4E4E7]">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[18px] font-bold text-[#18181B]">
                        {kos.name}
                      </h3>
                    </div>
                    <div className="text-[13px] text-[#27272A] mt-1">
                      {kos.address}, {kos.district}. Kontak Pemilik: {kos.contactPhone}
                    </div>
                    {(kos.lat && kos.lng) ? (
                      <div className="text-[12px] text-[#3F3F46] mt-0.5">
                        Koordinat: {Number(kos.lat).toFixed(6)}, {Number(kos.lng).toFixed(6)}
                      </div>
                    ) : (
                      <div className="text-[12px] text-[#B91C1C] mt-0.5">
                        ⚠ Koordinat belum diisi
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setRejectModalKosId(kos.id)}
                    >
                      Tolak Pendaftaran
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={CheckCircle2}
                      onClick={() => handleApproveKos(kos.id)}
                    >
                      Setujui & Tayangkan
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
                  <div>
                    <div className="text-[#3F3F46]">Deskripsi:</div>
                    <p className="text-[#27272A] mt-1 leading-snug line-clamp-3">
                      {kos.description}
                    </p>
                  </div>

                  <div>
                    <div className="text-[#3F3F46]">Tipe Kamar & Tarif:</div>
                    <ul className="space-y-1 mt-1 font-medium text-[#18181B]">
                      {kos.roomTypes.map((rt) => (
                        <li key={rt.id}>
                          {rt.name}: Rp {rt.pricePerMonth.toLocaleString('id-ID')}/bln,{' '}
                          deposit Rp {(rt.depositAmount || 0).toLocaleString('id-ID')}{' '}
                          ({rt.totalRooms} Kamar)
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="text-[#3F3F46]">Foto Properti ({kos.images.length} foto):</div>
                    <div className="flex gap-1.5 mt-1 overflow-x-auto">
                      {kos.images.slice(0, 4).map((src, i) => (
                        <button type="button" key={src} aria-label={`Buka foto verifikasi ${i + 1}`}
                          className="w-16 h-12 shrink-0 overflow-hidden rounded border border-[#E4E4E7] cursor-pointer"
                          onClick={() => openModal('gallery', { images: kos.images, kosName: kos.name, initialIndex: i })}>
                          <ListingPhoto src={src} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                    {kos.images.length > 4 && <Button variant="ghost" size="sm" onClick={() => openModal('gallery', { images: kos.images, kosName: kos.name })}>Lihat semua foto</Button>}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal Alasan Penolakan Kos */}
      {rejectModalKosId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-[17px] font-bold text-[#18181B]">
              Tolak Pendaftaran Kos
            </h3>
            <p className="text-[13px] text-[#27272A]">
              Berikan alasan penolakan yang jelas agar pemilik kos dapat memperbaiki data propertinya.
            </p>
            <form onSubmit={handleRejectKosSubmit} className="space-y-3">
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Foto kamar tidak jelas, alamat koordinat belum tepat..."
                className="w-full p-3 rounded-[8px] border border-[#E4E4E7] text-[13px] outline-none focus:border-[#B91C1C]"
                required
              />
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setRejectModalKosId(null)}>
                  Batal
                </Button>
                <Button type="submit" variant="danger">
                  Kirim Penolakan
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab 3: Kelola Pengguna (FR-07) */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-[12px] border border-[#E4E4E7] overflow-hidden">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#F4F4F5] text-[#18181B] text-[12px] font-semibold border-b border-[#E4E4E7]">
              <tr>
                <th className="p-3.5">Nama & Kontak</th>
                <th className="p-3.5">Verifikasi HP</th>
                <th className="p-3.5 text-center">Peran</th>
                <th className="p-3.5 text-center">Status Akun</th>
                <th className="p-3.5 text-right">Aksi Kelola</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#FAFAFA]">
                  <td className="p-3.5">
                    <div className="font-bold text-[#18181B]">{u.name}</div>
                    <div className="text-[12px] text-[#3F3F46]">{u.email}, {u.phone}</div>
                  </td>
                  <td className="p-3.5">{u.isPhoneVerified ? 'Terverifikasi' : 'Belum terverifikasi'}</td>
                  <td className="p-3.5 text-center font-medium text-[13px] text-[#18181B]">
                    {u.role === 'admin' ? 'Admin' : u.role === 'owner' ? 'Pemilik' : 'Penyewa'}
                  </td>
                  <td className="p-3.5 text-center font-medium text-[13px] text-[#18181B]">
                    {u.status === 'active' ? 'Aktif' : u.status === 'pending' ? 'Menunggu verifikasi' : 'Dinonaktifkan'}
                  </td>
                  <td className="p-3.5 text-right">
                    {u.role !== 'admin' && (
                      <Button
                        variant={u.status === 'active' ? 'secondary' : 'primary'}
                        size="sm"
                        onClick={() => toggleUserStatus(u.id)}
                      >
                        {u.status === 'active' ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Moderasi Ulasan (FR-47) */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <p className="rounded-lg border border-[#E4E4E7] p-5 text-sm text-[#52525B]">Belum ada ulasan dari penyewa.</p>
          ) : <div className="bg-white rounded-[12px] border border-[#E4E4E7] overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F4F4F5] text-[#18181B] text-[12px] font-semibold border-b border-[#E4E4E7]">
                <tr>
                  <th className="p-3.5">Penyewa & Tanggal</th>
                  <th className="p-3.5">Nilai Rating</th>
                  <th className="p-3.5">Komentar Ulasan</th>
                  <th className="p-3.5 text-center">Visibilitas</th>
                  <th className="p-3.5 text-right">Aksi Moderasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {reviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-[#FAFAFA]">
                    <td className="p-3.5">
                      <div className="font-bold text-[#18181B]">{rev.tenantName}</div>
                      <div className="text-[12px] text-[#52525B]">{listingNames.get(rev.kosId) ?? 'Kos tidak tersedia'}</div>
                      {rev.createdAt && <div className="text-[11px] text-[#3F3F46]">{localDate(rev.createdAt)}</div>}
                    </td>
                    <td className="p-3.5 font-bold text-[#18181B]">
                      ★ {rev.rating} / 5
                    </td>
                    <td className="p-3.5 text-[#27272A] max-w-md">
                      "{rev.comment}"
                      {rev.moderationReason && (
                        <div className="text-[11px] text-[#B91C1C] mt-0.5">
                          Alasan: {rev.moderationReason}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-center text-[13px] font-medium text-[#18181B]">
                      {rev.isVisible ? 'Tayang Publik' : 'Disembunyikan'}
                    </td>
                    <td className="p-3.5 text-right">
                      <Button variant="secondary" size="sm" onClick={() => setReviewDecision(rev)}>
                        {rev.isVisible ? 'Sembunyikan' : 'Pulihkan'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
        </div>
      )}

      {/* Modal Moderasi Ulasan */}
      {reviewDecision && (
        <DecisionReasonModal
          title={reviewDecision.isVisible ? 'Sembunyikan ulasan' : 'Pulihkan ulasan'}
          subtitle={reviewDecision.isVisible ? 'Ulasan tidak tampil dan tidak dihitung dalam rating publik.' : 'Ulasan kembali tampil dan dihitung dalam rating publik.'}
          actionLabel={reviewDecision.isVisible ? 'Sembunyikan ulasan' : 'Pulihkan ulasan'}
          danger={reviewDecision.isVisible}
          onClose={() => setReviewDecision(null)}
          onConfirm={reason => moderateReview(reviewDecision.id, !reviewDecision.isVisible, reason, reviewDecision.version)}
        />
      )}

      {/* Tab 5: Pusat Resolusi Sengketa (FR-49) */}
      {activeTab === 'disputes' && (
        <div className="space-y-4">
          {!disputes.length && <p className="rounded-lg border border-[#E4E4E7] p-5 text-sm text-[#52525B]">Belum ada sengketa.</p>}
          {disputes.map((d) => (
            <div
              key={d.id}
              className="bg-white rounded-[12px] border border-[#E4E4E7] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E4E4E7] gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[15px] text-[#18181B]">
                      {d.kosName || d.transactionId}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#3F3F46] mt-0.5">
                    Pelapor: <strong>{d.reporterName}</strong>, Terlapor: <strong>{d.reportedUserName ?? '—'}</strong>
                    <span> · {d.status === 'in_review' ? 'Sedang ditinjau' : d.status === 'resolved' ? 'Selesai' : 'Ditolak'}</span>
                  </div>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setSelectedDisputeId(d.id);
                    setDisputeNotes(d.adminNotes || '');
                    setDisputeStatusAction('resolved');
                  }}
                >
                  {d.status === 'in_review' ? 'Tindak Lanjuti Mediasi' : 'Lihat Rincian'}
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
                <div>
                  <div className="text-[#3F3F46] font-medium">Uraian Kasus:</div>
                  <p className="text-[#27272A] mt-1">{d.description}</p>
                </div>
                <div>
                  <div className="text-[#3F3F46] font-medium">Catatan / Solusi Admin:</div>
                  <p className="text-[#0F766E] font-medium mt-1">{d.adminNotes || 'Belum ada catatan'}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Mediasi Sengketa */}
      {selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-[16px] max-w-lg w-full p-6 shadow-xl space-y-4">
            <h3 className="text-[18px] font-bold text-[#18181B]">
              Mediasi & Resolusi Sengketa Transaksi
            </h3>
            <p className="text-[13px] text-[#27272A]">
              {selectedDispute.status === 'in_review' ? 'Tulis catatan tindak lanjut hasil komunikasi dengan pihak pemilik dan penyewa.' : selectedDispute.adminNotes}
            </p>
            <ComplaintThread dispute={selectedDispute} />
            {selectedDispute.status !== 'in_review' && <Button variant="secondary" onClick={() => setSelectedDisputeId(null)}>Tutup</Button>}
            {selectedDispute.status === 'in_review' && <form onSubmit={handleResolveDisputeSubmit} className="space-y-4">
              <div>
                <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                  Keputusan Mediasi Admin
                </label>
                <select
                  value={disputeStatusAction}
                  onChange={(e) => setDisputeStatusAction(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#E4E4E7] text-[13px]"
                >
                  <option value="resolved">Selesaikan Sengketa (Masalah Teratasi)</option>
                  <option value="rejected">Tolak Pengaduan (Laporan Tidak Berdasar)</option>
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                  Catatan Tindak Lanjut & Solusi Resmi
                </label>
                <textarea
                  rows={4}
                  value={disputeNotes}
                  onChange={(e) => setDisputeNotes(e.target.value)}
                  placeholder="Contoh: Pemilik telah setuju mengirimkan teknisi AC hari ini dan memotong sewa sebesar 10%..."
                  className="w-full p-3 rounded-[8px] border border-[#E4E4E7] text-[13px] outline-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setSelectedDisputeId(null)}>
                  Batal
                </Button>
                <Button type="submit" variant="primary">
                  Simpan Keputusan Mediasi
                </Button>
              </div>
            </form>}
          </div>
        </div>
      )}
    </div>
  );
}
