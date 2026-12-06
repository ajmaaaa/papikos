import { jakartaToday } from '../../lib/domain';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { Calendar, AlertCircle } from 'lucide-react';

export default function MoveOutModal() {
  const { activeModal, closeModal, modalData, requestMoveOut } = useApp();

  const booking = modalData?.booking;

  // Min H-30 notification according to FR-32
  const minDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(Date.now() + 30 * 86400000));
  const [moveOutDate, setMoveOutDate] = useState(minDate);
  const [requestException, setRequestException] = useState(false);
  const [reason, setReason] = useState('Lulus kuliah / selesai kontrak kerja di Tanjungpinang');

  if (activeModal !== 'moveOut' || !booking) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    requestMoveOut(booking.id, moveOutDate, reason, requestException);
  };

  return (
    <Modal
      isOpen={activeModal === 'moveOut'}
      onClose={closeModal}
      title="Pengajuan Berhenti Sewa (Keluar Kos)"
      subtitle={`Formulir pemberitahuan keluar sewa kamar ${booking.roomNumber}`}
      maxWidth="max-w-[460px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 bg-[#FEF3C7] text-[#78350F] rounded-[8px] text-[13px] border border-[#FDE68A] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>
            Pemberitahuan berhenti sewa diajukan minimal 30 hari sebelum tanggal keluar efektif agar penagihan bulan berikutnya dihentikan.
          </span>
        </div>

        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1.5">
            Rencana Tanggal Keluar
          </label>
          <input
            type="date"
            value={moveOutDate}
            min={jakartaToday()}
            onChange={(e) => setMoveOutDate(e.target.value)}
            className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1.5">
            Alasan Berhenti Sewa
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Jelaskan alasan keluar sewa..."
            className="w-full p-3 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] focus:border-[#0F766E] outline-none"
            required
          />
        </div>

<label className="flex items-start gap-2 text-[13px]"><input type="checkbox" checked={requestException} onChange={e => setRequestException(e.target.checked)} />Ajukan pengecualian pemberitahuan 30 hari. Keputusan tetap memerlukan persetujuan pemilik.</label>
        <div className="pt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={closeModal}>
            Batal
          </Button>
          <Button type="submit" variant="primary">
            Kirim Pengajuan Keluar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
