import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { appealStatusLabel, appealTime } from '../../lib/listingAppeals';
import Button from '../common/Button';
import DecisionReasonModal from './DecisionReasonModal';

export default function ListingAppeals() {
  const { listingAppeals, mutate } = useApp();
  const [filter, setFilter] = useState('pending');
  const [decision, setDecision] = useState(null);
  const visible = filter ? listingAppeals.filter(appeal => appeal.status === filter) : listingAppeals;
  const approving = decision?.status === 'approved';

  return (
    <section aria-label="Banding Kos" className="space-y-4">
      <label className="block max-w-xs text-sm font-semibold">Status banding
        <select value={filter} onChange={event => setFilter(event.target.value)} className="mt-1 block h-10 w-full rounded-lg border border-[#E4E4E7] bg-white px-3 font-normal">
          <option value="">Semua status</option>
          {Object.entries(appealStatusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {!visible.length && <p className="rounded-lg border border-[#E4E4E7] p-5 text-sm text-[#52525B]">Tidak ada banding untuk status ini.</p>}
      {visible.map(appeal => (
        <article key={appeal.id} className="space-y-3 rounded-xl border border-[#E4E4E7] bg-white p-5">
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-[#18181B]">{appeal.kosName}</h3>
              <p className="text-sm text-[#52525B]">{appeal.ownerName} · {appealTime(appeal.submittedAt)}</p>
            </div>
            <span className="rounded-md bg-[#F4F4F5] px-2 py-1 text-xs font-semibold">{appealStatusLabel[appeal.status]}</span>
          </header>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="min-w-0"><dt className="font-semibold">Alasan penurunan</dt><dd className="whitespace-pre-wrap break-words">{appeal.takedownReason}</dd></div>
            <div className="min-w-0"><dt className="font-semibold">Sanggahan pemilik</dt><dd className="whitespace-pre-wrap break-words">{appeal.reason}</dd></div>
          </dl>
          {appeal.evidenceUrl && <a href={appeal.evidenceUrl} className="block text-sm font-medium text-[#0F766E] underline">Unduh bukti banding</a>}
          {appeal.decisionNote && <p className="whitespace-pre-wrap break-words text-sm"><strong>Catatan admin:</strong> {appeal.decisionNote}<span className="block text-xs text-[#52525B]">{appealTime(appeal.decidedAt)}</span></p>}
          {appeal.status === 'pending' && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => setDecision({ appeal, status: 'rejected' })}>Tolak banding</Button>
              <Button size="sm" onClick={() => setDecision({ appeal, status: 'approved' })}>Setujui banding</Button>
            </div>
          )}
        </article>
      ))}
      {decision && (
        <DecisionReasonModal title={`${approving ? 'Setujui banding' : 'Tolak banding'}: ${decision.appeal.kosName}`}
          subtitle={approving ? 'Pembatasan dicabut. Pemilik dapat menayangkan lagi iklannya.' : 'Iklan tetap diturunkan. Pemilik akan menerima catatan keputusan.'}
          actionLabel={approving ? 'Setujui banding' : 'Tolak banding'} minLength={5} danger={!approving}
          onClose={() => setDecision(null)} onConfirm={note => mutate(`/api/listing-appeals/${decision.appeal.id}/decision`, { status: decision.status, note })} />
      )}
    </section>
  );
}
