import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { rupiah } from '../../lib/domain';
import Modal from '../common/Modal';
import Button from '../common/Button';

export default function CancelBookingModal() {
  const { activeModal, modalData, closeModal, confirmCancellation, previewCancellation, busy } = useApp();
  const [quote, setQuote] = useState(modalData?.quote || null);
  const [notice, setNotice] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const booking = modalData?.booking;
  if (activeModal !== 'cancelBooking' || !booking) return null;
  const confirm = async () => {
    const result = await confirmCancellation(booking.id, quote?.quoteToken);
    if (result) return;
    setRefreshing(true);
    try {
      setQuote(await previewCancellation(booking.id));
      setNotice('Pratinjau diperbarui. Periksa kembali biaya sebelum mengonfirmasi pembatalan.');
    } catch (error) {
      setQuote(null); setNotice(error.message);
    } finally { setRefreshing(false); }
  };
  const tier = quote?.tier === 'cooling_off' ? 'Masa tenang — gratis' : quote?.feeBps === 0 ? 'Gratis berdasarkan jarak tanggal mulai' : `${quote?.feeBps / 100}% dari sewa pertama`;
  return <Modal isOpen onClose={closeModal} title={quote?.paid ? 'Batalkan Sewa Terjadwal' : 'Batalkan Pemesanan'} subtitle={`Pemesanan ${booking.bookingCode}`} maxWidth="max-w-[480px]">
    {notice && <p role="alert" className="text-[13px] text-[#B91C1C]">{notice}</p>}
    {quote?.paid ? <div className="space-y-3 text-[14px]">
      <p>Tingkat biaya: <strong>{tier}</strong>.</p>
      <dl className="grid grid-cols-2 gap-3 rounded-[12px] bg-[#f3f6f4] p-4">
        <dt>Biaya batal</dt><dd className="text-right font-semibold">{rupiah(quote.fee)}</dd>
        <dt>Pengembalian sewa</dt><dd className="text-right">{rupiah(quote.rentRefund)}</dd>
        <dt>Deposit kembali penuh</dt><dd className="text-right">{rupiah(quote.depositRefund)}</dd>
        <dt className="font-semibold">Total pengembalian</dt><dd className="text-right font-bold">{rupiah(quote.totalRefund)}</dd>
      </dl>
      <p className="text-[13px] text-[#536863]">Pengembalian akan ditinjau dan diproses operator; dana belum ditransfer. Kamar dilepas setelah pembatalan berhasil.</p>
    </div> : quote && <p className="text-[14px]">Pembatalan sebelum pembayaran gratis. Jika pembayaran belum pasti, rekonsiliasi dilakukan dahulu dan kamar tetap ditahan sampai statusnya jelas.</p>}
    <div className="flex justify-end gap-2 pt-3">
      <Button variant="secondary" onClick={closeModal} disabled={busy || refreshing}>Kembali</Button>
      <Button variant="danger" onClick={confirm} disabled={!quote || busy || refreshing}>Konfirmasi pembatalan</Button>
    </div>
  </Modal>;
}
