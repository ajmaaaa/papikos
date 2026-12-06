import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { TANJUNGPINANG_DISTRICTS, TANJUNGPINANG_LANDMARKS } from '../../data/landmarks';
import { Search, MapPin, Home, WalletCards, SlidersHorizontal, ChevronDown, RotateCcw } from 'lucide-react';

import useListingFacilities from './useListingFacilities';
const fieldClass = 'w-full bg-transparent text-[13px] font-semibold text-[#16302d] outline-none cursor-pointer placeholder:text-[#8b9996]';

export default function SearchSection() {
  const { searchParams, setSearchParams, selectedLandmark, setSelectedLandmark, navigate } = useApp();
  const facilities = useListingFacilities();
  const [showMore, setShowMore] = useState(false);
  const setParam = (key, value) => setSearchParams((prev) => ({ ...prev, [key]: value }));

  const toggleFacility = (facility) => setSearchParams((prev) => ({
    ...prev,
    facilities: prev.facilities.includes(facility)
      ? prev.facilities.filter((item) => item !== facility)
      : [...prev.facilities, facility],
  }));

  const resetFilters = () => setSearchParams({
    keyword: '', district: 'Semua Kecamatan', type: 'Semua', minPrice: '', maxPrice: '', facilities: [], sortBy: 'rating', onlyAvailable: false, maxDistanceKm: '',
  });

  return (
    <form
      onSubmit={(event) => { event.preventDefault(); navigate('search'); }}
      className="overflow-hidden rounded-[26px] bg-[#f5f8f6] shadow-[0_24px_70px_rgba(12,54,48,0.16)] ring-1 ring-black/[0.03]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row">
          <label className="flex min-h-[64px] flex-1 items-center gap-3 rounded-[17px] bg-white px-5 shadow-[0_5px_18px_rgba(28,59,52,.06)] ring-1 ring-[#e4ebe8] transition-colors focus-within:ring-[#75aaa0]">
            <Search className="h-5 w-5 shrink-0 text-[#0f766e]" />
            <input type="text" value={searchParams.keyword} onChange={(event) => setParam('keyword', event.target.value)} placeholder="Cari nama kos, jalan, kampus, atau area" className="w-full bg-transparent text-sm font-semibold text-[#16302d] outline-none placeholder:font-medium placeholder:text-[#81908d]" />
          </label>
          <button type="submit" className="min-h-[58px] rounded-[16px] bg-[#0b5f58] px-8 text-sm font-extrabold text-white shadow-[0_10px_25px_rgba(15,118,110,.2)] transition-all hover:-translate-y-0.5 hover:bg-[#084d48] sm:min-w-[156px] cursor-pointer">Temukan kos</button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="flex min-h-[60px] items-center gap-3 rounded-[15px] bg-white px-4 shadow-[0_4px_14px_rgba(28,59,52,.04)] ring-1 ring-[#e4ebe8] hover:ring-[#b9d0ca] transition-colors">
            <MapPin className="h-4 w-4 shrink-0 text-[#0f766e]" />
            <span className="min-w-0 flex-1"><span className="mb-0.5 block text-[11px] font-bold text-[#657773]">Kecamatan</span><select value={searchParams.district} onChange={(event) => setParam('district', event.target.value)} className={fieldClass}>{TANJUNGPINANG_DISTRICTS.map((district) => <option key={district}>{district}</option>)}</select></span>
          </label>
          <label className="flex min-h-[60px] items-center gap-3 rounded-[15px] bg-white px-4 shadow-[0_4px_14px_rgba(28,59,52,.04)] ring-1 ring-[#e4ebe8] hover:ring-[#b9d0ca] transition-colors">
            <Home className="h-4 w-4 shrink-0 text-[#0f766e]" />
            <span className="min-w-0 flex-1"><span className="mb-0.5 block text-[11px] font-bold text-[#657773]">Tipe kos</span><select value={searchParams.type} onChange={(event) => setParam('type', event.target.value)} className={fieldClass}><option>Semua</option><option>Putri</option><option>Putra</option><option>Campur</option></select></span>
          </label>
          <button type="button" onClick={() => setShowMore((value) => !value)} className="flex min-h-[60px] items-center gap-3 rounded-[15px] bg-white px-4 text-left shadow-[0_4px_14px_rgba(28,59,52,.04)] ring-1 ring-[#e4ebe8] hover:ring-[#b9d0ca] transition-colors cursor-pointer">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#0f766e]" />
            <span className="min-w-0 flex-1"><span className="mb-0.5 block text-[11px] font-bold text-[#657773]">Filter lengkap</span><span className="flex items-center justify-between text-[13px] font-semibold text-[#16302d]">Harga, fasilitas & jarak <ChevronDown className={`h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`} /></span></span>
          </button>
        </div>
      </div>

      {showMore && (
        <div className="border-t border-[#eaf0ed] bg-[#f8faf9] p-5 sm:p-6">
          <div className="grid gap-5 lg:grid-cols-[1fr_1fr_1.2fr]">
            <div><div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-[#16302d]"><WalletCards className="h-4 w-4 text-[#0f766e]" /> Rentang harga / bulan</div><div className="grid grid-cols-2 gap-2"><input type="number" value={searchParams.minPrice} onChange={(e) => setParam('minPrice', e.target.value)} placeholder="Minimum" className="h-11 rounded-xl bg-white px-3 text-sm outline-none ring-1 ring-[#dce6e2] focus:ring-[#0f766e]" /><input type="number" value={searchParams.maxPrice} onChange={(e) => setParam('maxPrice', e.target.value)} placeholder="Maksimum" className="h-11 rounded-xl bg-white px-3 text-sm outline-none ring-1 ring-[#dce6e2] focus:ring-[#0f766e]" /></div></div>
            <div><div className="mb-2 text-xs font-extrabold text-[#16302d]">Hitung jarak dari</div><select value={selectedLandmark.id} onChange={(event) => { const landmark = TANJUNGPINANG_LANDMARKS.find((item) => item.id === event.target.value); if (landmark) setSelectedLandmark(landmark); }} className="h-11 w-full rounded-xl bg-white px-3 text-sm outline-none ring-1 ring-[#dce6e2] focus:ring-[#0f766e]">{TANJUNGPINANG_LANDMARKS.map((landmark) => <option key={landmark.id} value={landmark.id}>{landmark.name}</option>)}</select><label className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#435a56] cursor-pointer"><input type="checkbox" checked={searchParams.onlyAvailable} onChange={(e) => setParam('onlyAvailable', e.target.checked)} className="accent-[#0f766e]" /> Hanya kamar yang tersedia</label></div>
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-[#16302d]">
                <span>Fasilitas wajib</span>
                <button type="button" onClick={resetFilters} className="flex items-center gap-1 font-bold text-[#0f766e] cursor-pointer"><RotateCcw className="h-3.5 w-3.5" /> Reset</button>
              </div>
              <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto">
                {!facilities.length && <p className="text-xs text-[#52525B]">Belum ada fasilitas tercatat.</p>}
                {facilities.map(facility => {
                  const active = searchParams.facilities.includes(facility);
                  return <button key={facility} type="button" aria-pressed={active} onClick={() => toggleFacility(facility)} className={`rounded-full px-3 py-2 text-[11px] font-bold transition-colors cursor-pointer ${active ? 'bg-[#0b5f58] text-white' : 'bg-white text-[#526662] ring-1 ring-[#dce6e2]'}`}>{facility}</button>;
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
