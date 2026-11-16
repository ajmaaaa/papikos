import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { localDate, rupiah } from '../../lib/domain';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
export default function LeaseManagerModal() {
  const { activeModal, closeModal, modalData, bookings, invoices = [], decideMoveOut, confirmPhysicalExit, decideDeposit, recordDepositTransfer, mutate } = useApp();
  const booking = bookings.find(b => b.id === modalData?.booking?.id) || modalData?.booking;
  const [reason, setReason] = useState(''); const [date, setDate] = useState(booking?.moveOutDate || today()); const [exception, setException] = useState(Boolean(booking?.exitExceptionRequested));
  const [physical, setPhysical] = useState(false); const [deduction, setDeduction] = useState(0); const [reference, setReference] = useState(''); const [file, setFile] = useState(null); const [transferResult, setTransferResult] = useState('berhasil');
  if (!['moveOutRefund', 'terminateLease'].includes(activeModal) || !modalData?.booking) return null;
  const unpaidBills = invoices.filter(bill => bill.bookingId === booking.id && bill.status === 'belum_lunas');
  const field = (label, node) => <label className="block text-[13px] space-y-2"><span>{label}</span>{node}</label>;
  const inputClass = 'w-full h-11 px-3 rounded-[8px] border border-[#E4E4E7]';
  if (activeModal === 'terminateLease') return <Modal isOpen onClose={closeModal} title="Jadwalkan Akhir Sewa" subtitle={`Pemesanan ${booking.bookingCode}`} maxWidth="max-w-[480px]">
    <form className="space-y-4" onSubmit={async e => { e.preventDefault(); if (await mutate(`/api/bookings/${booking.id}/termination`, { date, reason })) closeModal(); }}>
      <p className="text-[13px]">Tunggakan harus mencapai ambang {booking.arrearsDays} hari yang tersimpan pada sewa. Kamar tetap dialokasikan sampai keluar fisik.</p>
      {field('Tanggal efektif', <input className={inputClass} type="date" min={today()} required value={date} onChange={e => setDate(e.target.value)} />)}
      {field('Alasan', <textarea className={`${inputClass} h-24 py-3`} required minLength={3} value={reason} onChange={e => setReason(e.target.value)} />)}<Button type="submit" fullWidth>Catat jadwal akhir</Button>
    </form></Modal>;
  return <Modal isOpen onClose={closeModal} title="Kelola Keluar Kos dan Deposit" subtitle={`Pemesanan ${booking.bookingCode}`} maxWidth="max-w-[560px]">
    <div className="space-y-6">
      {unpaidBills.length > 0 && <section className="space-y-2 rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] p-3 text-[13px] text-[#78350F]" aria-label="Tagihan belum lunas">
        <h3 className="font-semibold">Tagihan belum lunas: {rupiah(unpaidBills.reduce((sum, bill) => sum + bill.amount, 0))}</h3>
        <ul className="space-y-1">{unpaidBills.map(bill => <li key={bill.id}>{bill.kind === 'awal' ? 'Tagihan awal' : 'Sewa bulanan'} {bill.period}: {rupiah(bill.amount)}. Jatuh tempo {localDate(bill.dueAt)}.</li>)}</ul>
        <p>Tunggakan tetap tercatat setelah keluar fisik. Keputusan deposit dicatat terpisah.</p>
      </section>}
      {booking.exitStatus === 'menunggu' && <form className="space-y-3" onSubmit={async e => { e.preventDefault(); await decideMoveOut(booking.id, { action: 'accept', effectiveDate: date, reason, exception }); }}>
        <h3 className="font-semibold">Keputusan pengajuan keluar</h3><p className="text-[13px]">Tanggal usulan {booking.moveOutDate}. Alasan penyewa: {booking.moveOutReason}</p>
        {booking.exitExceptionRequested && <p className="text-[13px] text-[#78350F]">Penyewa meminta pengecualian H-30. Keputusan dan alasan tetap diberikan oleh pemilik.</p>}
        {field('Tanggal efektif yang disetujui', <input type="date" required min={today()} value={date} onChange={e => setDate(e.target.value)} className={inputClass} />)}
        {field('Catatan keputusan', <textarea required minLength={3} className={`${inputClass} h-20 py-2`} value={reason} onChange={e => setReason(e.target.value)} />)}
        <label className="flex gap-2 text-[13px]"><input type="checkbox" checked={exception} onChange={e => setException(e.target.checked)} />Setujui pengecualian pemberitahuan 30 hari dengan alasan di atas</label>
        <div className="flex gap-2"><Button type="submit">Setujui tanggal keluar</Button><Button variant="danger" disabled={reason.trim().length < 3} onClick={() => decideMoveOut(booking.id, { action: 'reject', reason })}>Tolak pengajuan</Button></div>
      </form>}
      {booking.status !== 'completed' && booking.effectiveExitDate && <form className="space-y-3" onSubmit={async e => { e.preventDefault(); await confirmPhysicalExit(booking.id, { actualDate: date, physicalExitConfirmed: physical }); }}>
        <h3 className="font-semibold">Konfirmasi keluar fisik</h3><p className="text-[13px]">Tanggal akhir {booking.effectiveExitDate}. Persetujuan tanggal belum membebaskan kamar.</p>
        {field('Tanggal penghuni benar-benar keluar', <input className={inputClass} required type="date" min={booking.effectiveExitDate} max={today()} value={date} onChange={e => setDate(e.target.value)} />)}
        <label className="flex gap-2 text-[13px]"><input type="checkbox" checked={physical} onChange={e => setPhysical(e.target.checked)} />Saya sudah memeriksa kamar dan penghuni benar-benar keluar</label><Button type="submit" disabled={!physical || booking.effectiveExitDate > today()}>Konfirmasi keluar fisik</Button>
      </form>}
      {booking.status !== 'completed' && !booking.effectiveExitDate && booking.exitStatus !== 'menunggu' && <p className="text-[13px]">Belum ada tanggal akhir yang disetujui. Penyewa dapat mengajukan keluar; pemutusan karena tunggakan harus memenuhi ambang kebijakan.</p>}
      {booking.status === 'completed' && booking.depositReceived === 0 && <p className="text-[13px]">Tidak ada deposit yang diterima. Tidak diperlukan pengembalian dana.</p>}
      {booking.status === 'completed' && booking.depositReceived > 0 && !['berhasil', 'selesai_tanpa_transfer'].includes(booking.depositReturnStatus) && <form className="space-y-3" onSubmit={async e => { e.preventDefault(); await decideDeposit(booking.id, { refund: booking.depositReceived - deduction, deduction, reason }); }}>
        <h3 className="font-semibold">Keputusan deposit</h3><p className="text-[13px]">Deposit diterima Rp {booking.depositReceived.toLocaleString('id-ID')}. Keputusan tidak menyatakan transfer telah selesai.</p>
        {field('Potongan', <input type="number" required min={0} max={booking.depositReceived} value={deduction} onChange={e => setDeduction(Number(e.target.value))} className={inputClass} />)}
        {field('Alasan potongan', <textarea className={`${inputClass} h-20 py-2`} required={deduction > 0} value={reason} onChange={e => setReason(e.target.value)} />)}
        <p className="font-semibold text-[14px]">Nominal kembali Rp {(booking.depositReceived - deduction).toLocaleString('id-ID')}</p><Button type="submit">Simpan keputusan deposit</Button>
      </form>}
      {['menunggu_transfer', 'diproses', 'gagal'].includes(booking.depositReturnStatus) && <form className="space-y-3" onSubmit={async e => { e.preventDefault(); const data = new FormData(); data.append('result', transferResult); data.append('reference', reference); data.append('reason', reason); if (file) data.append('proof', file); await recordDepositTransfer(booking.id, data); }}>
        <h3 className="font-semibold">Catat hasil transfer nyata</h3><p className="text-[13px]">Nominal kembali Rp {booking.depositReturnAmount?.toLocaleString('id-ID')}.</p>
        <select className={inputClass} value={transferResult} onChange={e => setTransferResult(e.target.value)}><option value="berhasil">Transfer berhasil</option><option value="gagal">Transfer gagal</option></select>
        {field('Nomor referensi transfer', <input className={inputClass} required={transferResult === 'berhasil'} value={reference} onChange={e => setReference(e.target.value)} />)}
        {field('Bukti transfer privat (JPG, PNG atau PDF, maksimal 5 MB)', <input type="file" accept="image/jpeg,image/png,application/pdf" required={transferResult === 'berhasil'} onChange={e => setFile(e.target.files[0])} />)}
        {field('Catatan hasil', <textarea className={`${inputClass} h-20 py-2`} required={transferResult === 'gagal'} value={reason} onChange={e => setReason(e.target.value)} />)}<Button type="submit">Catat hasil transfer</Button>
      </form>}
      {['berhasil', 'selesai_tanpa_transfer'].includes(booking.depositReturnStatus) && <p className="text-[13px]">Pengembalian deposit selesai: {booking.depositReturnStatus === 'berhasil' ? 'Transfer tercatat berdasarkan bukti.' : 'Seluruh deposit dipotong dengan alasan. Tidak ada transfer dana.'}</p>}
    </div>
  </Modal>;
}
