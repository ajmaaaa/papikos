import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import GoogleButton, { AuthMethodDivider } from './GoogleButton';
import PasswordInput from './PasswordInput';

const inputClass = 'w-full h-11 rounded-[8px] border border-[#E4E4E7] px-3.5 text-[14px] focus:border-[#0F766E] focus:ring-2 focus:ring-[#CCFBF1] outline-none';

export default function RegisterModal() {
  const { activeModal, closeModal, openModal, register, startGoogle, settings, busy } = useApp();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'tenant' });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  if (activeModal !== 'register') return null;

  const change = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    const result = await register(form);
    if (result.error) setError(result.error);
  };

  const field = (key, label, type = 'text', extra = {}) => (
    <div key={key}>
      <label htmlFor={`register-${key}`} className="block text-[13px] font-medium mb-1.5">
        {label}
      </label>
      <input
        id={`register-${key}`}
        type={type}
        value={form[key]}
        onChange={(e) => change(key, e.target.value)}
        required
        className={inputClass}
        {...extra}
      />
    </div>
  );

  return (
    <Modal
      isOpen={activeModal === 'register'}
      onClose={closeModal}
      title="Daftar Akun Baru"
      maxWidth="max-w-[480px]"
    >
      <section className="space-y-4" aria-labelledby="register-manual-heading" data-testid="register-manual-section">
        <div>
          <h4 id="register-manual-heading" className="text-[14px] font-bold text-[#18181B]">
            Daftar dengan email
          </h4>
          <p className="mt-1 text-[12px] text-[#71717A]">
            Isi data akun dan pilih peran Anda. Kata sandi minimal 8 karakter.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4" data-testid="register-manual-form">
          {error && (
            <p role="alert" className="rounded-[8px] bg-[#FEE2E2] p-3 text-[13px] text-[#B91C1C]">
              {error}
            </p>
          )}

          <fieldset>
            <legend className="block text-[13px] font-medium mb-1.5">Mendaftar sebagai</legend>
            <div className="grid grid-cols-2 gap-2">
              {[['tenant', 'Penyewa Kos'], ['owner', 'Pemilik Kos']].map(([role, label]) => (
                <button
                  type="button"
                  key={role}
                  data-testid={`register-role-${role}`}
                  aria-pressed={form.role === role}
                  onClick={() => change('role', role)}
                  className={`rounded-[8px] border p-3 text-[14px] text-left ${
                    form.role === role ? 'border-[#0F766E] bg-[#F0FDFA]' : 'border-[#E4E4E7]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {field('name', 'Nama', 'text', { minLength: 3, maxLength: 100, autoComplete: 'name' })}
          {field('email', 'Email', 'email', { autoComplete: 'email' })}
          <div>
            <label htmlFor="register-password" className="block text-[13px] font-medium mb-1.5">Kata sandi</label>
            <PasswordInput
              id="register-password"
              minLength={8}
              autoComplete="new-password"
              required
              value={form.password}
              onChange={(e) => change('password', e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="register-confirm" className="block text-[13px] font-medium mb-1.5">
              Konfirmasi kata sandi
            </label>
            <PasswordInput
              id="register-confirm"
              label="konfirmasi kata sandi"
              minLength={8}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          <Button type="submit" fullWidth disabled={busy} testId="register-manual-submit">
            Buat akun dengan Email
          </Button>
        </form>
      </section>

      {settings.googleConfigured && (
        <>
          <AuthMethodDivider />
          <div data-testid="register-google-section">
            <GoogleButton
              testId="google-register-button"
              disabled={busy}
              onClick={() => startGoogle()}
            >
              Daftar dengan Google
            </GoogleButton>
          </div>
        </>
      )}

      <p className="text-center text-[13px] border-t border-[#E4E4E7] pt-3">
        Sudah memiliki akun?{' '}
        <button
          type="button"
          data-testid="register-to-login"
          onClick={() => openModal('login')}
          className="text-[#0F766E] font-semibold"
        >
          Masuk
        </button>
      </p>
    </Modal>
  );
}
