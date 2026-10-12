import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Button from '../common/Button';
import { rupiah, localDate } from '../../lib/domain';

export default function FinancePanel() {
  const { currentUser, payouts, refundCases, transactions, mutate } = useApp();
  const [attempt, setAttempt] = useState(''); const [amount, setAmount] = useState(''); const [reference, setReference] = useState(''); const [proof, setProof] = useState(null);
  const [caseId, setCaseId] = useState(''); const [status, setStatus] = useState('disetujui'); const [reason, setReason] = useState(''); const [refundReference, setRefundReference] = useState(''); const [refundProof, setRefundProof] = useState(null);
  if (!currentUser) return null;
  const eligible = transactions.filter(t => t.status === 'success' && t.ownerNetEntitlement > t.paidOut);
  const input = 'w-full min-h-11 rounded-[8px] border border-[#E4E4E7] bg-white px-3 text-[13px]';
  return <section className="space-y-5 rounded-[12px] border border-[#E4E4E7] bg-white p-5">
    <div><h2 className="text-[18px] font-semibold">Pencairan dan pengembalian dana</h2><p className="text-[13px] text-[#71717A] mt-1">Hak sewa, deposit titipan, pencairan nyata dan refund dicatat terpisah.</p></div>
    <div className="grid sm:grid-cols-2 gap-4"><div className="rounded-lg bg-[#F4F4F5] p-4"><p className="text-[12px]">Pencairan tercatat berhasil</p><p className="text-xl font-semibold mt-1">{rupiah(payouts.filter(p => p.status === 'berhasil').reduce((n, p) => n + p.amount, 0))}</p></div><div className="rounded-lg bg-[#F4F4F5] p-4"><p className="text-[12px]">Refund gateway tercatat</p><p className="text-xl font-semibold mt-1">{rupiah(transactions.reduce((n, t) => n + t.refunded, 0))}</p></div></div>
    {payouts.length > 0 && <div className="space-y-3">{payouts.map(p => <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 text-[13px]"><div><strong>{rupiah(p.amount)}</strong><p className="text-[#71717A]">{p.reference || 'Menunggu referensi'} · {p.status} · {localDate(p.paidAt)}</p></div>{p.proofUrl && <a className="text-[#0F766E] underline" href={p.proofUrl} target="_blank" rel="noopener noreferrer">Bukti pencairan</a>}</div>)}</div>}
    {currentUser.role === 'admin' && <>
      <form className="space-y-3" onSubmit={async e => { e.preventDefault(); const body = new FormData(); body.append('attemptId', attempt); body.append('amount', amount); body.append('reference', reference); if (proof) body.append('proof', proof); if (await mutate('/api/payouts', body)) { setReference(''); setAmount(''); } }}>
        <h3 className="font-semibold text-[15px]">Catat pencairan faktual</h3><p className="text-[12px] text-[#71717A]">Formulir ini mencatat transfer yang sudah dilakukan beserta bukti. Formulir tidak mengirim uang secara otomatis.</p>
        <label className="block text-[13px]">Pembayaran<select className={input + ' mt-2'} value={attempt} required onChange={e => { setAttempt(e.target.value); const t = eligible.find(t => t.attemptId === e.target.value); setAmount(t ? String(t.ownerNetEntitlement - t.paidOut) : ''); }}><option value="">Pilih pembayaran</option>{eligible.map(t => <option key={t.id} value={t.attemptId}>{t.invoiceNumber} Hak tersisa {rupiah(t.ownerNetEntitlement - t.paidOut)}</option>)}</select></label>
        <div className="grid sm:grid-cols-2 gap-3"><label className="block text-[13px]">Nominal<input className={input + ' mt-2'} type="number" min={1} required value={amount} onChange={e => setAmount(e.target.value)} /></label><label className="block text-[13px]">Referensi bank<input className={input + ' mt-2'} required value={reference} onChange={e => setReference(e.target.value)} /></label></div>
        <label className="block text-[13px]">Bukti privat JPG, PNG atau PDF<input className="block mt-2" type="file" accept="image/jpeg,image/png,application/pdf" required onChange={e => setProof(e.target.files[0])} /></label><Button type="submit" disabled={!eligible.length}>Catat pencairan</Button>
      </form>
      {refundCases.length > 0 && <form className="space-y-3" onSubmit={e => { e.preventDefault(); const body = new FormData(); body.append('status', status); body.append('reason', reason); body.append('reference', refundReference); if (refundProof) body.append('proof', refundProof); mutate(`/api/refunds/${caseId}/decision`, body); }}>
        <h3 className="text-[15px] font-semibold">Tindak lanjut kasus refund</h3><select className={input} required value={caseId} onChange={e => setCaseId(e.target.value)}><option value="">Pilih kasus</option>{refundCases.filter(c => !['berhasil', 'ditolak'].includes(c.status)).map(c => <option value={c.id} key={c.id}>{c.reference} {rupiah(c.nominal)} {c.status}</option>)}</select>
        <select className={input} value={status} onChange={e => setStatus(e.target.value)}>{[['disetujui', 'Setujui penanganan'], ['diproses', 'Proses refund'], ['berhasil', 'Dana sudah dikembalikan'], ['gagal', 'Transfer gagal'], ['ditolak', 'Tolak kasus']].map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>
        <label className="block text-[13px]">Alasan atau hasil<textarea className={input + ' py-3 mt-2'} minLength={3} required value={reason} onChange={e => setReason(e.target.value)} /></label>
        {status === 'berhasil' && <><label className="block text-[13px]">Referensi pengembalian<input className={input + ' mt-2'} required value={refundReference} onChange={e => setRefundReference(e.target.value)} /></label><input required type="file" accept="image/jpeg,image/png,application/pdf" onChange={e => setRefundProof(e.target.files[0])} /></>}
        <Button type="submit">Simpan tindak lanjut</Button>
      </form>}
    </>}
  </section>;
}
