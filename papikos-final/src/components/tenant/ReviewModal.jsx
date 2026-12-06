import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { Star } from 'lucide-react';

export default function ReviewModal() {
  const { activeModal, closeModal, modalData, addReview, showToast, busy } = useApp();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  if (activeModal !== 'review' || !modalData) return null;

  const { kosId, kosName, bookingId } = modalData;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!bookingId) {
      showToast('Belum Memenuhi Syarat', 'Ulasan hanya dapat diberikan setelah menyelesaikan masa sewa di kos ini.', 'warning');
      return;
    }
    if (!comment.trim() || comment.trim().length < 3) {
      showToast('Wajib Diisi', 'Silakan tulis ulasan minimal 3 karakter mengenai pengalaman Anda.', 'warning');
      return;
    }
    await addReview({ bookingId, kosId, rating, comment: comment.trim() });
  };

  return (
    <Modal
      isOpen={activeModal === 'review'}
      onClose={closeModal}
      title="Beri Rating & Ulasan Kos"
      subtitle={`Bagikan pengalaman nyata Anda tinggal di ${kosName || 'kos ini'}`}
      maxWidth="max-w-[460px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Rating Stars Selection */}
        <div className="text-center py-2">
          <label className="block text-[13px] font-semibold text-[#18181B] mb-2">
            Pilih Nilai Kepuasan (Skala 1 - 5 Bintang)
          </label>
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-1.5 transition-transform hover:scale-125 cursor-pointer"
              >
                <Star
                  className={`w-8 h-8 ${
                    star <= rating
                      ? 'fill-[#18181B] text-[#18181B]'
                      : 'text-[#E4E4E7]'
                  }`}
                />
              </button>
            ))}
          </div>
          <div className="mt-2 text-[14px] font-bold text-[#0F766E]">
            {rating === 5 && 'Sangat Memuaskan (5/5)'}
            {rating === 4 && 'Bagus & Nyaman (4/5)'}
            {rating === 3 && 'Cukup Baik (3/5)'}
            {rating === 2 && 'Kurang Memuaskan (2/5)'}
            {rating === 1 && 'Sangat Mengecewakan (1/5)'}
          </div>
        </div>

        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1.5">
            Ulasan Tertulis
          </label>
          <textarea
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Ceritakan tentang kebersihan, keramahan pemilik kos, kecepatan internet WiFi, air bersih, dan kenyamanan lingkungan..."
            className="w-full p-3 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] focus:border-[#0F766E] outline-none"
            required
          />
        </div>

        <p className="text-[11px] text-[#3F3F46]">
          Ulasan Anda akan membantu calon mahasiswa dan pekerja lain di Tanjungpinang dalam memilih kos yang tepat.
        </p>

        <div className="pt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={closeModal} disabled={busy}>
            Batal
          </Button>
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? 'Mengirim…' : 'Publikasikan Ulasan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
