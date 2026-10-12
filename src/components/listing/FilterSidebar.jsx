import React from 'react';
import { useApp } from '../../context/AppContext';
import { TANJUNGPINANG_DISTRICTS, TANJUNGPINANG_LANDMARKS } from '../../data/landmarks';
import Button from '../common/Button';
import { Filter, RotateCcw } from 'lucide-react';

const COMMON_FACILITIES = [
  'AC',
  'Kamar Mandi Dalam',
  'WiFi Cepat',
  'Kasur Springbed',
  'Lemari Pakaian',
  'Meja Belajar',
  'Parkir Motor Luas',
  'Parkir Mobil & Motor Luas',
  'Dapur Bersama Lengkap',
  'CCTV 24 Jam',
];

export default function FilterSidebar({ isMobileModal = false, onCloseMobile = null }) {
  const {
    searchParams,
    setSearchParams,
    selectedLandmark,
    setSelectedLandmark,
  } = useApp();

  const handleFacilityToggle = (fac) => {
    setSearchParams((prev) => {
      const exists = prev.facilities.includes(fac);
      return {
        ...prev,
        facilities: exists
          ? prev.facilities.filter((f) => f !== fac)
          : [...prev.facilities, fac],
      };
    });
  };

  const handleReset = () => {
    setSearchParams({
      keyword: '',
      district: 'Semua Kecamatan',
      type: 'Semua',
      minPrice: '',
      maxPrice: '',
      facilities: [],
      sortBy: 'rating',
      onlyAvailable: false,
    });
  };

  return (
    <aside aria-label="Filter Pencarian Kos" className="w-full lg:w-[280px] bg-white rounded-[22px] p-5 shadow-[0_12px_35px_rgba(29,55,49,.09)] space-y-6">
      <div className="flex items-center justify-between pb-2">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#0F766E]" />
          <h3 className="text-[16px] font-bold text-[#18181B]">
            Filter Pencarian
          </h3>
        </div>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-[12px] text-[#3F3F46] hover:text-[#0F766E] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Atur Ulang</span>
        </button>
      </div>

      {/* Titik Acuan Jarak (Satu Maps FR-18) */}
      <div className="space-y-2">
        <label className="block text-[13px] font-semibold text-[#18181B]">
          Titik Acuan Jarak
        </label>
        <select
          value={selectedLandmark.id}
          onChange={(e) => {
            const matched = TANJUNGPINANG_LANDMARKS.find(
              (lm) => lm.id === e.target.value
            );
            if (matched) setSelectedLandmark(matched);
          }}
          className="w-full h-10 px-3 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] bg-[#FAFAFA] focus:border-[#0F766E] outline-none cursor-pointer"
        >
          {selectedLandmark.id === 'device' && <option value="device">Lokasi perangkat Anda</option>}
          {TANJUNGPINANG_LANDMARKS.map((lm) => (
            <option key={lm.id} value={lm.id}>
              {lm.name} ({lm.category})
            </option>
          ))}
        </select>
        <p className="text-[11px] text-[#3F3F46]">
          Jarak dihitung otomatis dari titik acuan ini ke lokasi kos (km).
        </p>
      </div>

      {/* Tipe Kos */}
      <div className="space-y-2">
        <label className="block text-[13px] font-semibold text-[#18181B]">
          Tipe Kos
        </label>
        <div className="space-y-1.5">
          {['Semua', 'Putri', 'Putra', 'Campur'].map((t) => (
            <label
              key={t}
              className="flex items-center gap-2.5 text-[13px] text-[#27272A] cursor-pointer"
            >
              <input
                type="radio"
                name="typeFilter"
                checked={searchParams.type === t}
                onChange={() => setSearchParams((p) => ({ ...p, type: t }))}
                className="w-4 h-4 text-[#0F766E] accent-[#0F766E] cursor-pointer"
              />
              <span>{t === 'Semua' ? 'Semua Tipe Kos' : `Kos ${t}`}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Kecamatan Tanjungpinang */}
      <div className="space-y-2">
        <label className="block text-[13px] font-semibold text-[#18181B]">
          Kecamatan
        </label>
        <select
          value={searchParams.district}
          onChange={(e) =>
            setSearchParams((p) => ({ ...p, district: e.target.value }))
          }
          className="w-full h-10 px-3 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] bg-[#FAFAFA] focus:border-[#0F766E] outline-none cursor-pointer"
        >
          {TANJUNGPINANG_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {/* Rentang Harga Bulanan */}
      <div className="space-y-2">
        <label className="block text-[13px] font-semibold text-[#18181B]">
          Rentang Harga (Rp/Bulan)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={searchParams.minPrice}
            onChange={(e) =>
              setSearchParams((p) => ({ ...p, minPrice: e.target.value }))
            }
            placeholder="Min: 500.000"
            className="w-full h-10 px-2.5 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] outline-none focus:border-[#0F766E]"
          />
          <input
            type="number"
            value={searchParams.maxPrice}
            onChange={(e) =>
              setSearchParams((p) => ({ ...p, maxPrice: e.target.value }))
            }
            placeholder="Maks: 1.500.000"
            className="w-full h-10 px-2.5 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] outline-none focus:border-[#0F766E]"
          />
        </div>
      </div>

      {/* Fasilitas */}
      <div className="space-y-2">
        <label className="block text-[13px] font-semibold text-[#18181B]">
          Fasilitas Kamar & Bersama
        </label>
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {COMMON_FACILITIES.map((fac) => (
            <label
              key={fac}
              className="flex items-center gap-2 text-[13px] text-[#27272A] cursor-pointer"
            >
              <input
                type="checkbox"
                checked={searchParams.facilities.includes(fac)}
                onChange={() => handleFacilityToggle(fac)}
                className="w-4 h-4 rounded text-[#0F766E] accent-[#0F766E] cursor-pointer"
              />
              <span className="line-clamp-1">{fac}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Hanya Kamar Tersedia (FR-17) */}
      <div className="pt-2 border-t border-[#E4E4E7]">
        <label className="flex items-center gap-2.5 text-[13px] font-medium text-[#18181B] cursor-pointer">
          <input
            type="checkbox"
            checked={searchParams.onlyAvailable}
            onChange={(e) =>
              setSearchParams((p) => ({ ...p, onlyAvailable: e.target.checked }))
            }
            className="w-4 h-4 rounded text-[#0F766E] accent-[#0F766E] cursor-pointer"
          />
          <span>Hanya kamar yang masih tersedia</span>
        </label>
      </div>

      {isMobileModal && (
        <Button variant="primary" fullWidth onClick={onCloseMobile}>
          Terapkan Filter
        </Button>
      )}
    </aside>
  );
}
