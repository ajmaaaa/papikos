import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Button from '../common/Button';
import { rupiah, localDate } from '../../lib/domain';

export default function FinancePanel() {
  const { currentUser, payouts, refundCases, transactions, mutate, busy } = useApp();
  const [attempt, setAttempt] = useState(''); const [amount, setAmount] = useState(''); const [reference, setReference] = useState('');
  const [caseId, setCaseId] = useState(''); const [status, setStatus] = useState('disetujui'); const [reason, setReason] = useState(''); const [refundReference, setRefundReference] = useState('');
  if (!currentUser) return null;
  const eligible = transactions.filter(t => t.payoutAvailable > 0);
  const selected = eligible.find(t => t.attemptId === attempt);
  const openRefundCases = refundCases.filter(c => !['berhasil', 'ditolak'].includes(c.status));
  const submitPayout = async event => {
    event.preventDefault();
    if (!selected) return;
    const form = event.currentTarget;
    const body = new FormData(form);
    if (await mutate('/api/payouts', body)) {
      form.reset();
      setAttempt(''); setReference(''); setAmount('');
    }
  };
  const submitRefund = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (await mutate(`/api/refunds/${caseId}/decision`, new FormData(form))) {
      form.reset();
      setCaseId(''); setStatus('disetujui'); setReason(''); setRefundReference('');
    }
  };
  const input = 'w-full min-h-11 rounded-[8px] border border-[#E4E4E7] bg-white px-3 text-[13px]';
  return <section className="space-y-5 rounded-[12px] border border-[#E4E4E7] bg-white p-5">
    <div><h2 className="text-[18px] font-semibold">Pencairan dan pengembalian dana</h2><p className="text-[13px] text-[#71717A] mt-1">Hak sewa, deposit titipan, pencairan nyata dan refund dicatat terpisah.</p></div>
    <div className="grid sm:grid-cols-2 gap-4"><div className="rounded-lg bg-[#F4F4F5] p-4"><p className="text-[12px]">Pencairan tercatat berhasil</p><p className="text-xl font-semibold mt-1">{rupiah(payouts.filter(p => p.status === 'berhasil').reduce((n, p) => n + p.amount, 0))}</p></div><div className="rounded-lg bg-[#F4F4F5] p-4"><p className="text-[12px]">Refund gateway tercatat</p><p className="text-xl font-semibold mt-1">{rupiah(transactions.reduce((n, t) => n + t.refunded, 0))}</p></div></div>
    {payouts.length > 0 && <div className="space-y-3">{payouts.map(p => <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 text-[13px]"><div><strong>{rupiah(p.amount)}</strong><p className="text-[#71717A]">{p.reference || 'Menunggu referensi'} · {p.status} · {localDate(p.paidAt)}</p></div>{p.proofUrl && <a className="text-[#0F766E] underline" href={p.proofUrl} target="_blank" rel="noopener noreferrer">Bukti pencairan</a>}</div>)}</div>}
    {currentUser.role === 'admin' && <>
      <form className="space-y-3" onSubmit={submitPayout}>
        <h3 className="font-semibold text-[15px]">Catat pencairan faktual</h3><p className="text-[12px] text-[#71717A]">Catat transfer manual beserta bukti. Sewa terjadwal belum dapat dicairkan; biaya batal baru dapat dicairkan setelah refund penyewa selesai.</p>
        <label className="block text-[13px]">Pembayaran<select name="attemptId" className={input + ' mt-2'} value={selected?.attemptId ?? ''} required onChange={e => { setAttempt(e.target.value); const t = eligible.find(t => t.attemptId === e.target.value); setAmount(t ? String(t.payoutAvailable) : ''); }}><option value="">Pilih pembayaran</option>{eligible.map(t => <option key={t.id} value={t.attemptId}>{t.invoiceNumber} Hak tersisa {rupiah(t.payoutAvailable)}</option>)}</select></label>
        <div className="grid sm:grid-cols-2 gap-3"><label className="block text-[13px]">Nominal<input name="amount" className={input + ' mt-2'} type="number" min={1} max={selected?.payoutAvailable} required value={amount} onChange={e => setAmount(e.target.value)} /></label><label className="block text-[13px]">Referensi bank<input name="reference" className={input + ' mt-2'} required value={reference} onChange={e => setReference(e.target.value)} /></label></div>
        <label className="block text-[13px]">Bukti privat JPG, PNG atau PDF<input key={selected?.attemptId} name="proof" className="block mt-2" type="file" accept="image/jpeg,image/png,application/pdf" required /></label><Button type="submit" disabled={busy || !selected}>Catat pencairan</Button>
      </form>
      {openRefundCases.length > 0 && <form className="space-y-3" onSubmit={submitRefund}>
        <h3 className="text-[15px] font-semibold">Tindak lanjut kasus refund</h3><select aria-label="Kasus refund" className={input} required value={caseId} onChange={e => { setCaseId(e.target.value); setReason(''); setRefundReference(''); setStatus('disetujui'); }}><option value="">Pilih kasus</option>{openRefundCases.map(c => <option value={c.id} key={c.id}>{c.reference} {rupiah(c.nominal)} {c.status}</option>)}</select>
        <select aria-label="Keputusan refund" name="status" className={input} value={status} onChange={e => setStatus(e.target.value)}>{[['disetujui', 'Setujui penanganan'], ['diproses', 'Proses refund'], ['berhasil', 'Dana sudah dikembalikan'], ['gagal', 'Transfer gagal'], ['ditolak', 'Tolak kasus']].map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>
        <label className="block text-[13px]">Alasan atau hasil<textarea name="reason" className={input + ' py-3 mt-2'} minLength={3} required value={reason} onChange={e => setReason(e.target.value)} /></label>
        {status === 'berhasil' && <><label className="block text-[13px]">Referensi pengembalian<input name="reference" className={input + ' mt-2'} required value={refundReference} onChange={e => setRefundReference(e.target.value)} /></label><input name="proof" aria-label="Bukti refund" required type="file" accept="image/jpeg,image/png,application/pdf" /></>}
        <Button type="submit" disabled={busy || !caseId}>Simpan tindak lanjut</Button>
      </form>}
    </>}
  </section>;
}
