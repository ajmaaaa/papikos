import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';

export default function AccountVerificationModals() {
  const { activeModal, closeModal, modalData, mutate, openModal } = useApp();
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [code, setCode] = useState(''); const [index, setIndex] = useState(0);
  useEffect(() => { setIndex(0); setCode(''); }, [modalData]);
  if (activeModal === 'resetPassword') return <Modal isOpen onClose={closeModal} title="Kata Sandi Baru" maxWidth="max-w-[420px]">
    <form className="space-y-4" onSubmit={async e => { e.preventDefault(); if (password !== confirm) return; if (await mutate('/api/auth/reset-password', { token: modalData.token, email: modalData.email, password })) { history.replaceState({}, '', '/'); openModal('login'); } }}>
      <p className="text-[13px]">Tautan hanya dapat dipakai sekali dan berlaku 30 menit.</p>
      <label className="block text-[13px]">Sandi baru<input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full h-11 rounded-[8px] border border-[#E4E4E7] px-3" /></label>
      <label className="block text-[13px]">Konfirmasi sandi<input type="password" required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)} className="mt-2 w-full h-11 rounded-[8px] border border-[#E4E4E7] px-3" /></label>
      {password && confirm && password !== confirm && <p role="alert" className="text-[13px] text-[#B91C1C]">Konfirmasi sandi tidak cocok.</p>}
      <Button type="submit" fullWidth disabled={password !== confirm}>Simpan kata sandi</Button>
    </form></Modal>;
  const challenge = modalData?.challenges?.[index];
  if (activeModal !== 'verifyContact' || !challenge) return null;
  return <Modal isOpen onClose={closeModal} title="Verifikasi Kontak Baru" maxWidth="max-w-[420px]">
    <form className="space-y-4" onSubmit={async e => { e.preventDefault(); const result = await mutate('/api/profile/contact', { ticket: challenge.ticket, code }); if (result) { setCode(''); if (index + 1 === modalData.challenges.length) closeModal(); else setIndex(v => v + 1); } }}>
      <p className="text-[13px]">Masukkan kode untuk {challenge.phone}. Kontak lama tetap digunakan sampai kode sah.</p>
      {challenge.deliveryMode === 'log' && <p className="text-[12px] text-[#71717A]">Pengiriman lokal dicatat pada log pengiriman server.</p>}
      <label htmlFor="contact-code" className="block text-[13px]">Kode verifikasi</label><input id="contact-code" inputMode="numeric" pattern="[0-9]{6}" required maxLength={6} value={code} onChange={e => setCode(e.target.value)} className="w-full h-11 rounded-[8px] border border-[#E4E4E7] px-3" /><Button type="submit" fullWidth>Verifikasi kontak</Button>
    </form></Modal>;
}
