import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { Mail, Lock, Phone, User, Shield, KeyRound } from 'lucide-react';
import CaptchaField from './CaptchaField';

export default function LoginModal() {
  const { activeModal, closeModal, openModal, login, settings } = useApp();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaVersion, setCaptchaVersion] = useState(0);

  if (activeModal !== 'login') return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!identifier || !password) {
      setErrorMsg('Harap isi email/nomor HP dan kata sandi.');
      return;
    }
    const success = await login(identifier, password, captcha);
    if (!success) {
      setErrorMsg('Kredensial tidak cocok atau akun dinonaktifkan.');
      setCaptchaVersion(v => v + 1);
    }
  };

  const fillQuickAccount = (email) => {
    setIdentifier(email);
    setPassword('password123');
    setErrorMsg('');
  };

  return (
    <Modal
      isOpen={activeModal === 'login'}
      onClose={closeModal}
      title="Masuk ke PAPIKOS"
      subtitle="Akses akun Anda untuk mencari, memesan, atau mengelola kos di Tanjungpinang"
      maxWidth="max-w-[440px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 bg-[#FEE2E2] text-[#B91C1C] rounded-[8px] text-[13px] border border-[#FECACA]">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block text-[13px] font-medium text-[#18181B] mb-1.5">
            Email atau Nomor HP
          </label>
          <div className="relative">
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="contoh: rian.pratama@umrah.ac.id"
              className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] focus:ring-2 focus:ring-[#CCFBF1] outline-none transition-all"
              required
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[13px] font-medium text-[#18181B]">
              Kata Sandi
            </label>
            <button
              type="button"
              onClick={() => openModal('forgotPassword')}
              className="text-[12px] text-[#0F766E] hover:underline cursor-pointer"
            >
              Lupa kata sandi?
            </button>
          </div>
          <div className="relative">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi akun"
              className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] focus:ring-2 focus:ring-[#CCFBF1] outline-none transition-all"
              required
            />
          </div>
        </div>

        <CaptchaField onChange={setCaptcha} refreshKey={captchaVersion} />
        <Button type="submit" variant="primary" fullWidth className="mt-2">
          Masuk ke Akun
        </Button>

        {/* Quick Demo Autofill Helper */}
        {settings.demoAccounts && <div className="pt-3 border-t border-[#E4E4E7]">
          <div className="text-[12px] font-medium text-[#3F3F46] mb-2">
            Uji Coba Akun Demo Cepat:
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillQuickAccount('rian.pratama@mhs.umrah.ac.id')}
              className="py-1.5 px-2 bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#18181B] text-[11px] font-medium rounded-[6px] transition-colors cursor-pointer text-center"
            >
              Penyewa (Rian)
            </button>
            <button
              type="button"
              onClick={() => fillQuickAccount('haji.mansyur@gmail.com')}
              className="py-1.5 px-2 bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#18181B] text-[11px] font-medium rounded-[6px] transition-colors cursor-pointer text-center"
            >
              Pemilik (Mansyur)
            </button>
            <button
              type="button"
              onClick={() => fillQuickAccount('admin@papikos.id')}
              className="py-1.5 px-2 bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#18181B] text-[11px] font-medium rounded-[6px] transition-colors cursor-pointer text-center"
            >
              Admin Sistem
            </button>
          </div>
        </div>}

        <div className="text-center pt-2 text-[13px] text-[#3F3F46]">
          Belum memiliki akun PAPIKOS?{' '}
          <button
            type="button"
            onClick={() => openModal('register')}
            className="text-[#0F766E] font-semibold hover:underline cursor-pointer"
          >
            Daftar Sekarang
          </button>
        </div>
      </form>
    </Modal>
  );
}
