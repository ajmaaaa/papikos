import { uuid } from '../../lib/domain';
import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
let snapPromise;
function loadSnap(settings) {
  if (window.snap) return Promise.resolve(window.snap);
  if (!snapPromise) snapPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = settings.midtransProduction ? 'https://app.midtrans.com/snap/snap.js' : 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.dataset.clientKey = settings.midtransClientKey;
    script.onload = () => resolve(window.snap);
    script.onerror = () => { script.remove(); snapPromise = null; reject(new Error('Layanan pembayaran belum dapat dimuat.')); };
    document.head.append(script);
  });
  return snapPromise;
}
export default function MidtransModal() {
  const { activeModal, closeModal, modalData, invoices, settings, processPayment, checkPaymentStatus, refresh, showToast } = useApp();
  const [processing, setProcessing] = useState(false); const [status, setStatus] = useState(''); const requestKey = useRef(uuid());
  if (activeModal !== 'midtrans' || !modalData?.booking) return null;
  const booking = modalData.booking;
  const invoice = invoices.find(i => i.id === modalData.invoice?.id) || invoices.find(i => i.id === booking.currentBillId) || invoices.find(i => i.bookingId === booking.id && i.status === 'belum_lunas');
  const check = async () => { if (!invoice) return; const result = await checkPaymentStatus(invoice.id); if (result) { setStatus(result.status); if (result.status === 'lunas') { showToast('Pembayaran diterima', 'Status server sudah mengonfirmasi pelunasan. Kuitansi tersedia.'); closeModal(); } } };
  const pay = async () => {
    if (!invoice || !settings.paymentConfigured) return; setProcessing(true);
    try {
      const snap = await loadSnap(settings); const result = await processPayment(invoice.id, requestKey.current);
      if (result?.token) snap.pay(result.token, { onSuccess: check, onPending: check, onError: () => { showToast('Pembayaran belum berhasil', 'Periksa status tagihan sebelum mencoba kembali.', 'warning'); check(); }, onClose: () => { refresh().catch(() => {}); showToast('Jendela pembayaran ditutup', 'Penutupan jendela tidak mengubah status pelunasan.', 'warning'); } });
    } catch (e) { showToast('Layanan pembayaran', e.message, 'danger'); }
    finally { setProcessing(false); }
  };
  return <Modal isOpen onClose={closeModal} title="Bayar Tagihan Sewa" subtitle={booking.bookingCode} maxWidth="max-w-[480px]">
    <div className="space-y-4">
      {invoice ? <><div className="rounded-[12px] bg-[#0F766E] text-white p-5"><p className="text-[13px]">{invoice.kind === 'awal' ? 'Tagihan awal' : 'Sewa bulanan'} periode {invoice.period}</p><p className="text-[28px] font-bold mt-2">Rp {invoice.amount.toLocaleString('id-ID')}</p></div>
        <dl className="text-[13px] space-y-2"><div className="flex justify-between"><dt>Sewa</dt><dd>Rp {invoice.rent.toLocaleString('id-ID')}</dd></div><div className="flex justify-between"><dt>Deposit</dt><dd>Rp {invoice.deposit.toLocaleString('id-ID')}</dd></div><div className="flex justify-between"><dt>Jatuh tempo</dt><dd>{new Date(invoice.dueAt).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })}</dd></div></dl>
        <p className="text-[12px] text-[#71717A]">Status pelunasan mengikuti konfirmasi server. Pembayaran bulanan tidak mengenakan deposit kembali.</p>
        {!settings.paymentConfigured && <p className="rounded-[8px] bg-[#FEF3C7] p-3 text-[13px]">Layanan pembayaran belum diaktifkan pengelola. Tagihan tetap tercatat dan belum dianggap lunas.</p>}
        {status && <p className="text-[13px]">Status tagihan: {status.replaceAll('_', ' ')}</p>}
        <Button fullWidth disabled={processing || !settings.paymentConfigured || invoice.status !== 'belum_lunas'} onClick={pay}>{processing ? 'Menyiapkan pembayaran…' : 'Lanjut ke pembayaran'}</Button><Button variant="secondary" fullWidth disabled={!settings.paymentConfigured} onClick={check}>Periksa status pembayaran</Button>
      </> : <p className="text-[14px]">Tidak ada tagihan yang dapat dibayar. Muat ulang riwayat untuk melihat status terbaru.</p>}
    </div>
  </Modal>;
}
