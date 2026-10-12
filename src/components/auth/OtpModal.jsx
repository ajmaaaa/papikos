import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
export default function OtpModal() {
  const { activeModal, closeModal, modalData, verifyOtp, resendOtp } = useApp();
  const [code, setCode] = useState(''); const [remaining, setRemaining] = useState(60);
  useEffect(() => { setRemaining(60); }, [modalData?.ticket]);
  useEffect(() => { if (remaining <= 0) return; const t = setTimeout(() => setRemaining(v => v - 1), 1000); return () => clearTimeout(t); }, [remaining]);
  if (activeModal !== 'otp' || !modalData?.ticket) return null;
  return <Modal isOpen onClose={closeModal} title="Verifikasi Nomor HP" subtitle={`Masukkan OTP untuk ${modalData.phone}`} maxWidth="max-w-[420px]">
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); verifyOtp(modalData.ticket, code); }}>
      <p className="text-[13px] text-[#71717A]">Kode berlaku 5 menit dan hanya dapat dipakai sekali. Akun tetap tertunda sampai kode sah.</p>
      {modalData.deliveryMode === 'log' && <p className="rounded-[8px] bg-[#F4F4F5] p-3 text-[12px]">Pengiriman lokal menyimpan kode pada log pengiriman server. Kode tidak dikirim melalui SMS pada lingkungan ini.</p>}
      <label className="block text-[13px]" htmlFor="otp-code">Kode OTP</label><input id="otp-code" autoComplete="one-time-code" inputMode="numeric" required pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} className="w-full h-14 rounded-[8px] border border-[#E4E4E7] text-center text-[22px] tracking-[0.6em]" />
      <Button type="submit" fullWidth>Verifikasi dan aktifkan akun</Button>
      <button type="button" disabled={remaining > 0} onClick={() => resendOtp(modalData.registrationTicket)} className="text-[#0F766E] text-[13px] disabled:text-[#71717A]">{remaining > 0 ? `Kirim ulang dalam ${remaining} detik` : 'Kirim ulang OTP'}</button>
    </form>
  </Modal>;
}
