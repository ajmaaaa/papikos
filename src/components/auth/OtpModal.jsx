import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
export default function OtpModal() {
  const { activeModal, closeModal, modalData, openModal, verifyOtp, resendOtp, busy } = useApp();
  const [code, setCode] = useState('');
  const [remaining, setRemaining] = useState(modalData?.retryAfter ?? 60);
  useEffect(() => { setRemaining(modalData?.retryAfter ?? 60); setCode(''); }, [modalData]);
  useEffect(() => { if (remaining <= 0) return; const t = setTimeout(() => setRemaining(v => v - 1), 1000); return () => clearTimeout(t); }, [remaining]);
  if (activeModal !== 'otp' || !modalData?.otpRequired) return null;
  return <Modal isOpen onClose={closeModal} title="Verifikasi Masuk" subtitle="Masukkan kode yang dikirim ke email akun Anda." maxWidth="max-w-[420px]">
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); verifyOtp(code); }}>
      <p className="text-[13px] text-[#71717A]">Kode berlaku 5 menit dan hanya dapat dipakai sekali.</p>
      {modalData.deliveryMode === 'log' && <p className="rounded-[8px] bg-[#F4F4F5] p-3 text-[12px]">Mode pengujian: cek kode di log email server. Tidak ada email yang dikirim.</p>}
      <label className="block text-[13px]" htmlFor="otp-code">Kode OTP</label>
      <input id="otp-code" autoComplete="one-time-code" inputMode="numeric" required pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} className="w-full h-14 rounded-[8px] border border-[#E4E4E7] text-center text-[22px] tracking-[0.6em]" />
      <Button type="submit" fullWidth disabled={busy}>Verifikasi dan masuk</Button>
      <div className="flex justify-between gap-3 text-[13px]">
        <button type="button" onClick={() => openModal('login')} className="text-[#0F766E]">Kembali ke login</button>
        <button type="button" disabled={remaining > 0 || busy} onClick={resendOtp} className="text-[#0F766E] disabled:text-[#71717A]">{remaining > 0 ? `Kirim ulang dalam ${remaining} detik` : 'Kirim ulang kode'}</button>
      </div>
    </form>
  </Modal>;
}
