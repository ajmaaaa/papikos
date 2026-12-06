import React from 'react';
import { useApp } from '../../context/AppContext';
import { Star, MapPin, Bookmark } from 'lucide-react';
import { calculateDistance } from '../../data/landmarks';
import ListingPhoto from './ListingPhoto';

export default function KosCard({ kos }) {
  const { navigate, selectedLandmark, savedKosIds, toggleSavedKos } = useApp();

  // Distance calculation based on active landmark
  const distanceKm =
    kos.lat && kos.lng && selectedLandmark
      ? calculateDistance(kos.lat, kos.lng, selectedLandmark.lat, selectedLandmark.lng)
      : null;

  // Calculate cheapest price & remaining rooms
  const minPrice = kos.roomTypes.reduce(
    (min, rt) => Math.min(min, rt.pricePerMonth),
    Infinity
  );

  const totalAvailable = kos.roomTypes.reduce(
    (sum, rt) => sum + Math.max(0, rt.availableRooms),
    0
  );

  // Key facilities highlight (first 2-3)
  const mainFacilities = kos.roomTypes[0]?.facilities?.slice(0, 3) || [];

  return (
    <div
      onClick={() => navigate('detail', { kosId: kos.id })}
      className="group bg-white rounded-[24px] shadow-[0_12px_36px_rgba(29,55,49,0.10)] hover:shadow-[0_24px_55px_rgba(29,55,49,0.16)] hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col"
    >
      {/* Property Photo with Aspect Ratio */}
      <div className="relative aspect-[16/11] w-full overflow-hidden bg-[#eef2ef]">
        <ListingPhoto
          src={kos.images[0]}
          alt={kos.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        <button type="button" aria-label={savedKosIds.includes(kos.id) ? 'Hapus kos tersimpan' : 'Simpan kos'} aria-pressed={savedKosIds.includes(kos.id)} onClick={e => { e.stopPropagation(); toggleSavedKos(kos.id); }} className="absolute z-10 bottom-3 right-3 rounded-full bg-white p-3 text-[#0F766E] shadow"><Bookmark size={20} fill={savedKosIds.includes(kos.id) ? 'currentColor' : 'none'} /></button>
        {/* Clean Badges (Strict Checklist Compliance: Solid or Soft, No Border Mixing) */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <span className="bg-[#17332f]/90 backdrop-blur text-white text-[11px] font-extrabold px-3 py-1.5 rounded-full shadow-sm">
            {kos.type === 'Putri' ? 'Kos Putri' : kos.type === 'Putra' ? 'Kos Putra' : 'Kos Campur'}
          </span>

        </div>
      </div>

      {/* Card Body (No Internal Divider Lines - Checklist #6) */}
      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          {/* Header Row: Title & Rating */}
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[17px] font-extrabold text-[#17332f] leading-snug group-hover:text-[#0F766E] transition-colors line-clamp-1 flex-1">
              {kos.name}
            </h3>

            <div className="flex items-center gap-1 text-[13px] text-[#17332f] font-extrabold flex-shrink-0">
              <Star className="w-3.5 h-3.5 fill-[#d59b3d] text-[#d59b3d]" />
              <span>{kos.rating > 0 ? kos.rating.toFixed(1) : 'Baru'}</span>
              {kos.reviewCount > 0 && (
                <span className="text-[#3F3F46] font-normal text-[12px]">({kos.reviewCount})</span>
              )}
            </div>
          </div>

          {/* Location & Real Distance (No Decorative Bullets - Checklist #8) */}
          <div className="mt-2 flex items-center text-[13px] text-[#687a76] leading-snug truncate">
            <MapPin className="mr-1.5 h-3.5 w-3.5 shrink-0 text-[#0f766e]" /><span>{kos.district}</span>
            {distanceKm !== null && (
              <span className="font-medium text-[#18181B] ml-1.5">
                ({distanceKm} km ke {selectedLandmark.name.replace('Kampus ', '')})
              </span>
            )}
          </div>

          {/* Clean Facilities Text (No Badge Clutter) */}
          {mainFacilities.length > 0 && (
            <div className="mt-3 text-[12px] font-medium text-[#72827e] truncate">
              {mainFacilities.join(' · ')}
            </div>
          )}
        </div>

        {/* Pricing & Room Availability (Whitespace Separation, No Divider Line - Checklist #6) */}
        <div className="flex items-end justify-between">
          {kos.roomTypes.length ? <>
            <div>
              <span className="text-[18px] font-black tracking-tight text-[#17332f]">Rp {minPrice.toLocaleString('id-ID')}</span>
              <span className="text-[12px] text-[#3F3F46] ml-1">/ bulan</span>
            </div>
            <span className={`text-[12px] font-bold ${totalAvailable > 0 ? 'text-[#34564f]' : 'text-[#B91C1C]'}`}>
              {totalAvailable > 0 ? `${totalAvailable} kamar tersedia` : 'Kamar tidak tersedia'}
            </span>
          </> : <span className="text-[12px] text-[#52525B]">Belum ada tipe kamar</span>}
        </div>
      </div>
    </div>
  );
}
