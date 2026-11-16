import React from 'react';
import { rupiah } from '../../lib/domain';

export default function CancellationSummary({ result }) {
  if (!result) return null;
  const status = {
    ditinjau: 'Menunggu peninjauan operator', disetujui: 'Disetujui; menunggu proses operator',
    diproses: 'Sedang diproses operator', berhasil: 'Pengembalian dicatat berhasil',
    gagal: 'Pengembalian gagal; hubungi pengelola', ditolak: 'Pengembalian ditolak; hubungi pengelola',
    tidak_diperlukan: 'Tidak ada dana yang perlu dikembalikan',
  }[result.refundStatus] || 'Menunggu peninjauan operator';
  return <section aria-label="Rincian pembatalan" className="space-y-2 rounded-[12px] bg-[#f3f6f4] p-4 text-[13px]">
    <p className="font-semibold">Sewa terjadwal dibatalkan</p>
    <p>Biaya batal: {rupiah(result.fee)}. Deposit kembali penuh: {rupiah(result.depositRefund)}.</p>
    <p className="font-semibold">Total pengembalian: {rupiah(result.totalRefund)}</p>
    <p>{status}</p>
  </section>;
}
