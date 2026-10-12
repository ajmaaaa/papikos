import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import CaptchaField from './CaptchaField';

export default function RegisterModal() {
  const { activeModal, closeModal, openModal, register, settings } = useApp();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'tenant' });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaVersion, setCaptchaVersion] = useState(0);
  const [registrationTicket, setRegistrationTicket] = useState('');
  const [error, setError] = useState('');
  if (activeModal !== 'register') return null;
  const change = (key, value) => setForm(p => ({ ...p, [key]: value }));
  const submit = async e => {
    e.preventDefault(); setError('');
    if (form.password !== confirmPassword) { setError('Konfirmasi kata sandi tidak cocok.'); return; }
    const result = await register({ ...form, captcha, registrationTicket });
    if (result.error) { setError(result.error); if (result.registrationTicket) setRegistrationTicket(result.registrationTicket); setCaptchaVersion(v => v + 1); }
  };
  const field = (key, label, type = 'text', extra = {}) => <div key={key}><label htmlFor={`register-${key}`} className="block text-[13px] font-medium mb-1.5">{label}</label><input id={`register-${key}`} type={type} value={form[key]} onChange={e => change(key, e.target.value)} required className="w-full h-11 rounded-[8px] border border-[#E4E4E7] px-3.5 text-[14px] focus:border-[#0F766E] focus:ring-2 focus:ring-[#CCFBF1] outline-none" {...extra} /></div>;
  return <Modal isOpen onClose={closeModal} title="Daftar Akun Baru" subtitle="Buat akun dulu. Lengkapi data saat akan mengajukan kos." maxWidth="max-w-[480px]">
    <form onSubmit={submit} className="space-y-4">
      {error && <p role="alert" className="rounded-[8px] bg-[#FEE2E2] p-3 text-[13px] text-[#B91C1C]">{error}</p>}
      <div><label className="block text-[13px] font-medium mb-1.5">Mendaftar sebagai</label><div className="grid grid-cols-2 gap-2">{[['tenant', 'Penyewa Kos'], ['owner', 'Pemilik Kos']].map(([role, label]) => <button type="button" key={role} onClick={() => change('role', role)} className={`rounded-[8px] border p-3 text-[14px] text-left ${form.role === role ? 'border-[#0F766E] bg-[#F0FDFA]' : 'border-[#E4E4E7]'}`}>{label}</button>)}</div></div>
      {field('name', 'Nama', 'text', { minLength: 3, maxLength: 100 })}
      {field('email', 'Email', 'email')}
      {field('password', 'Kata sandi', 'password', { minLength: 8, autoComplete: 'new-password' })}
      <div><label htmlFor="register-confirm" className="block text-[13px] font-medium mb-1.5">Konfirmasi kata sandi</label><input id="register-confirm" type="password" minLength={8} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="w-full h-11 rounded-[8px] border border-[#E4E4E7] px-3.5" /></div>
      <CaptchaField onChange={setCaptcha} refreshKey={captchaVersion} />
      <p className="text-[12px] text-[#71717A]">NIK dan nomor HP belum diperlukan. Setelah masuk, Anda dapat menyimpan kos pilihan.</p>
      <Button type="submit" fullWidth>Buat akun</Button>
      <p className="text-center text-[13px]">Sudah memiliki akun? <button type="button" onClick={() => openModal('login')} className="text-[#0F766E] font-semibold">Masuk</button></p>
    </form>
  </Modal>;
}
