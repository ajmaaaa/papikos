import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import GoogleButton, { AuthMethodDivider } from './GoogleButton';
import PasswordInput from './PasswordInput';

export default function LoginModal() {
  const { activeModal, closeModal, openModal, login, startGoogle, settings, busy } = useApp();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (activeModal !== 'login') return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!identifier || !password) {
      setErrorMsg('Harap isi email dan kata sandi.');
      return;
    }
    const success = await login(identifier, password);
    if (!success) {
      setErrorMsg('Kredensial tidak cocok atau akun dinonaktifkan. Jika akun Anda dibuat dengan Google, gunakan tombol Masuk dengan Google.');
    }
  };

  return (
    <Modal
      isOpen={activeModal === 'login'}
      onClose={closeModal}
      title="Masuk ke PAPIKOS"
      maxWidth="max-w-[440px]"
    >
      <section className="space-y-4" aria-labelledby="login-manual-heading" data-testid="login-manual-section">
        <h4 id="login-manual-heading" className="text-[14px] font-bold text-[#18181B]">Masuk dengan email</h4>

        <form onSubmit={handleSubmit} className="space-y-4" data-testid="login-manual-form">
          {errorMsg && (
            <div role="alert" className="p-3 bg-[#FEE2E2] text-[#B91C1C] rounded-[8px] text-[13px] border border-[#FECACA]">
              {errorMsg}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-[13px] font-medium text-[#18181B] mb-1.5">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="contoh: nama@email.com"
              className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] focus:ring-2 focus:ring-[#CCFBF1] outline-none transition-all"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-[13px] font-medium text-[#18181B]">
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
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi akun"
              className="w-full h-11 px-3.5 rounded-[8px] border border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] focus:ring-2 focus:ring-[#CCFBF1] outline-none transition-all"
              required
            />
          </div>

          <Button type="submit" variant="primary" fullWidth disabled={busy} testId="login-manual-submit">
            Masuk dengan Email
          </Button>
        </form>
      </section>

      {settings.googleConfigured && (
        <>
          <AuthMethodDivider />
          <div data-testid="login-google-section">
            <GoogleButton
              testId="google-login-button"
              disabled={busy}
              onClick={() => startGoogle()}
            >
              Masuk dengan Google
            </GoogleButton>
          </div>
        </>
      )}

      <div className="text-center pt-2 text-[13px] text-[#3F3F46] border-t border-[#E4E4E7]">
        Belum memiliki akun PAPIKOS?{' '}
        <button
          type="button"
          data-testid="login-to-register"
          onClick={() => openModal('register')}
          className="text-[#0F766E] font-semibold hover:underline cursor-pointer"
        >
          Daftar Sekarang
        </button>
      </div>
    </Modal>
  );
}
