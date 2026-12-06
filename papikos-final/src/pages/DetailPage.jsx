import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import MapView from '../components/common/MapView';
import { calculateDistance } from '../data/landmarks';
import { localDate } from '../lib/domain';
import {
  Star,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  Phone,
  Calendar,
  Wifi,
  Wind,
  Bed,
  Car,
  Utensils,
  Camera,
  Images,
  Info,
  ChevronRight,
  Clock,
  MessageSquare,
} from 'lucide-react';

export default function DetailPage() {
  const {
    savedKosIds, toggleSavedKos,
    selectedKosId,
    kostList,
    bookings,
    reviews,
    users,
    currentUser,
    selectedLandmark,
    openModal,
    navigate,
  } = useApp();

  const kos = kostList.find((k) => k.id === selectedKosId) || kostList[0];
  const owner = users.find((u) => u.id === kos?.ownerId);

  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState(
    kos?.roomTypes[0]?.id
  );

  useEffect(() => {
    setSelectedRoomTypeId(kos?.roomTypes?.[0]?.id);
  }, [kos?.id]);

  if (!kos) {
    return (
      <div className="max-w-[1280px] mx-auto p-12 text-center">
        <p className="text-[#3F3F46]">Data kos tidak ditemukan.</p>
        <Button variant="primary" onClick={() => navigate('search')} className="mt-4">
          Kembali ke Pencarian
        </Button>
      </div>
    );
  }

  const selectedRoomType =
    kos.roomTypes.find((rt) => rt.id === selectedRoomTypeId) || kos.roomTypes[0];

  const distanceKm =
    kos.lat && kos.lng && selectedLandmark
      ? calculateDistance(kos.lat, kos.lng, selectedLandmark.lat, selectedLandmark.lng)
      : null;

  // Reviews for this kos
  const kosReviews = reviews.filter((r) => r.kosId === kos.id && r.isVisible);
  const myKosBookings =
    currentUser?.role === 'tenant'
      ? bookings.filter((b) => b.tenantId === currentUser.id && b.kosId === kos.id)
      : [];
  const eligibleReviewBooking = myKosBookings.find(
    (b) => b.status === 'completed' && !b.hasReview && !reviews.some((r) => r.bookingId === b.id)
  );
  const hasReviewedKos = myKosBookings.some(
    (b) => b.hasReview || reviews.some((r) => r.bookingId === b.id)
  );

  const handleOpenGallery = () => {
    openModal('gallery', { images: kos.images, kosName: kos.name });
  };

  const handleOpenBooking = () => {
    openModal('booking', { kos, selectedRoomType });
  };

  return (
    <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex justify-end"><Button variant="secondary" onClick={() => toggleSavedKos(kos.id)}>{savedKosIds.includes(kos.id) ? 'Hapus dari tersimpan' : 'Simpan kos'}</Button></div>
      {/* Breadcrumb Sederhana (DESIGN.md §2 Checklist #12) */}
      <nav className="flex items-center gap-2 text-[13px] text-[#3F3F46]">
        <button
          onClick={() => navigate('home')}
          className="hover:text-[#18181B] cursor-pointer"
        >
          Beranda
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-[#52525B]" />
        <button
          onClick={() => navigate('search')}
          className="hover:text-[#18181B] cursor-pointer"
        >
          Kos Tanjungpinang
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-[#52525B]" />
        <span className="text-[#18181B] font-semibold truncate">{kos.name}</span>
      </nav>

      {/* Header Info Kos */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-[#526662]">
          <span>Kos {kos.type}</span>
          <span className="text-[#a8b4b1]">·</span>
          {kos.status === 'verified' && (
            <span className="flex items-center gap-1.5 text-[#176b49]"><CheckCircle2 className="h-4 w-4" /> Terverifikasi</span>
          )}
          <span className="text-[#a8b4b1]">·</span>
          <span>{kos.district}</span>
        </div>

        <h1 className="text-[26px] md:text-[34px] font-extrabold text-[#18181B] tracking-tight leading-tight">
          {kos.name}
        </h1>

        <div className="flex flex-wrap items-center gap-3 text-[14px] text-[#3F3F46]">
          <div className="flex items-center gap-1 font-bold text-[#18181B]">
            <Star className="w-4 h-4 fill-[#18181B] text-[#18181B]" />
            <span>{kos.rating > 0 ? kos.rating.toFixed(1) : 'Baru'}</span>
            <span className="text-[#3F3F46] font-normal">
              ({kosReviews.length} ulasan terverifikasi)
            </span>
          </div>
          <span className="text-[#CBD5E1]">·</span>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#3F3F46]" />
            <span>{kos.address}</span>
            {distanceKm !== null && (
              <span className="font-bold text-[#0F766E] ml-1">
                ({distanceKm} km dari {selectedLandmark.name})
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Galeri Foto: 1 Besar di Kiri & Tumpukan Rapi di Kanan (Terkunci Sempurna Tanpa Tumpang Tindih) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-[250px] sm:h-[280px] md:h-[310px] rounded-[18px] overflow-hidden">
        {/* Sisi Kiri: 1 Foto Utama Besar */}
        <div
          onClick={handleOpenGallery}
          className="relative h-full w-full rounded-[16px] overflow-hidden bg-[#eef2ef] cursor-pointer group shadow-xs border border-[#E4E4E7]/80"
        >
          <img
            src={kos.images[0]}
            alt={`${kos.name} Utama`}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
        </div>

        {/* Sisi Kanan: Tumpukan 4 Foto (Grid 2x2) */}
        <div className="hidden sm:grid grid-cols-2 grid-rows-2 gap-2.5 h-full">
          {/* Foto 2 (Kiri Atas) */}
          <div
            onClick={handleOpenGallery}
            className="relative h-full w-full rounded-[14px] overflow-hidden bg-[#eef2ef] cursor-pointer group shadow-xs border border-[#E4E4E7]/80"
          >
            <img
              src={kos.images[1] || kos.images[0]}
              alt={`${kos.name} 2`}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
          </div>

          {/* Foto 3 (Kanan Atas) */}
          <div
            onClick={handleOpenGallery}
            className="relative h-full w-full rounded-[14px] overflow-hidden bg-[#eef2ef] cursor-pointer group shadow-xs border border-[#E4E4E7]/80"
          >
            <img
              src={kos.images[2] || kos.images[0]}
              alt={`${kos.name} 3`}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
          </div>

          {/* Foto 4 (Kiri Bawah) */}
          <div
            onClick={handleOpenGallery}
            className="relative h-full w-full rounded-[14px] overflow-hidden bg-[#eef2ef] cursor-pointer group shadow-xs border border-[#E4E4E7]/80"
          >
            <img
              src={kos.images[3] || kos.images[1] || kos.images[0]}
              alt={`${kos.name} 4`}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
          </div>

          {/* Foto 5 (Kanan Bawah - Paling Samping Kanan: Blur + Icon Gambar Menimpa) */}
          <div
            onClick={handleOpenGallery}
            className="relative h-full w-full rounded-[14px] overflow-hidden bg-[#eef2ef] cursor-pointer group shadow-xs border border-[#E4E4E7]/80"
          >
            <img
              src={kos.images[4] || kos.images[2] || kos.images[0]}
              alt={`${kos.name} Koleksi Foto`}
              className="absolute inset-0 w-full h-full object-cover blur-[2.5px] scale-105 group-hover:scale-110 transition-transform duration-500"
            />
            {/* Overlay gambar bertumpuk */}
            <div className="absolute inset-0 bg-[#17332f]/65 backdrop-blur-[2px] flex flex-col items-center justify-center text-white p-2.5 text-center transition-colors group-hover:bg-[#17332f]/55">
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center mb-1.5 shadow-xs group-hover:scale-110 transition-transform duration-300">
                <Images className="w-5 h-5 text-white" />
              </div>
              <span className="text-[12px] md:text-[13px] font-black text-white tracking-tight drop-shadow-sm">
                +{Math.max(kos.images.length - 4, 8)} Foto Lainnya
              </span>
              <span className="mt-0.5 text-[10px] text-white/85 font-medium">
                Lihat Semua Galeri
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Two Columns Grid: Left (8/12) & Right Sticky (4/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
        {/* Kolom Kiri: Detail Lengkap (8 Kolom) */}
        <div className="lg:col-span-8 space-y-10">
          {/* Deskripsi Kos */}
          <section className="space-y-3">
            <h2 className="text-[20px] font-bold text-[#18181B]">
              Tentang Kos Ini
            </h2>
            <p className="text-[15px] text-[#27272A] leading-relaxed whitespace-pre-line">
              {kos.description}
            </p>
          </section>

          {/* Fasilitas Umum Kos */}
          <section className="space-y-4">
            <h2 className="text-[20px] font-bold text-[#18181B]">
              Fasilitas Bersama & Keamanan
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {kos.generalFacilities.map((fac, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 p-3 rounded-[8px] bg-[#F4F4F5] text-[13px] font-medium text-[#18181B]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0F766E] flex-shrink-0" />
                  <span>{fac}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Pilihan Tipe Kamar & Ketersediaan (FR-10, FR-13) */}
          <section className="space-y-4">
            <div>
              <h2 className="text-[20px] font-bold text-[#18181B]">
                Tipe Kamar & Ketersediaan
              </h2>
              <p className="text-[13px] text-[#3F3F46]">
                Angka ketersediaan kamar dihitung otomatis oleh sistem berdasarkan penghuni aktif saat ini.
              </p>
            </div>

            <div className="space-y-3">
              {kos.roomTypes.map((rt) => {
                const remaining = Math.max(0, rt.availableRooms);
                const isSelected = selectedRoomTypeId === rt.id;

                return (
                  <div
                    key={rt.id}
                    onClick={() => setSelectedRoomTypeId(rt.id)}
                    className={`p-4 rounded-[12px] border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#0F766E] bg-[#F0FDFA] ring-2 ring-[#CCFBF1]'
                        : 'border-[#E4E4E7] bg-white hover:border-[#A1A1AA]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h3 className="text-[17px] font-bold text-[#18181B]">
                            {rt.name}
                          </h3>
                          <span className={`text-[12px] font-bold ${remaining > 0 ? 'text-[#356158]' : 'text-[#b42318]'}`}>
                            {remaining > 0 ? `${remaining} dari ${rt.totalRooms} kamar tersedia` : 'Kamar penuh'}
                          </span>
                        </div>
                        <div className="mt-2 text-[12px] leading-5 text-[#657773]">
                          {rt.facilities.join(' · ')}
                        </div>
                      </div>

                      <div className="text-left sm:text-right mt-2 sm:mt-0 flex-shrink-0">
                        <div className="text-[20px] font-bold text-[#18181B]">
                          Rp {rt.pricePerMonth.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[12px] text-[#3F3F46]">/bulan</div>
                        {rt.depositAmount > 0 && (
                          <div className="text-[11px] text-[#3F3F46] mt-0.5">
                            Deposit: Rp {rt.depositAmount.toLocaleString('id-ID')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Tata Tertib / Peraturan Kos (FR-08) */}
          <section className="space-y-3">
            <h2 className="text-[20px] font-bold text-[#18181B]">
              Peraturan & Ketertiban Kos
            </h2>
            <div className="bg-[#FAFAFA] p-5 rounded-[12px] border border-[#E4E4E7] space-y-2">
              {kos.rules.map((rule, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-[14px] text-[#27272A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] mt-2 flex-shrink-0" />
                  <span>{rule}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Peta Lokasi Satu Maps Interaktif (FR-09, FR-19) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold text-[#18181B]">
                Lokasi Geografis (Satu Maps)
              </h2>
              {distanceKm !== null && (
                <span className="text-[13px] font-semibold text-[#0F766E]">
                  Jarak {distanceKm} km ke {selectedLandmark.name}
                </span>
              )}
            </div>
            <MapView
              selectedKos={kos}
              activeLandmark={selectedLandmark}
            />
            <p className="text-[12px] text-[#3F3F46]">
              Alamat: {kos.address}, {kos.district}, Kota Tanjungpinang.
            </p>
          </section>

          {/* Profil Pemilik Kos (FR-08) */}
          <section className="p-5 rounded-[12px] border border-[#E4E4E7] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src={owner?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'}
                alt={owner?.name || 'Pemilik Kos'}
                className="w-14 h-14 rounded-full object-cover"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-[16px] font-bold text-[#18181B]">
                    {owner?.name || 'Haji Mansyur'}
                  </h3>
                  <span className="flex items-center gap-1 text-[12px] font-bold text-[#176b49]"><ShieldCheck className="h-4 w-4" /> Identitas terverifikasi</span>
                </div>
                <div className="text-[13px] text-[#3F3F46] mt-0.5">
                  Pemilik Properti Terverifikasi, Respon Cepat (&lt; 1 Jam)
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={`https://wa.me/62${kos.contactPhone.replace(/^0/, '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] border border-[#E4E4E7] text-[13px] font-semibold text-[#18181B] hover:bg-[#F4F4F5] transition-colors"
              >
                <Phone className="w-4 h-4 text-[#0F766E]" />
                <span>Hubungi Pemilik</span>
              </a>
            </div>
          </section>

          {/* Section Ulasan & Rating Penghuni (FR-46) */}
          <section className="space-y-6 pt-4 border-t border-[#E4E4E7]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[20px] font-bold text-[#18181B]">
                  Ulasan & Pengalaman Penghuni
                </h2>
                <p className="text-[13px] text-[#3F3F46]">
                  Ditulis murni oleh penyewa yang pernah menghuni kos ini secara resmi.
                </p>
              </div>

              {currentUser && currentUser.role === 'tenant' && (
                eligibleReviewBooking ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      openModal('review', {
                        bookingId: eligibleReviewBooking.id,
                        kosId: kos.id,
                        kosName: kos.name,
                      })
                    }
                  >
                    + Beri Ulasan Kos
                  </Button>
                ) : (
                  <span className="text-[12px] font-medium text-[#526662]">
                    {hasReviewedKos
                      ? 'Anda sudah mengulas kos ini'
                      : 'Ulasan dapat ditulis setelah menyelesaikan masa sewa di kos ini'}
                  </span>
                )
              )}
            </div>

            {/* Rating Summary Card */}
            <div className="p-6 rounded-[12px] bg-[#FAFAFA] border border-[#E4E4E7] flex flex-col sm:flex-row items-center gap-6">
              <div className="text-center sm:border-r sm:border-[#E4E4E7] sm:pr-8">
                <div className="text-[44px] font-bold text-[#18181B] leading-none">
                  {kos.rating > 0 ? kos.rating.toFixed(1) : 'Baru'}
                </div>
                <div className="flex items-center justify-center gap-1 my-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        kos.rating > 0 && s <= Math.round(kos.rating)
                          ? 'fill-[#18181B] text-[#18181B]'
                          : 'text-[#E4E4E7]'
                      }`}
                    />
                  ))}
                </div>
                <div className="text-[12px] text-[#3F3F46]">
                  Rata-rata dari {kosReviews.length} ulasan
                </div>
              </div>

              <div className="flex-1 space-y-1.5 w-full">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = kosReviews.filter(
                    (r) => Math.round(r.rating) === star
                  ).length;
                  const pct = kosReviews.length ? (count / kosReviews.length) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-3 text-[12px] text-[#3F3F46]">
                      <span className="w-12">{star} Bintang</span>
                      <div className="flex-1 h-2 bg-[#E4E4E7] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0F766E] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-6 text-right font-medium">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
              {kosReviews.length === 0 ? (
                <div className="py-6 text-center text-[#3F3F46] text-[14px]">
                  Belum ada ulasan untuk kos ini. Jadilah penghuni pertama yang memberikan ulasan!
                </div>
              ) : (
                kosReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-[12px] border border-[#E4E4E7] bg-white space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#E4E4E7] text-[#18181B] flex items-center justify-center font-bold text-[12px]">
                          {rev.tenantName?.charAt(0) || 'P'}
                        </div>
                        <div>
                          <div className="text-[14px] font-semibold text-[#18181B]">
                            {rev.tenantName}
                          </div>
                          <div className="text-[11px] text-[#3F3F46]">
                            {rev.createdAt ? `${localDate(rev.createdAt)} · ` : ''}Mantan Penghuni Terverifikasi
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 font-semibold text-[13px] text-[#18181B]">
                        <Star className="w-3.5 h-3.5 fill-[#18181B] text-[#18181B]" />
                        <span>{rev.rating}</span>
                      </div>
                    </div>

                    <p className="text-[14px] text-[#27272A] leading-relaxed">
                      "{rev.comment}"
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Kolom Kanan: Card Pemesanan Sticky (4 Kolom) */}
        <aside aria-label="Ringkasan Biaya dan Pemesanan Kamar" className="lg:col-span-4 sticky top-28 bg-white rounded-[16px] p-6 border border-[#E4E4E7] shadow-[0_4px_12px_rgba(0,0,0,0.08)] space-y-5">
          <div>
            <div className="text-[12px] font-semibold text-[#3F3F46] uppercase tracking-wide">
              Tarif Mulai Dari
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-[26px] font-bold text-[#18181B]">
                Rp {selectedRoomType.pricePerMonth.toLocaleString('id-ID')}
              </span>
              <span className="text-[14px] text-[#3F3F46]">/bulan</span>
            </div>
          </div>

          {/* Room Type Selector */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#18181B]">
              Tipe Kamar Terpilih:
            </label>
            <select
              value={selectedRoomTypeId}
              onChange={(e) => setSelectedRoomTypeId(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#E4E4E7] text-[13px] font-medium text-[#18181B] bg-[#FAFAFA] outline-none cursor-pointer focus:border-[#0F766E]"
            >
              {kos.roomTypes.map((rt) => {
                const remaining = Math.max(0, rt.availableRooms);
                return (
                  <option key={rt.id} value={rt.id} disabled={remaining <= 0}>
                    {rt.name}: Rp {rt.pricePerMonth.toLocaleString('id-ID')}/bln{' '}
                    {remaining > 0 ? `(Sisa ${remaining})` : '(Penuh)'}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Breakdown Tagihan Awal */}
          <div className="p-3.5 bg-[#F4F4F5] rounded-[8px] space-y-2 text-[13px]">
            <div className="flex justify-between text-[#3F3F46]">
              <span>Sewa Bulan Pertama:</span>
              <span className="font-semibold text-[#18181B]">
                Rp {selectedRoomType.pricePerMonth.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between text-[#3F3F46]">
              <span>Deposit (Kembali saat keluar):</span>
              <span className="font-semibold text-[#18181B]">
                Rp {selectedRoomType.depositAmount.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="border-t border-[#E4E4E7] pt-2 flex justify-between font-bold text-[14px]">
              <span className="text-[#18181B]">Total Tagihan Awal:</span>
              <span className="text-[#0F766E]">
                Rp {(selectedRoomType.pricePerMonth + selectedRoomType.depositAmount).toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {/* CTA Button Utama */}
          <Button
            variant="primary"
            fullWidth
            onClick={handleOpenBooking}
            className="h-12 text-[16px] font-bold"
            disabled={
              Math.max(
                0,
                selectedRoomType.availableRooms
              ) <= 0
            }
          >
            {Math.max(
              0,
              selectedRoomType.availableRooms
            ) > 0
              ? 'Ajukan Pemesanan Kamar'
              : 'Kamar Sudah Penuh'}
          </Button>

          {/* Trust points */}
          <div className="space-y-2 pt-2 text-[12px] text-[#3F3F46]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#166534] flex-shrink-0" />
              <span>Verifikasi identitas pemilik terjamin resmi</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0F766E] flex-shrink-0" />
              <span>Ketersediaan dicek kembali saat pemilik menerima pemesanan</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E] flex-shrink-0" />
              <span>Deposit aman terlindungi sistem PAPIKOS</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
