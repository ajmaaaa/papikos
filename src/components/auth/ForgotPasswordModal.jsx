import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import CaptchaField from './CaptchaField';
export default function ForgotPasswordModal() {
  const { activeModal, closeModal, mutate } = useApp();
  const [email, setEmail] = useState(''); const [captcha, setCaptcha] = useState(''); const [sent, setSent] = useState(false); const [version, setVersion] = useState(0);
  if (activeModal !== 'forgotPassword') return null;
  return <Modal isOpen onClose={closeModal} title="Atur Ulang Kata Sandi" subtitle="Instruksi pemulihan dikirim ke email terdaftar" maxWidth="max-w-[420px]">
    {sent ? <div className="space-y-4"><p className="text-[14px]">Jika email terdaftar, instruksi pemulihan akan dikirimkan. Periksa kotak masuk dan folder spam.</p><Button fullWidth onClick={closeModal}>Selesai</Button></div> : <form className="space-y-4" onSubmit={async e => { e.preventDefault(); if (await mutate('/api/auth/forgot-password', { email, captcha })) setSent(true); else setVersion(v => v + 1); }}>
      <label htmlFor="forgot-email" className="block text-[13px]">Email</label><input id="forgot-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full h-11 rounded-[8px] border border-[#E4E4E7] px-3" />
      <CaptchaField onChange={setCaptcha} refreshKey={version} /><Button type="submit" fullWidth>Kirim instruksi pemulihan</Button>
    </form>}
  </Modal>;
}
