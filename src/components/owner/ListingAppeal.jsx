import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { appealStatusLabel, appealTime } from '../../lib/listingAppeals';
import Button from '../common/Button';
import Modal from '../common/Modal';

export default function ListingAppeal({ kos, appeal }) {
  const { mutate, busy } = useApp();
  const [formVersion, setFormVersion] = useState(null);
  const [reason, setReason] = useState('');
  const takenDown = kos.status === 'taken_down';
  const current = !takenDown || appeal?.takedownVersion === kos.version ? appeal : null;
  const canApply = takenDown && current?.status !== 'pending';
  const close = () => { setFormVersion(null); setReason(''); };
  const submit = async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set('reason', reason.trim());
    form.set('version', String(formVersion));
    if (await mutate(`/api/kos/${kos.id}/appeals`, form)) close();
  };
  return (
    <div className="space-y-3 rounded-lg bg-[#F4F4F5] p-3 text-sm">
      {takenDown && <p><strong>Diturunkan admin.</strong> {kos.takedownReason}</p>}
      {current && (
        <div className="space-y-1">
          <p className="font-semibold">Banding: {appealStatusLabel[current.status]}</p>
          <p className="text-xs text-[#52525B]">Diajukan {appealTime(current.submittedAt)}</p>
          {current.decisionNote && <p className="whitespace-pre-wrap break-words">Catatan admin: {current.decisionNote}</p>}
          {current.evidenceUrl && <a href={current.evidenceUrl} className="text-[#0F766E] underline">Unduh bukti banding</a>}
        </div>
      )}
      {canApply && <Button size="sm" variant="secondary" onClick={() => { setReason(''); setFormVersion(kos.version); }}>{current?.status === 'rejected' ? 'Ajukan banding ulang' : 'Ajukan banding'}</Button>}
      {canApply && formVersion === kos.version && (
        <Modal isOpen onClose={close} title={`Ajukan banding: ${kos.name}`} subtitle="Iklan tetap tersembunyi selama banding ditinjau." maxWidth="max-w-lg">
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-semibold">Alasan banding
              <textarea name="reason" value={reason} onChange={event => setReason(event.target.value)} required minLength={20} maxLength={1000} rows={4}
                className="mt-2 w-full rounded-lg border border-[#E4E4E7] p-3 text-sm font-normal focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0F766E]" />
            </label>
            <label className="block text-sm font-semibold">Bukti pendukung (opsional)
              <input className="mt-2 block max-w-full text-sm font-normal" name="evidence" type="file" accept="application/pdf,image/jpeg,image/png" />
            </label>
            <p className="text-xs text-[#52525B]">PDF, JPG, atau PNG, maksimal 2 MB. Hanya Anda dan admin yang dapat mengakses bukti.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={close}>Batal</Button>
              <Button type="submit" disabled={busy || reason.trim().length < 20}>Kirim banding</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
