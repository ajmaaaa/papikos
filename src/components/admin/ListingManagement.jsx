import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { localDate } from '../../lib/domain';
import Button from '../common/Button';
import DecisionReasonModal from './DecisionReasonModal';

const statusLabels = {
  verified: 'Tayang', inactive: 'Disembunyikan pemilik', taken_down: 'Diturunkan admin',
  archived: 'Diarsipkan pemilik', pending: 'Menunggu verifikasi', rejected: 'Ditolak', draft: 'Draf',
};

export default function ListingManagement() {
  const { kostList, listingAppeals, mutate, openModal, setAdminTab } = useApp();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [target, setTarget] = useState(null);
  const term = search.trim().toLowerCase();
  const filtered = kostList.filter(kos => (!status || kos.status === status) &&
    (!term || [kos.name, kos.ownerName, kos.district].some(text => text?.toLowerCase().includes(term))));
  const restoring = target?.status === 'taken_down';
  const pendingKosIds = new Set(listingAppeals.filter(appeal => appeal.status === 'pending').map(appeal => appeal.kosId));

  return (
    <section aria-label="Kelola Kos" className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <label className="flex-1 min-w-48 text-sm font-semibold">Cari kos atau pemilik
          <input type="search" value={search} onChange={event => setSearch(event.target.value)}
            className="mt-1 block h-10 w-full rounded-lg border border-[#E4E4E7] px-3 font-normal" />
        </label>
        <label className="min-w-48 text-sm font-semibold">Status kos
          <select value={status} onChange={event => setStatus(event.target.value)}
            className="mt-1 block h-10 w-full rounded-lg border border-[#E4E4E7] bg-white px-3 font-normal">
            <option value="">Semua status</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {!filtered.length && <p className="rounded-lg border border-[#E4E4E7] p-5 text-sm text-[#52525B]">Tidak ada kos yang cocok.</p>}
      {filtered.map(kos => (
        <article key={kos.id} className="flex flex-wrap justify-between gap-4 rounded-xl border border-[#E4E4E7] bg-white p-5">
          <div className="min-w-0 space-y-1">
            <h3 className="font-bold text-[#18181B]">{kos.name}</h3>
            <p className="text-sm text-[#52525B]">{kos.ownerName} · {kos.district}</p>
            <p className="text-sm font-semibold">{statusLabels[kos.status]}{(kos.archivedAt || kos.takedownAt) && ` · ${localDate(kos.archivedAt || kos.takedownAt)}`}</p>
            {kos.takedownReason && <p className="whitespace-pre-wrap break-words text-sm text-[#52525B]">Alasan: {kos.takedownReason}</p>}
          </div>
          <div className="flex flex-wrap items-start gap-2">
            {kos.images.length > 0 && <Button size="sm" variant="secondary" onClick={() => openModal('gallery', { images: kos.images, kosName: kos.name })}>Lihat foto</Button>}
            {pendingKosIds.has(kos.id) ? (
              <Button size="sm" variant="secondary" onClick={() => setAdminTab('listing-appeals')}>Tinjau banding</Button>
            ) : ['verified', 'inactive', 'taken_down'].includes(kos.status) && (
              <Button size="sm" variant={kos.status === 'taken_down' ? 'secondary' : 'danger'} onClick={() => setTarget(kos)}>
                {kos.status === 'taken_down' ? 'Cabut pembatasan' : 'Turunkan iklan'}
              </Button>
            )}
          </div>
        </article>
      ))}
      {target && (
        <DecisionReasonModal title={`${restoring ? 'Cabut pembatasan' : 'Turunkan iklan'}: ${target.name}`}
          subtitle={restoring ? 'Iklan tetap tersembunyi sampai pemilik menayangkannya lagi.' : 'Pemilik dan penyewa terkait menerima pemberitahuan. Sewa dan tagihan yang sudah ada tidak dibatalkan. Jangan masukkan data pribadi dalam alasan.'}
          actionLabel={restoring ? 'Cabut pembatasan' : 'Turunkan iklan'} minLength={5} danger={!restoring}
          onClose={() => setTarget(null)} onConfirm={reason => mutate(`/api/kos/${target.id}/moderation`, {
            action: restoring ? 'restore' : 'takedown', reason, version: target.version,
          })} />
      )}
    </section>
  );
}
