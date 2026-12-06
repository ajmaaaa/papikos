import React, { useState } from 'react';
import { api, useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import MapView from '../common/MapView';
import { TANJUNGPINANG_DISTRICTS } from '../../data/landmarks';
import ListingPhoto from '../listing/ListingPhoto';
import { uuid } from '../../lib/domain';
import { Plus, Trash2, Upload, MapPin, Check } from 'lucide-react';

function emptyRoomType() {
  return { id: uuid(), name: '', pricePerMonth: '', depositAmount: 0, totalRooms: '', facilitiesText: '' };
}

export default function KosFormModal() {
  const { activeModal, closeModal, modalData, addOrUpdateKos, showToast } = useApp();

  const isEditing = Boolean(modalData?.kos);
  const existingKos = modalData?.kos;

  const [name, setName] = useState(existingKos?.name || '');
  const [district, setDistrict] = useState(existingKos?.district ?? '');
  const [subdistrict, setSubdistrict] = useState(existingKos?.subdistrict || '');
  const [address, setAddress] = useState(existingKos?.address || '');
  const [type, setType] = useState(existingKos?.type ?? '');
  const [contactPhone, setContactPhone] = useState(existingKos?.contactPhone || '');
  const [description, setDescription] = useState(existingKos?.description || '');
  const [rules, setRules] = useState(existingKos?.rules ?? []);
  const [newRule, setNewRule] = useState('');

  const [coords, setCoords] = useState({
    lat: existingKos?.lat ?? '',
    lng: existingKos?.lng ?? '',
  });

  // Photos up to 10 (FR-11)
  const [images, setImages] = useState(existingKos?.images || []);
  const [uploading, setUploading] = useState(false);
  const [generalFacilities, setGeneralFacilities] = useState((existingKos?.generalFacilities || []).join(', '));

  // Room Types (FR-10, FR-13)
  const [roomTypes, setRoomTypes] = useState(() => existingKos?.roomTypes.map(rt => ({
    ...rt, facilitiesText: rt.facilities.join(', '),
  })) ?? [emptyRoomType()]);

  const [activeTab, setActiveTab] = useState('basic'); // 'basic' | 'rooms' | 'photos' | 'map'

  if (activeModal !== 'kosForm') return null;

  const handleAddRule = () => {
    if (newRule.trim()) {
      setRules([...rules, newRule.trim()]);
      setNewRule('');
    }
  };

  const handleRemoveRule = (idx) => {
    setRules(rules.filter((_, i) => i !== idx));
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 10) { showToast('Batas foto', 'Maksimal 10 foto per kos.', 'danger'); return; }
    if (files.some(f => !['image/jpeg', 'image/png'].includes(f.type) || f.size > 2 * 1024 * 1024)) { showToast('Foto tidak sah', 'Gunakan JPG atau PNG maksimal 2 MB per foto.', 'danger'); return; }
    const data = new FormData(); files.forEach(f => data.append('photos[]', f)); setUploading(true);
    try { const result = await api('/api/media/photos', data, 'POST'); setImages(prev => [...prev, ...result.urls]); }
    catch (error) { showToast('Unggahan belum selesai', error.message, 'danger'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const handleRemoveImage = (idx) => {
    setImages(images.filter((_, i) => i !== idx));
  };

  const handleAddRoomType = () => {
    setRoomTypes(previous => [...previous, emptyRoomType()]);
  };

  const handleUpdateRoomType = (index, field, value) => {
    const updated = [...roomTypes];
    updated[index] = { ...updated[index], [field]: value };
    setRoomTypes(updated);
  };

  const handleRemoveRoomType = (index) => {
    if (roomTypes.length <= 1) {
      showToast('Peringatan', 'Minimal harus ada 1 tipe kamar.', 'warning');
      return;
    }
    setRoomTypes(roomTypes.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!name.trim() || !address.trim() || !contactPhone.trim() || !description.trim() || !district || !type || !rules.length) {
      setActiveTab('basic');
      showToast('Data kos belum lengkap', 'Isi informasi kos dan tambahkan minimal satu peraturan.', 'warning');
      return;
    }
    if (!roomTypes.length || roomTypes.some(rt => !rt.name.trim() || !(Number(rt.pricePerMonth) > 0) || rt.totalRooms === '' || Number(rt.totalRooms) < 0)) {
      setActiveTab('rooms');
      showToast('Data kamar belum lengkap', 'Isi nama tipe kamar, tarif, dan jumlah kamar.', 'warning');
      return;
    }
    if (coords.lat === '' || coords.lng === '') {
      setActiveTab('map');
      showToast('Lokasi belum dipilih', 'Tentukan titik lokasi kos pada peta.', 'warning');
      return;
    }

    if (images.length === 0) {
      showToast('Foto Diperlukan', 'Harap unggah minimal 1 foto kos.', 'warning');
      return;
    }

    addOrUpdateKos({
      ...(existingKos || {}),
      name,
      district,
      subdistrict,
      address,
      type,
      contactPhone,
      description,
      rules,
      lat: Number(coords.lat),
      lng: Number(coords.lng),
      images,
      roomTypes: roomTypes.map(({ facilitiesText, ...rt }) => ({
        ...rt, facilities: facilitiesText.split(',').map(value => value.trim()).filter(Boolean),
      })),
      generalFacilities: generalFacilities.split(',').map(v => v.trim()).filter(Boolean),
    });
  };

  return (
    <Modal
      isOpen={activeModal === 'kosForm'}
      onClose={closeModal}
      title={isEditing ? `Ubah Data Kos: ${existingKos.name}` : 'Pendaftaran Properti Kos Baru'}
      subtitle="Isi data properti kos, tipe kamar, tarif sewa, foto, dan titik lokasi peta"
      maxWidth="max-w-[680px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Navigation Tabs inside Form */}
        {/* Tab bar: overflow-x-auto agar bisa digeser di layar 360px */}
        <div className="flex overflow-x-auto border-b border-[#E4E4E7] text-[13px] font-medium">
          {[
            { id: 'basic', label: '1 Informasi Dasar' },
            { id: 'rooms', label: '2 Tipe Kamar & Harga' },
            { id: 'map', label: '3 Titik Lokasi Peta' },
            { id: 'photos', label: `4 Foto (${images.length}/10)` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 pb-2.5 px-3 border-b-2 -mb-px transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#0F766E] text-[#0F766E] font-bold'
                  : 'border-transparent text-[#3F3F46] hover:text-[#18181B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Informasi Dasar */}
        {activeTab === 'basic' && (
          <div className="space-y-3.5">
            <div>
              <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                Nama Kos
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="contoh: Kos Hang Tuah Residence Putri"
                className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] outline-none focus:border-[#0F766E]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                  Kecamatan (Tanjungpinang)
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#E4E4E7] text-[13px] outline-none focus:border-[#0F766E]"
                >
                  <option value="" disabled>Pilih kecamatan</option>
                  {TANJUNGPINANG_DISTRICTS.filter((d) => d !== 'Semua Kecamatan').map(
                    (d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                  Kelurahan
                </label>
                <input
                  type="text"
                  value={subdistrict}
                  onChange={(e) => setSubdistrict(e.target.value)}
                  placeholder="contoh: Dompak / Sei Jang"
                  className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] outline-none focus:border-[#0F766E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                Alamat Lengkap Properti
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Jl. Hang Tuah No. 18, Gang Melati, Tanjungpinang"
                className="w-full p-3 rounded-[8px] border border-[#E4E4E7] text-[13px] outline-none focus:border-[#0F766E]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                  Kategori Tipe Kos
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#E4E4E7] text-[13px] outline-none focus:border-[#0F766E]"
                >
                  <option value="" disabled>Pilih tipe kos</option>
                  <option value="Putri">Khusus Putri</option>
                  <option value="Putra">Khusus Putra</option>
                  <option value="Campur">Campur</option>
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                  Nomor WhatsApp untuk iklan (terlihat publik)
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="0813xxxxxxxx"
                  className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] outline-none focus:border-[#0F766E]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                Deskripsi Kos
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan kenyamanan, akses jalan, dan keunggulan kos Anda..."
                className="w-full p-3 rounded-[8px] border border-[#E4E4E7] text-[13px] outline-none focus:border-[#0F766E]"
              />
            </div>

            {/* Peraturan Kos */}
            <div>
              <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
                Peraturan & Tata Tertib Kos
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newRule}
                  onChange={(e) => setNewRule(e.target.value)}
                  placeholder="Tambah peraturan kos (mis: Jam malam 22.00)"
                  className="flex-1 h-10 px-3 rounded-[8px] border border-[#E4E4E7] text-[13px] outline-none"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleAddRule}>
                  + Tambah
                </Button>
              </div>
              <ul className="space-y-1 max-h-32 overflow-y-auto">
                {rules.map((rule, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between py-1 px-2.5 bg-[#F4F4F5] rounded-[6px] text-[12px] text-[#27272A]"
                  >
                    <span>{rule}</span>
                    {/* p-2 agar target sentuh ≥ 30 px (dari 14 px) */}
                    <button
                      type="button"
                      onClick={() => handleRemoveRule(idx)}
                      className="p-2 rounded text-[#B91C1C] hover:opacity-80 cursor-pointer"
                      aria-label={`Hapus peraturan: ${rule}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Tab 2: Tipe Kamar & Harga (FR-10, FR-13) */}
        {activeTab === 'rooms' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-[14px] font-bold text-[#18181B]">
                  Daftar Tipe Kamar
                </h4>
                <p className="text-[11px] text-[#3F3F46]">
                  Ketersediaan dihitung otomatis: dikurangi sewa aktif, sewa terjadwal, dan kamar yang sedang ditahan.
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={handleAddRoomType}>
                + Tambah Tipe Kamar
              </Button>
            </div>

            <div className="space-y-3">
              {roomTypes.map((rt, idx) => (
                <div
                  key={rt.id || idx}
                  className="p-3.5 bg-[#FAFAFA] rounded-[8px] border border-[#E4E4E7] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[13px] text-[#18181B]">
                      Tipe #{idx + 1}
                    </span>
                    {roomTypes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRoomType(idx)}
                        className="text-[#B91C1C] text-[12px] hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-medium text-[#3F3F46]">
                        Nama Tipe Kamar & Ukuran
                      </label>
                      <input
                        type="text"
                        value={rt.name}
                        onChange={(e) =>
                          handleUpdateRoomType(idx, 'name', e.target.value)
                        }
                        placeholder="Contoh: Kamar VIP AC (4x4m)"
                        className="w-full h-10 px-2.5 rounded-[6px] border border-[#E4E4E7] text-[13px]"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#3F3F46]">
                        Tarif Sewa (Rp / Bulan)
                      </label>
                      <input
                        type="number"
                        value={rt.pricePerMonth}
                        onChange={(e) =>
                          handleUpdateRoomType(idx, 'pricePerMonth', e.target.value === '' ? '' : Number(e.target.value))
                        }
                        className="w-full h-10 px-2.5 rounded-[6px] border border-[#E4E4E7] text-[13px]"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-medium text-[#3F3F46]">
                        Uang Jaminan / Deposit (Rp)
                      </label>
                      <input
                        type="number"
                        value={rt.depositAmount}
                        onChange={(e) =>
                          handleUpdateRoomType(idx, 'depositAmount', Number(e.target.value))
                        }
                        className="w-full h-10 px-2.5 rounded-[6px] border border-[#E4E4E7] text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#3F3F46]">
                        Total Jumlah Kamar Fisik
                      </label>
                      <input
                        type="number"
                        min={(rt.allocatedRooms ?? 0) + (rt.heldRooms ?? 0)}
                        value={rt.totalRooms}
                        onChange={(e) =>
                          handleUpdateRoomType(idx, 'totalRooms', e.target.value === '' ? '' : Number(e.target.value))
                        }
                        className="w-full h-10 px-2.5 rounded-[6px] border border-[#E4E4E7] text-[13px]"
                        required
                      />
                      {isEditing && ((rt.allocatedRooms ?? 0) + (rt.heldRooms ?? 0)) > 0 && (
                        <p className="text-[10px] text-[#71717A] mt-0.5">
                          Min. {(rt.allocatedRooms ?? 0) + (rt.heldRooms ?? 0)} (terpakai + ditahan)
                        </p>
                      )}
                    </div>
                  </div>
                  <label className="block text-[11px] font-medium text-[#3F3F46]">
                    Fasilitas kamar (pisahkan dengan koma)
                    <input value={rt.facilitiesText} onChange={e => handleUpdateRoomType(idx, 'facilitiesText', e.target.value)}
                      className="mt-1 w-full h-10 px-2.5 rounded-[6px] border border-[#E4E4E7] text-[13px]" />
                  </label>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Titik Lokasi Peta (FR-09) */}
        {activeTab === 'map' && (
          <div className="space-y-3">
            <div>
              <h4 className="text-[14px] font-bold text-[#18181B]">
                Tentukan Posisi Kos pada peta
              </h4>
              <p className="text-[12px] text-[#3F3F46]">
                Klik sembarang titik di peta Tanjungpinang untuk menandai lokasi akurat properti kos Anda.
              </p>
            </div>

            <MapView
              isPicker={true}
              pickerCoords={coords.lat !== '' && coords.lng !== '' ? { lat: Number(coords.lat), lng: Number(coords.lng) } : null}
              onPickCoords={(newCoords) => setCoords(newCoords)}
            />

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-[12px] text-[#3F3F46]">Garis Lintang (Latitude)</label>
                <input
                  type="number"
                  step="any"
                  value={coords.lat}
                  onChange={(e) => setCoords((c) => ({ ...c, lat: e.target.value }))}
                  className="w-full h-11 px-2.5 rounded-[6px] border border-[#E4E4E7] font-mono text-[13px]"
                />
              </div>
              <div>
                <label className="text-[12px] text-[#3F3F46]">Garis Bujur (Longitude)</label>
                <input
                  type="number"
                  step="any"
                  value={coords.lng}
                  onChange={(e) => setCoords((c) => ({ ...c, lng: e.target.value }))}
                  className="w-full h-11 px-2.5 rounded-[6px] border border-[#E4E4E7] font-mono text-[13px]"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Unggah Foto Kos (FR-11) */}
        {activeTab === 'photos' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-[14px] font-bold text-[#18181B]">
                  Foto Properti & Kamar ({images.length}/10 Foto)
                </h4>
                <p className="text-[12px] text-[#3F3F46]">
                  Unggah langsung dari perangkat. Foto baru ditayangkan setelah disetujui admin.
                </p>
              </div>
            </div>

            <label className="block rounded-[8px] border border-dashed border-[#A1A1AA] p-4 text-[13px]">
              <span>{uploading ? 'Mengunggah foto…' : 'Pilih foto JPG/PNG, maksimal 2 MB per berkas'}</span>
              <input aria-label="Unggah foto kos" className="mt-3 block w-full" type="file" accept="image/jpeg,image/png" multiple disabled={uploading || images.length >= 10} onChange={handleUpload} />
            </label>
            <label className="block text-[13px]">Fasilitas umum (pisahkan dengan koma)<input value={generalFacilities} onChange={e => setGeneralFacilities(e.target.value)} className="mt-2 w-full h-11 px-3 border border-[#E4E4E7] rounded-[8px]" placeholder="WiFi bersama, parkir motor, dapur bersama" /></label>

            {/* Photos Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-2 max-h-56 overflow-y-auto">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="relative group aspect-[4/3] rounded-[8px] overflow-hidden border border-[#E4E4E7] bg-[#F4F4F5]"
                >
                  <ListingPhoto src={img} alt={`Foto kos ${idx + 1}`} className="w-full h-full object-cover" />
                  {idx === 0 && (
                    <div className="absolute top-1 left-1 bg-[#0F766E] text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                      Utama
                    </div>
                  )}
                  {/* Tombol hapus selalu terlihat (tanpa group-hover) agar bisa disentuh di mobile */}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-1 right-1 p-1.5 bg-black/60 text-white rounded hover:bg-black/80 transition-opacity cursor-pointer"
                    aria-label={`Hapus foto ${idx + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer: flex-wrap agar tombol tidak meluap di 280px */}
        <div className="pt-3 border-t border-[#E4E4E7] flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={closeModal}>
            Batal
          </Button>
          <div className="flex gap-2 ml-auto">
            {activeTab !== 'basic' && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (activeTab === 'rooms') setActiveTab('basic');
                  if (activeTab === 'map') setActiveTab('rooms');
                  if (activeTab === 'photos') setActiveTab('map');
                }}
              >
                Kembali
              </Button>
            )}
            {activeTab !== 'photos' ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  if (activeTab === 'basic') setActiveTab('rooms');
                  else if (activeTab === 'rooms') setActiveTab('map');
                  else if (activeTab === 'map') setActiveTab('photos');
                }}
              >
                Lanjut
              </Button>
            ) : (
              <Button type="submit" variant="primary" disabled={uploading}>
                {isEditing ? 'Simpan Perubahan' : 'Kirim Pendaftaran Kos'}
              </Button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
