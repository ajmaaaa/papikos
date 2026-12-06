import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import { ShieldAlert, CheckCircle2, RotateCcw } from 'lucide-react';

export default function MoveOutRefundModal() {
  const { activeModal, closeModal, modalData, confirmMoveOutAndRefund } = useApp();

  const booking = modalData?.booking;

  const originalDeposit = booking?.depositAmount || 300000;
  const [deduction, setDeduction] = useState(0);
  const [deductionReason, setDeductionReason] = useState('');

  if (activeModal !== 'moveOutRefund' || !booking) return null;

  const refundAmount = Math.max(0, originalDeposit - deduction);

  const handleSubmit = (e) => {
    e.preventDefault();
    confirmMoveOutAndRefund(booking.id, refundAmount, deduction, deductionReason);
  };

  return (
    <Modal
      isOpen={activeModal === 'moveOutRefund'}
      onClose={closeModal}
      title="Pemeriksaan Kamar & Pengembalian Deposit"
      subtitle={`Konfirmasi keluar sewa dan perhitungan deposit untuk ${booking.bookingCode}`}
      maxWidth="max-w-[480px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 bg-[#F4F4F5] rounded-[8px] space-y-2 text-[13px]">
          <div className="flex justify-between">
            <span className="text-[#3F3F46]">Nomor Kamar:</span>
            <span className="font-semibold text-[#18181B]">{booking.roomNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#3F3F46]">Tanggal Pengajuan Keluar:</span>
            <span className="font-semibold text-[#18181B]">
              {booking.moveOutDate || 'Tanggal Efektif'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#3F3F46]">Alasan Keluar Penyewa:</span>
            <span className="text-[#18181B] italic">"{booking.moveOutReason || 'Lulus kuliah'}"</span>
          </div>
          <div className="border-t border-[#E4E4E7] pt-2 flex justify-between font-bold">
            <span className="text-[#3F3F46]">Total Deposit Tersimpan:</span>
            <span className="text-[#0F766E]">Rp {originalDeposit.toLocaleString('id-ID')}</span>
          </div>
        </div>

        {/* Input Potongan Deposit (jika ada kerusakan) */}
        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
            Potongan Deposit (Bila Ada Kerusakan / Tunggakan)
          </label>
          <input
            type="number"
            min={0}
            max={originalDeposit}
            value={deduction}
            onChange={(e) => setDeduction(Number(e.target.value))}
            placeholder="0"
            className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none"
          />
        </div>

        {deduction > 0 && (
          <div>
            <label className="block text-[13px] font-semibold text-[#18181B] mb-1">
              Alasan Pemotongan Deposit (Wajib Transparan)
            </label>
            <input
              type="text"
              value={deductionReason}
              onChange={(e) => setDeductionReason(e.target.value)}
              placeholder="Contoh: Penggantian kunci kamar patah & biaya kebersihan"
              className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] focus:border-[#0F766E] outline-none"
              required={deduction > 0}
            />
          </div>
        )}

        {/* Summary refund */}
        <div className="p-3 bg-[#DCFCE7] rounded-[8px] text-[14px] font-bold text-[#166534] flex justify-between items-center">
          <span>Jumlah Deposit yang Dikembalikan:</span>
          <span>Rp {refundAmount.toLocaleString('id-ID')}</span>
        </div>

        <p className="text-[11px] text-[#3F3F46]">
          Setelah dikonfirmasi, masa sewa akan diakhiri, kamar kembali berstatus <strong>Tersedia</strong> untuk calon penyewa lain, dan penyewa dapat memberikan rating & ulasan.
        </p>

        <div className="pt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={closeModal}>
            Batal
          </Button>
          <Button type="submit" variant="primary">
            Konfirmasi Keluar & Selesaikan Sewa
          </Button>
        </div>
      </form>
    </Modal>
  );
}
