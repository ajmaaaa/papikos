// Titik acuan untuk pengurutan jarak garis lurus di Tanjungpinang.

export const TANJUNGPINANG_LANDMARKS = [
  {
    id: 'umrah-dompak',
    name: 'Kampus UMRAH Dompak',
    category: 'Kampus',
    address: 'Pulau Dompak, Bukit Bestari, Tanjungpinang',
    lat: 0.8655,
    lng: 104.4795,
  },
  {
    id: 'umrah-senggarang',
    name: 'Kampus UMRAH Senggarang',
    category: 'Kampus',
    address: 'Senggarang, Tanjungpinang Kota',
    lat: 0.9490,
    lng: 104.4485,
  },
  {
    id: 'poltekkes-tpi',
    name: 'Poltekkes Kemenkes Tanjungpinang',
    category: 'Kampus',
    address: 'Jl. Arief Rahman Hakim No. 1, Tanjungpinang',
    lat: 0.9025,
    lng: 104.4840,
  },
  {
    id: 'stie-pembangunan',
    name: 'STIE Pembangunan Tanjungpinang',
    category: 'Kampus',
    address: 'Jl. R.H. Fisabilillah No. 34, Batu 8, Tanjungpinang',
    lat: 0.9140,
    lng: 104.4710,
  },
  {
    id: 'rsud-rat',
    name: 'RSUD Raja Ahmad Tabib (Batu 8)',
    category: 'Fasilitas Kesehatan',
    address: 'Jl. WR Supratman No. 100, Tanjungpinang Timur',
    lat: 0.9165,
    lng: 104.4920,
  },
  {
    id: 'tcc-mall',
    name: 'Tanjungpinang City Center (TCC Mall)',
    category: 'Pusat Perbelanjaan',
    address: 'Jl. A. Yani, Batu 8 Atas, Tanjungpinang',
    lat: 0.9130,
    lng: 104.4890,
  },
  {
    id: 'pelabuhan-sbp',
    name: 'Pelabuhan Sri Bintan Pura',
    category: 'Transportasi',
    address: 'Jl. Hang Tuah, Tanjungpinang Kota',
    lat: 0.9270,
    lng: 104.4420,
  }
];

export const TANJUNGPINANG_DISTRICTS = [
  'Semua Kecamatan',
  'Bukit Bestari',
  'Tanjungpinang Timur',
  'Tanjungpinang Barat',
  'Tanjungpinang Kota'
];

/**
 * Menghitung jarak geodesik dua titik koordinat bumi (rumus Haversine)
 * dalam kilometer tanpa pembulatan. Cocok untuk perbandingan batas radius.
 */
export function calculateDistanceExact(lat1, lon1, lat2, lon2) {
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return Infinity;
  const R = 6371; // Radius bumi dalam km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return R * c;
}

/**
 * Jarak dua titik koordinat bumi dalam kilometer, dibulatkan ke satu desimal
 * untuk tampilan (NFR-20). Batas radius memakai calculateDistanceExact.
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const distance = calculateDistanceExact(lat1, lon1, lat2, lon2);
  return Number.isFinite(distance) ? Math.round(distance * 10) / 10 : Infinity;
}
