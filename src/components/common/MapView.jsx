import React, { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { TANJUNGPINANG_LANDMARKS, calculateDistance } from '../../data/landmarks';
import { Navigation, Compass, MapPin } from 'lucide-react';
import L from 'leaflet';
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
import 'leaflet/dist/leaflet.css';

export default function MapView({
  kosList = [],
  selectedKos = null,
  activeLandmark = TANJUNGPINANG_LANDMARKS[0],
  onSelectLandmark = null,
  isPicker = false,
  pickerCoords = null,
  onPickCoords = null,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const { navigate } = useApp();

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Default center Tanjungpinang
    const centerLat = selectedKos?.lat || pickerCoords?.lat || (activeLandmark ? activeLandmark.lat : 0.9167);
    const centerLng = selectedKos?.lng || pickerCoords?.lng || (activeLandmark ? activeLandmark.lng : 104.4667);
    const zoomLevel = selectedKos || pickerCoords ? 15 : 13;

    const map = L.map(mapContainerRef.current, {
      center: [centerLat, centerLng],
      zoom: zoomLevel,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    // Real OpenStreetMap Tile Layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors: Tanjungpinang',
    }).addTo(map);

    const markersGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = markersGroup;
    mapInstanceRef.current = map;

    // Handle Coordinate Picker
    if (isPicker) {
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        if (onPickCoords) {
          onPickCoords({
            lat: Math.round(lat * 10000) / 10000,
            lng: Math.round(lng * 10000) / 10000,
          });
        }
      });
    }

    // Invalidate size to ensure tiles render properly after DOM layout
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);

    return () => {
      clearTimeout(timer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isPicker]);

  // Update Markers when data changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();

    // 1. Render Picker Marker
    if (isPicker && pickerCoords && pickerCoords.lat && pickerCoords.lng) {
      const pickerIcon = L.divIcon({
        className: 'custom-picker-pin',
        html: `
          <div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#0F766E;color:#FFFFFF;box-shadow:0 4px 12px rgba(0,0,0,0.3);border:2px solid #FFFFFF;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
      });

      const pickerMarker = L.marker([pickerCoords.lat, pickerCoords.lng], {
        icon: pickerIcon,
        draggable: true,
      }).addTo(markersGroup);

      pickerMarker.bindPopup('<b>Titik Lokasi Kos</b><br>Seret atau klik peta untuk ubah.');

      pickerMarker.on('dragend', (e) => {
        const { lat, lng } = e.target.getLatLng();
        if (onPickCoords) {
          onPickCoords({
            lat: Math.round(lat * 10000) / 10000,
            lng: Math.round(lng * 10000) / 10000,
          });
        }
      });
      return;
    }

    // 2. Render Landmarks (Titik Acuan Tanjungpinang)
    TANJUNGPINANG_LANDMARKS.forEach((lm) => {
      const isActive = activeLandmark && activeLandmark.id === lm.id;
      const labelWidth = Math.min(286, Math.max(132, Math.ceil(lm.name.length * 6.7 + 34)));
      const landmarkIcon = L.divIcon({
        className: 'landmark-pin',
        html: `
          <div style="display:flex;align-items:center;gap:7px;width:${labelWidth}px;box-sizing:border-box;background:${isActive ? '#17332F' : '#FFFFFF'};color:${isActive ? '#FFFFFF' : '#263733'};padding:7px 10px;border-radius:12px;box-shadow:0 5px 16px rgba(22,49,45,0.18);font-size:11px;font-weight:700;line-height:1.2;white-space:nowrap;cursor:pointer;">
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${isActive ? '#0F766E' : '#64748B'};"></span>
            <span style="display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(lm.name)}</span>
          </div>
        `,
        iconSize: [labelWidth, 32],
        iconAnchor: [Math.round(labelWidth / 2), 16],
      });

      const lmMarker = L.marker([lm.lat, lm.lng], { icon: landmarkIcon }).addTo(markersGroup);

      lmMarker.on('click', () => {
        if (onSelectLandmark) onSelectLandmark(lm);
      });

      lmMarker.bindTooltip(`<b>${escapeHtml(lm.name)}</b><br>${escapeHtml(lm.category)} di Tanjungpinang`, {
        direction: 'top',
      });
    });

    // 3. Render Kos Markers
    const itemsToRender = selectedKos ? [selectedKos] : kosList;

    itemsToRender.forEach((kos) => {
      if (!kos.lat || !kos.lng) return;

      const minPrice = kos.roomTypes?.reduce(
        (min, rt) => Math.min(min, rt.pricePerMonth),
        Infinity
      );
      const priceText =
        !Number.isFinite(minPrice) ? 'Belum ada tarif' : minPrice < 1000000
          ? `${Math.round(minPrice / 1000)}rb`
          : `${(minPrice / 1000000).toFixed(1).replace('.0', '')}jt`;

      const distKm =
        activeLandmark && kos.lat && kos.lng
          ? calculateDistance(kos.lat, kos.lng, activeLandmark.lat, activeLandmark.lng)
          : null;

      const kosIcon = L.divIcon({
        className: 'kos-price-pin',
        html: `
          <div style="background:#0F766E;color:#FFFFFF;font-weight:700;font-size:12px;padding:4px 9px;border-radius:14px;box-shadow:0 2px 8px rgba(15,118,110,0.4);border:1.5px solid #FFFFFF;white-space:nowrap;cursor:pointer;display:inline-block;transition:transform 0.15s ease;">
            ${Number.isFinite(minPrice) ? `Rp ${priceText}` : priceText}
          </div>
        `,
        iconSize: [64, 26],
        iconAnchor: [32, 13],
      });

      const kosMarker = L.marker([kos.lat, kos.lng], { icon: kosIcon }).addTo(markersGroup);

      // Clean, rich Leaflet popup
      const popupHtml = document.createElement('div');
      popupHtml.style.width = '200px';
      popupHtml.style.fontFamily = 'Inter, sans-serif';
      popupHtml.innerHTML = `
        ${kos.images[0] ? `<div style="border-radius:8px;overflow:hidden;margin-bottom:8px;">
          <img src="${escapeHtml(kos.images[0])}" alt="${escapeHtml(kos.name)}" style="width:100%;height:100px;object-fit:cover;display:block;" />
        </div>` : ''}
        <div style="font-weight:700;font-size:13px;color:#18181B;line-height:1.2;margin-bottom:4px;">
          ${escapeHtml(kos.name)}
        </div>
        <div style="font-size:11px;color:#71717A;margin-bottom:4px;">
          ${escapeHtml(kos.district)} ${Number.isFinite(distKm) ? `· ${distKm.toFixed(1)} km ke ${escapeHtml(activeLandmark.name.replace('Kampus ', ''))}` : ''}
        </div>
        <div style="font-weight:700;font-size:13px;color:#0F766E;margin-bottom:8px;">
          ${Number.isFinite(minPrice) ? `Rp ${minPrice.toLocaleString('id-ID')} <span style="font-size:10px;font-weight:normal;color:#71717A;">/ bln</span>` : priceText}
        </div>
        <button id="btn-kos-detail-${kos.id}" style="width:100%;background:#0F766E;color:#FFFFFF;border:none;padding:6px;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer;">
          Lihat Detail Unit
        </button>
      `;

      kosMarker.bindPopup(popupHtml);

      kosMarker.on('popupopen', () => {
        const btn = document.getElementById(`btn-kos-detail-${kos.id}`);
        if (btn) {
          btn.onclick = () => {
            navigate('detail', { kosId: kos.id });
          };
        }
      });
    });

    // If selectedKos, center on it
    if (selectedKos?.lat && selectedKos?.lng) {
      map.setView([selectedKos.lat, selectedKos.lng], 16);
    }
  }, [kosList, selectedKos, activeLandmark, pickerCoords, isPicker]);

  return (
    <div className="relative w-full rounded-[12px] overflow-hidden border border-[#E4E4E7] bg-white shadow-sm">
      {/* Real Map Header Bar */}
      <div className="bg-white border-b border-[#E4E4E7] px-4 py-2.5 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#0F766E]" />
          <span className="text-[13px] font-bold text-[#18181B]">
            Peta Geospasial OpenStreetMap: Kota Tanjungpinang
          </span>
        </div>
        <div className="flex items-center gap-2 text-[12px] text-[#3F3F46]">
          <Navigation className="w-3.5 h-3.5 text-[#0F766E]" />
          <span>{isPicker ? 'Klik peta untuk tentukan lokasi' : 'Peta Jalan & Pesisir Riil'}</span>
        </div>
      </div>

      {/* Real Leaflet Map Container */}
      <div
        ref={mapContainerRef}
        className="w-full h-[360px] md:h-[440px] bg-[#E2E8F0] z-0"
        style={{ minHeight: '360px' }}
      />
    </div>
  );
}
