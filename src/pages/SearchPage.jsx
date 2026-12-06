import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import KosCard from '../components/listing/KosCard';
import FilterSidebar from '../components/listing/FilterSidebar';
import MapView from '../components/common/MapView';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { calculateDistanceExact } from '../data/landmarks';
import {
  Search,
  Filter,
  SlidersHorizontal,
  Map,
  Grid,
  X,
  Building,
} from 'lucide-react';

export default function SearchPage() {
  const {
    kostList,
    searchParams,
    setSearchParams,
    selectedLandmark,
    setSelectedLandmark,
    showToast,
    shouldOpenFilter,
    setShouldOpenFilter,
  } = useApp();

  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  useEffect(() => {
    if (shouldOpenFilter) {
      setIsMobileFilterOpen(true);
      setShouldOpenFilter(false);
    }
  }, [shouldOpenFilter, setShouldOpenFilter]);

  const [locating, setLocating] = useState(false);
  const locate = () => {
    if (!navigator.geolocation) { showToast('Lokasi belum tersedia', 'Pilih titik acuan pada filter.', 'warning'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(position => {
      setSelectedLandmark({ id: 'device', name: 'Lokasi saya', lat: position.coords.latitude, lng: position.coords.longitude });
      setSearchParams(prev => ({ ...prev, sortBy: 'distance' })); setLocating(false);
    }, () => { setLocating(false); showToast('Izin lokasi tidak diberikan', 'Gunakan titik acuan manual untuk mengurutkan jarak.', 'warning'); }, { timeout: 10000, maximumAge: 60000 });
  };
  const distanceOrigin =
    selectedLandmark &&
    Number.isFinite(selectedLandmark.lat) &&
    Number.isFinite(selectedLandmark.lng)
      ? selectedLandmark
      : null;
  const radiusKm =
    searchParams.maxDistanceKm === '' || searchParams.maxDistanceKm == null
      ? null
      : Number(searchParams.maxDistanceKm);
  const hasRadius =
    Boolean(distanceOrigin) && Number.isFinite(radiusKm) && radiusKm > 0;
  const needsDistance = Boolean(
    distanceOrigin && (hasRadius || searchParams.sortBy === 'distance')
  );
  const distanceOriginLabel =
    selectedLandmark?.id === 'device'
      ? 'lokasi perangkat Anda'
      : selectedLandmark?.name || 'titik acuan';

  const matchingRooms = k => k.roomTypes.filter(rt => {
    if (searchParams.minPrice && rt.pricePerMonth < Number(searchParams.minPrice)) return false;
    if (searchParams.maxPrice && rt.pricePerMonth > Number(searchParams.maxPrice)) return false;
    if (searchParams.onlyAvailable && rt.availableRooms < 1) return false;
    const facilities = [...(k.generalFacilities || []), ...(rt.facilities || [])];
    return searchParams.facilities.every(required => facilities.some(f => f.trim().toLowerCase() === required.toLowerCase()));
  });

  // Filter & Sorting Logic (FR-15, FR-16, FR-17, FR-18)
  const filteredKosts = useMemo(() => {
    return kostList
      .filter((k) => k.status === 'verified')
      .filter((k) => {
        // Keyword search (nama, alamat, kelurahan, deskripsi)
        if (searchParams.keyword) {
          const kw = searchParams.keyword.toLowerCase();
          const matchName = k.name.toLowerCase().includes(kw);
          const matchAddr = k.address.toLowerCase().includes(kw);
          const matchDesc = k.description.toLowerCase().includes(kw);
          const matchDist = k.district.toLowerCase().includes(kw) || (k.subdistrict || '').toLowerCase().includes(kw);
          if (!matchName && !matchAddr && !matchDesc && !matchDist) return false;
        }

        // District filter
        if (
          searchParams.district &&
          searchParams.district !== 'Semua Kecamatan' &&
          k.district !== searchParams.district
        ) {
          return false;
        }

        // Kos Type filter
        if (
          searchParams.type &&
          searchParams.type !== 'Semua' &&
          k.type !== searchParams.type
        ) {
          return false;
        }

        return true;
      })
      .map(k => {
        const roomTypes = matchingRooms(k);
        if (!roomTypes.length) return null;
        return {
          ...k,
          roomTypes,
          distanceKm: needsDistance
            ? calculateDistanceExact(k.lat, k.lng, distanceOrigin.lat, distanceOrigin.lng)
            : null,
        };
      })
      .filter(Boolean)
      .filter(k => !hasRadius || k.distanceKm <= radiusKm)
      .sort((a, b) => {
        const minA = a.roomTypes.reduce((min, rt) => Math.min(min, rt.pricePerMonth), Infinity);
        const minB = b.roomTypes.reduce((min, rt) => Math.min(min, rt.pricePerMonth), Infinity);

        if (searchParams.sortBy === 'price_asc') return minA - minB;
        if (searchParams.sortBy === 'price_desc') return minB - minA;
        if (searchParams.sortBy === 'newest') return Number(b.id) - Number(a.id);
        if (searchParams.sortBy === 'distance' && needsDistance) {
          return a.distanceKm - b.distanceKm;
        }
        // Default: rating tertinggi
        return b.rating - a.rating;
      });
  }, [kostList, searchParams, selectedLandmark, distanceOrigin, hasRadius, radiusKm, needsDistance]);

  const distanceContext =
    !distanceOrigin || (!hasRadius && searchParams.sortBy !== 'distance')
      ? ''
      : hasRadius
        ? `Radius ${radiusKm} km dari ${distanceOriginLabel}${searchParams.sortBy === 'distance' ? ', diurutkan dari yang terdekat' : ''}. Jarak garis lurus.`
        : `Diurutkan dari yang terdekat ke ${distanceOriginLabel}. Jarak garis lurus.`;

  return (
    <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-7 lg:px-8 py-10 space-y-8">
      {/* Header Pencarian & Active Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[24px] bg-[#eaf3ef] p-6 sm:p-8 shadow-[0_12px_32px_rgba(29,55,49,.07)]">
        <div>
          <h1 className="text-[28px] font-black text-[#17332f] tracking-[-.035em]">
            Temukan kos yang paling pas
          </h1>
          <p className="text-[13px] text-[#60736f] mt-1">
            Ditemukan <strong>{filteredKosts.length} properti</strong> kos terverifikasi sesuai kriteria
          </p>
          {distanceContext && (
            <p id="distance-context" className="text-[12px] text-[#526662] mt-1" aria-live="polite">
              {distanceContext}
            </p>
          )}
        </div>

        {/* View Switcher & Sort Dropdown */}
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          {/* Mobile Filter Trigger Button */}
          <Button
            variant="secondary"
            size="sm"
            icon={Filter}
            onClick={() => setIsMobileFilterOpen(true)}
            className="lg:hidden"
          >
            Filter
          </Button>

          <Button variant="secondary" size="sm" disabled={locating} onClick={locate}>{locating ? 'Mencari lokasi…' : 'Gunakan lokasi saya'}</Button>
          {/* Sort By Dropdown (FR-17) */}
          <div className="flex items-center gap-2">
            <label htmlFor="sort-by" className="text-[13px] text-[#3F3F46] sr-only sm:not-sr-only">
              Urutkan:
            </label>
            <select
              id="sort-by"
              name="sortBy"
              value={searchParams.sortBy}
              onChange={(e) =>
                setSearchParams((prev) => ({ ...prev, sortBy: e.target.value }))
              }
              className="h-10 px-3 rounded-[8px] border border-[#E4E4E7] text-[13px] font-medium text-[#18181B] bg-white outline-none cursor-pointer focus:border-[#0F766E]"
            >
              <option value="rating">Rating Tertinggi</option>
              <option value="distance">Jarak terdekat</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
              <option value="newest">Listing Terbaru</option>
            </select>
          </div>

          {/* Radius Jarak (opsional) */}
          <div className="flex items-center gap-2">
            <label htmlFor="radius-jarak" className="text-[13px] text-[#3F3F46]">
              Radius jarak:
            </label>
            <select
              id="radius-jarak"
              name="maxDistanceKm"
              value={searchParams.maxDistanceKm ?? ''}
              onChange={(e) =>
                setSearchParams((prev) => ({ ...prev, maxDistanceKm: e.target.value }))
              }
              className="h-10 px-3 rounded-[8px] border border-[#E4E4E7] text-[13px] font-medium text-[#18181B] bg-white outline-none cursor-pointer focus:border-[#0F766E]"
            >
              <option value="">Tanpa batas</option>
              <option value="1">1 km</option>
              <option value="3">3 km</option>
              <option value="5">5 km</option>
              <option value="10">10 km</option>
            </select>
          </div>

          {/* Toggle View: Grid or Map */}
          <div className="flex items-center bg-[#F4F4F5] p-1 rounded-[8px] border border-[#E4E4E7]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-[#0F766E] shadow-sm'
                  : 'text-[#3F3F46] hover:text-[#18181B]'
              }`}
              title="Tampilan Kartu"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-white text-[#0F766E] shadow-sm'
                  : 'text-[#3F3F46] hover:text-[#18181B]'
              }`}
              title="Tampilan peta"
            >
              <Map className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Layout: Sidebar 280px + Grid Hasil (DESIGN.md §8.2) */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Desktop Sidebar Filter (lebar 280px) */}
        <div className="hidden lg:block flex-shrink-0">
          <FilterSidebar />
        </div>

        {/* Mobile Filter Modal */}
        {isMobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40">
            <div className="w-full sm:max-w-md bg-white rounded-t-[16px] sm:rounded-[16px] max-h-[85vh] overflow-y-auto p-5 animate-in slide-in-from-bottom duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7] mb-3">
                <span className="font-bold text-[16px]">Filter Pencarian</span>
                <button
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="p-1 text-[#3F3F46] hover:text-[#18181B]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FilterSidebar
                isMobileModal={true}
                onCloseMobile={() => setIsMobileFilterOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Right Content Area: Results */}
        <div className="flex-1 w-full space-y-6">
          {viewMode === 'map' ? (
            <div className="space-y-4">
              <MapView
                kosList={filteredKosts}
                activeLandmark={selectedLandmark}
                onSelectLandmark={(lm) => setSelectedLandmark(lm)}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredKosts.map((kos) => (
                  <KosCard key={kos.id} kos={kos} />
                ))}
              </div>
            </div>
          ) : filteredKosts.length === 0 ? (
            /* Empty State per DESIGN.md §7.10 */
            <div className="bg-white rounded-[12px] p-12 text-center border border-[#E4E4E7] space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#F4F4F5] text-[#3F3F46] flex items-center justify-center mx-auto">
                <Building className="w-6 h-6" />
              </div>
              <h3 className="text-[18px] font-bold text-[#18181B]">
                Tidak Ada Kos yang Cocok
              </h3>
              <p className="text-[14px] text-[#3F3F46] max-w-sm mx-auto">
                {hasRadius
                  ? `Tidak ada kos dalam radius ${radiusKm} km. Longgarkan radius atau filter lain.`
                  : 'Longgarkan filter atau kata kunci, lalu coba lagi.'}
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setSearchParams({
                    keyword: '',
                    district: 'Semua Kecamatan',
                    type: 'Semua',
                    minPrice: '',
                    maxPrice: '',
                    facilities: [],
                    sortBy: 'rating',
                    onlyAvailable: false,
                    maxDistanceKm: '',
                  })
                }
              >
                Reset Semua Filter
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
              {filteredKosts.map((kos) => (
                <KosCard key={kos.id} kos={kos} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
