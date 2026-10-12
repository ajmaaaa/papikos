import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { AlertTriangle, Upload, Shield } from 'lucide-react';

export default function DisputeModal() {
  const { activeModal, closeModal, modalData, submitDispute, showToast } = useApp();

  const [category, setCategory] = useState('Fasilitas Tidak Sesuai');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);

  if (activeModal !== 'dispute' || !modalData) return null;

  const { transactionId, kosName, reportedUserId, reportedUserName } = modalData;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!description.trim()) {
      showToast('Keterangan Wajib', 'Jelaskan permasalahan secara rinci.', 'warning');
      return;
    }

    submitDispute({
      transactionId,
      kosName: kosName || 'Kos Terkait',
      reportedUserId,
      reportedUserName,
      category,
      description,
      files,
    });
  };

  return (
    <Modal
      isOpen={activeModal === 'dispute'}
      onClose={closeModal}
      title="Pusat Pengaduan & Mediasi Sengketa"
      subtitle="Laporkan permasalahan transaksi untuk ditengahi secara adil oleh Admin PAPIKOS"
      maxWidth="max-w-[480px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 bg-[#F4F4F5] rounded-[8px] text-[13px] space-y-1">
          <div className="flex justify-between">
            <span className="text-[#3F3F46]">ID Transaksi:</span>
            <span className="font-mono font-semibold text-[#18181B]">{transactionId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#3F3F46]">Properti / Pihak Terkait:</span>
            <span className="font-semibold text-[#18181B]">{kosName}</span>
          </div>
        </div>

        {/* Kategori Pengaduan */}
        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1.5">
            Kategori Permasalahan
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] outline-none focus:border-[#0F766E]"
          >
            <option value="Fasilitas Tidak Sesuai">Fasilitas kamar/kos tidak sesuai deskripsi iklan</option>
            <option value="Pembayaran Bermasalah">Kendala verifikasi pembayaran / pengembalian deposit</option>
            <option value="Pelanggaran Tata Tertib">Pelanggaran jam malam / ketertiban lingkungan</option>
            <option value="Mitra Tidak Responsif">Mitra pemilik / penyewa tidak merespons komplain</option>
            <option value="Lainnya">Masalah lainnya</option>
          </select>
        </div>

        {/* Penjelasan Detail */}
        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1.5">
            Kronologi & Penjelasan Masalah
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan secara terperinci apa yang terjadi, kapan waktu kejadian, dan apa solusi yang Anda harapkan..."
            className="w-full p-3 rounded-[8px] border border-[#E4E4E7] text-[13px] text-[#18181B] focus:border-[#0F766E] outline-none"
            required
          />
        </div>

        {/* Bukti Pendukung */}
        <div>
          <label className="block text-[13px] font-semibold text-[#18181B] mb-1.5">
            Bukti privat (JPG, PNG atau PDF, maksimal 5 MB)
          </label>
          <input type="file" multiple accept="image/jpeg,image/png,application/pdf" onChange={e => setFiles(Array.from(e.target.files || []))} className="w-full text-[13px]" />
        </div>

        <div className="flex items-center gap-2 text-[12px] text-[#3F3F46]">
          <Shield className="w-4 h-4 text-[#0F766E] flex-shrink-0" />
          <span>Bukti hanya dapat diakses pihak transaksi dan admin. Klarifikasi serta hasil penanganan dicatat dalam pengaduan.</span>
        </div>

        <div className="pt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={closeModal}>
            Batal
          </Button>
          <Button type="submit" variant="danger">
            Kirimkan Laporan Pengaduan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
