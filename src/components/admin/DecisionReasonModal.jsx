import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Button from '../common/Button';
import Modal from '../common/Modal';

export default function DecisionReasonModal({ title, subtitle, actionLabel, minLength = 3, danger = false, onClose, onConfirm }) {
  const { busy } = useApp();
  const [reason, setReason] = useState('');
  const submit = async event => {
    event.preventDefault();
    if (reason.trim().length >= minLength && await onConfirm(reason.trim())) onClose();
  };
  return (
    <Modal isOpen onClose={onClose} title={title} subtitle={subtitle} maxWidth="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold text-[#18181B]">
          Alasan
          <textarea required minLength={minLength} maxLength={1000} rows={4} value={reason}
            onChange={event => setReason(event.target.value)} className="mt-2 w-full rounded-lg border border-[#E4E4E7] p-3 text-sm font-normal focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0F766E]" />
        </label>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Batal</Button>
          <Button type="submit" variant={danger ? 'danger' : 'primary'} disabled={busy || reason.trim().length < minLength}>{actionLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
