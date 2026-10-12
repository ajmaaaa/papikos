import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Button from './Button';
import { localDate } from '../../lib/domain';

export default function ComplaintThread({ dispute }) {
  const { replyToDispute } = useApp(); const [note, setNote] = useState('');
  if (!dispute) return null;
  return <div className="space-y-3 text-[13px]">
    {dispute.evidence?.length > 0 && <div className="flex flex-wrap gap-3">{dispute.evidence.map((e, i) => <a key={e.id} href={e.url} target="_blank" rel="noopener noreferrer" className="text-[#0F766E] font-medium underline">Bukti privat {i + 1}</a>)}</div>}
    {dispute.followups?.map((r, i) => <div key={i} className="rounded-[8px] bg-[#F4F4F5] p-3"><p className="whitespace-pre-wrap">{r.catatan}</p><p className="text-[11px] text-[#71717A] mt-1">{localDate(r.created_at?.replace(' ', 'T') + 'Z')}</p></div>)}
    {dispute.status === 'in_review' && <form className="space-y-2" onSubmit={async e => { e.preventDefault(); if (await replyToDispute(dispute.id, note)) setNote(''); }}>
      <label className="block text-[13px] font-medium">Klarifikasi atau tanggapan<textarea minLength={3} required value={note} onChange={e => setNote(e.target.value)} className="mt-2 block w-full min-h-20 rounded-[8px] border border-[#E4E4E7] p-3" /></label>
      <Button type="submit" size="sm" variant="secondary">Kirim tanggapan</Button>
    </form>}
  </div>;
}
