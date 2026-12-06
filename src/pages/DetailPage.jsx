import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import UserAvatar from '../components/common/UserAvatar';
import MapView from '../components/common/MapView';
import ListingPhoto from '../components/listing/ListingPhoto';
import { localDate } from '../lib/domain';
import { calculateDistance } from '../data/landmarks';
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
    reviews,
    bookings,
    selectedLandmark,
    openModal,
    navigate,
  } = useApp();

  const kos = kostList.find((k) => k.id === selectedKosId);
  const ownerName = kos?.ownerName;
  const reviewableBooking = bookings.find(booking => booking.kosId === kos?.id && booking.canReview);

  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState(
    kos?.roomTypes[0]?.id
  );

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

  const photos = kos.images;
  const previews = photos.slice(1, 5);
  const remainingPhotos = photos.length - 1 - previews.length;
  const overflowPreviewIndex = remainingPhotos > 0 ? previews.length - 1 : -1;
  const whatsappNumber = kos.contactPhone.replace(/\D/g, '').replace(/^0/, '62');
  const openPhoto = initialIndex => openModal('gallery', { images: photos, kosName: kos.name, initialIndex });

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

      {photos.length ? (
        <section aria-label="Foto kos" className={`grid h-[250px] grid-cols-1 gap-3 sm:h-[280px] md:h-[310px] ${previews.length ? 'sm:grid-cols-2' : ''}`}>
          <button
            type="button"
            aria-label="Buka foto 1"
            onClick={() => openPhoto(0)}
            className="group relative min-h-0 overflow-hidden rounded-[16px] border border-[#E4E4E7] bg-[#eef2ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <ListingPhoto src={photos[0]} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
            {previews.length > 0 && (
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-md bg-black/75 px-2.5 py-1.5 text-xs font-semibold text-white sm:hidden">
                <Images className="h-4 w-4" aria-hidden="true" /> +{photos.length - 1} Foto Lainnya
              </span>
            )}
          </button>
          {previews.length > 0 && (
            <div className={`hidden min-h-0 gap-2.5 sm:grid ${previews.length === 1 ? 'grid-cols-1' : previews.length === 2 ? 'grid-cols-1 grid-rows-2' : 'grid-cols-2 grid-rows-2'}`}>
              {previews.map((src, i) => (
                <button
                  type="button"
                  key={src}
                  aria-label={`Buka foto ${i + 2}`}
                  onClick={() => openPhoto(i + 1)}
                  className={`group relative min-h-0 overflow-hidden rounded-[14px] border border-[#E4E4E7] bg-[#eef2ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${previews.length === 3 && i === 2 ? 'col-span-2' : ''} ${i === overflowPreviewIndex ? '[&>img]:scale-105 [&>img]:blur-[2px]' : ''}`}
                >
                  <ListingPhoto src={src} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                  {i === overflowPreviewIndex && (
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-md bg-black/75 px-2.5 py-1.5 text-xs font-semibold text-white">
                      <Images className="h-4 w-4" aria-hidden="true" /> +{remainingPhotos} Foto Lainnya
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      ) : <p className="rounded-[16px] border border-[#E4E4E7] py-10 text-center text-sm text-[#52525B]">Belum ada foto kos.</p>}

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
                Angka ketersediaan kamar dihitung otomatis oleh sistem berdasarkan sewa aktif, sewa terjadwal, dan kamar yang sedang ditahan.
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

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold text-[#18181B]">
                Lokasi Kos (OpenStreetMap)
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
              <UserAvatar
                name={ownerName || 'Pemilik Kos'}
                size="md"
                data-testid="owner-avatar"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-[16px] font-bold text-[#18181B]">
                    {ownerName || 'Pemilik Kos'}
                  </h3>
                </div>
                <div className="text-[13px] text-[#3F3F46] mt-0.5">
                  Pemilik kos
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {whatsappNumber && <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[8px] border border-[#E4E4E7] text-[13px] font-semibold text-[#18181B] hover:bg-[#F4F4F5] transition-colors"
              >
                <Phone className="w-4 h-4 text-[#0F766E]" />
                <span>Hubungi Pemilik</span>
              </a>}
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

              {reviewableBooking && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    openModal('review', {
                      bookingId: reviewableBooking.id,
                      kosName: kos.name,
                    })
                  }
                >
                  + Beri Ulasan Kos
                </Button>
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
                      className="w-4 h-4 fill-[#18181B] text-[#18181B]"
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
                            {rev.createdAt && `${localDate(rev.createdAt)} · `}Mantan penghuni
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
          {kos.status !== 'verified' ? <p className="text-sm text-[#52525B]">Kos ini tidak menerima pemesanan baru.</p> : selectedRoomType ? <>
          <div>
            <div className="text-[12px] font-semibold text-[#3F3F46] uppercase tracking-wide">
              Tarif kamar terpilih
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
              value={selectedRoomType.id}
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
              <span>Properti ditinjau sebelum tayang</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0F766E] flex-shrink-0" />
              <span>Ketersediaan dicek kembali saat pemilik menerima pemesanan</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E] flex-shrink-0" />
              <span>Deposit dicatat terpisah dari biaya sewa</span>
            </div>
          </div>
          </> : <p className="text-sm text-[#52525B]">Belum ada tipe kamar yang tersedia.</p>}
        </aside>
      </div>
    </div>
  );
}
