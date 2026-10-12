import { jakartaToday } from '../../lib/domain';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import { Calendar, CreditCard, ShieldCheck, AlertCircle } from 'lucide-react';

export default function BookingModal() {
  const { activeModal, closeModal, modalData, currentUser, openModal, createBooking, showToast } = useApp();

  const kos = modalData?.kos;
  const initialRoomType = modalData?.selectedRoomType || kos?.roomTypes[0];

  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState(
    initialRoomType?.id || kos?.roomTypes[0]?.id
  );
  const [startDate, setStartDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0] // Default tomorrow
  );
  const [notes, setNotes] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  if (activeModal !== 'booking' || !kos) return null;

  if (!currentUser) {
    return (
      <Modal
        isOpen={activeModal === 'booking'}
        onClose={closeModal}
        title="Masuk untuk Melanjutkan Pemesanan"
        subtitle="Anda harus memiliki akun terdaftar dan terverifikasi untuk mengajukan sewa kos"
      >
        <div className="py-4 text-center space-y-3">
          <p className="text-[14px] text-[#3F3F46]">
            Silakan masuk atau buat akun baru untuk memesan kamar di <strong>{kos.name}</strong>.
          </p>
          <div className="flex gap-2 justify-center pt-2">
            <Button variant="secondary" onClick={() => openModal('login')}>
              Masuk
            </Button>
            <Button variant="primary" onClick={() => openModal('register')}>
              Daftar Akun Baru
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  if (currentUser.role !== 'tenant') return <Modal isOpen onClose={closeModal} title="Pengajuan kos"><p>Pengajuan kos tersedia untuk akun penyewa.</p></Modal>;
  if (!currentUser.profileComplete) return <Modal isOpen onClose={closeModal} title="Lengkapi akun sebelum mengajukan">
    <p className="mb-4 text-sm">Lengkapi nama sesuai KTP, NIK, dan verifikasi nomor HP. Kos pilihan tetap dapat Anda simpan.</p>
    <Button fullWidth onClick={() => openModal('profile')}>Lengkapi akun</Button>
  </Modal>;

  const selectedRoomType =
    kos.roomTypes.find((rt) => rt.id === selectedRoomTypeId) || kos.roomTypes[0];
  const availableRooms = Math.max(
    0,
    selectedRoomType.availableRooms
  );

  const handleSubmit = (e) => {
    e.preventDefault();

    if (availableRooms <= 0) {
      showToast('Kamar Penuh', 'Tipe kamar ini sedang tidak tersedia.', 'danger');
      return;
    }

    if (!agreeTerms) {
      showToast('Persetujuan Diperlukan', 'Harap setujui peraturan dan ketentuan kos.', 'warning');
      return;
    }

    createBooking({
      kosId: kos.id,
      ownerId: kos.ownerId,
      roomTypeId: selectedRoomType.id,
      roomTypeName: selectedRoomType.name,
      startDate,
      monthlyPrice: selectedRoomType.pricePerMonth,
      depositAmount: selectedRoomType.depositAmount,
      notes,
    });
  };

  return (
    <Modal
      isOpen={activeModal === 'booking'}
      onClose={closeModal}
      title="Pengajuan Pemesanan Kamar"
      subtitle={`Formulir reservasi kamar sewa di ${kos.name}`}
      maxWidth="max-w-[520px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Info Kos Ringkas */}
        <div className="p-3 bg-[#F4F4F5] rounded-[8px] flex items-center justify-between">
          <div>
            <div className="text-[14px] font-bold text-[#18181B]">{kos.name}</div>
            <div className="text-[12px] text-[#3F3F46]">{kos.address}</div>
          </div>
          <Badge color="accent" variant="soft">
            {kos.type}
          </Badge>
        </div>

        {/* Pemilihan Tipe Kamar */}
        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1.5">
            Pilih Tipe Kamar
          </label>
          <div className="space-y-2">
            {kos.roomTypes.map((rt) => {
              const remaining = Math.max(0, rt.availableRooms);
              const isSelected = selectedRoomTypeId === rt.id;
              return (
                <div
                  key={rt.id}
                  onClick={() => setSelectedRoomTypeId(rt.id)}
                  className={`p-3 rounded-[8px] border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'border-[#0F766E] bg-[#F0FDFA] ring-2 ring-[#CCFBF1]'
                      : 'border-[#E4E4E7] bg-white hover:border-[#A1A1AA]'
                  }`}
                >
                  <div>
                    <div className="text-[14px] font-semibold text-[#18181B]">
                      {rt.name}
                    </div>
                    <div className="text-[12px] text-[#3F3F46] mt-0.5">
                      Fasilitas: {rt.facilities.slice(0, 3).join(', ')}
                    </div>
                    <div className="text-[11px] text-[#0F766E] font-medium mt-1">
                      {remaining > 0 ? `Tersedia ${remaining} kamar` : 'Penuh'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[15px] font-bold text-[#18181B]">
                      Rp {rt.pricePerMonth.toLocaleString('id-ID')}
                    </div>
                    <div className="text-[11px] text-[#3F3F46]">/bulan</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tanggal Mulai Menempati */}
        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1.5">
            Tanggal Rencana Mulai Menempati (Check-in)
          </label>
          <input
            type="date"
            value={startDate}
            min={jakartaToday()}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] focus:ring-2 focus:ring-[#CCFBF1] outline-none"
            required
          />
        </div>

        {/* Catatan untuk Pemilik Kos */}
        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1.5">
            Catatan Tambahan untuk Pemilik (Opsional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Rencana tiba sore hari, mohon info kunci..."
            className="w-full p-3 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] focus:border-[#0F766E] focus:ring-2 focus:ring-[#CCFBF1] outline-none"
          />
        </div>

        {/* Rincian Estimasi Biaya Tagihan Pertama */}
        <div className="p-3.5 bg-[#FAFAFA] rounded-[8px] border border-[#E4E4E7] space-y-2 text-[13px]">
          <div className="font-semibold text-[#18181B] mb-1">
            Rincian Tagihan Awal:
          </div>
          <div className="flex justify-between text-[#3F3F46]">
            <span>Sewa Bulan Pertama ({selectedRoomType.name})</span>
            <span className="font-medium text-[#18181B]">
              Rp {selectedRoomType.pricePerMonth.toLocaleString('id-ID')}
            </span>
          </div>
          <div className="flex justify-between text-[#3F3F46]">
            <span>Uang Jaminan / Deposit (Dapat Kembali Saat Keluar)</span>
            <span className="font-medium text-[#18181B]">
              Rp {selectedRoomType.depositAmount.toLocaleString('id-ID')}
            </span>
          </div>
          <div className="border-t border-[#E4E4E7] pt-2 flex justify-between font-bold text-[14px] text-[#18181B]">
            <span>Total Tagihan Pertama</span>
            <span className="text-[#0F766E]">
              Rp {(selectedRoomType.pricePerMonth + selectedRoomType.depositAmount).toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {/* Checklist Persetujuan Tata Tertib */}
        <label className="flex items-start gap-2.5 text-[12px] text-[#27272A] cursor-pointer">
          <input
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            className="w-4 h-4 rounded text-[#0F766E] accent-[#0F766E] mt-0.5 cursor-pointer"
          />
          <span>
            Saya menyetujui seluruh peraturan kos, ketentuan pembayaran bulanan berkala, serta masa pemberitahuan keluar minimal 30 hari.
          </span>
        </label>

        {/* Submit Actions */}
        <div className="pt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={closeModal}>
            Batal
          </Button>
          <Button type="submit" variant="primary" disabled={availableRooms <= 0}>
            {availableRooms > 0 ? 'Kirim Pengajuan Pemesanan' : 'Kamar Tidak Tersedia'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
