import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { GoogleIcon } from './GoogleButton';

const ROLE_OPTIONS = [
  ['tenant', 'Penyewa Kos', 'Saya ingin mencari dan menyewa kos.'],
  ['owner', 'Pemilik Kos', 'Saya ingin memasang dan mengelola kos.'],
];

export default function GoogleSignupModal() {
  const { activeModal, closeModal, completeGoogleSignup, busy } = useApp();
  const [role, setRole] = useState('tenant');
  const [error, setError] = useState('');

  if (activeModal !== 'googleSignup') return null;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const success = await completeGoogleSignup(role);
    if (!success) setError('Pendaftaran Google belum dapat diselesaikan. Silakan coba lagi.');
  };

  return (
    <Modal
      isOpen={activeModal === 'googleSignup'}
      onClose={closeModal}
      title="Selesaikan Pendaftaran Google"
      subtitle="Akun Google Anda sudah terverifikasi. Pilih jenis akun untuk melanjutkan."
      maxWidth="max-w-[440px]"
    >
      <form onSubmit={submit} className="space-y-4" data-testid="google-signup-form">
        <div className="flex items-center gap-3 rounded-[10px] border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2.5">
          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#E4E4E7] bg-white">
            <GoogleIcon className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[#18181B]">Akun Google terverifikasi</p>
            <p className="text-[12px] text-[#71717A]">Tidak perlu mengisi email atau kata sandi.</p>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-[8px] bg-[#FEE2E2] p-3 text-[13px] text-[#B91C1C]">
            {error}
          </p>
        )}

        <fieldset className="space-y-2">
          <legend className="mb-2 block text-[13px] font-medium text-[#18181B]">
            Daftar sebagai
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ROLE_OPTIONS.map(([value, label, description]) => (
              <label
                key={value}
                htmlFor={`google-role-${value}`}
                className={`cursor-pointer rounded-[8px] border p-3 transition-colors focus-within:ring-2 focus-within:ring-[#CCFBF1] ${
                  role === value ? 'border-[#0F766E] bg-[#F0FDFA]' : 'border-[#E4E4E7] hover:border-[#A1A1AA]'
                }`}
              >
                <span className="flex items-start gap-2.5">
                  <input
                    id={`google-role-${value}`}
                    data-testid={`google-signup-role-${value}`}
                    type="radio"
                    name="google-signup-role"
                    value={value}
                    checked={role === value}
                    onChange={() => setRole(value)}
                    className="mt-1 h-4 w-4 flex-shrink-0 accent-[#0F766E]"
                  />
                  <span>
                    <span className="block text-[14px] font-semibold text-[#18181B]">{label}</span>
                    <span className="mt-0.5 block text-[12px] leading-snug text-[#71717A]">{description}</span>
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <p className="text-[12px] text-[#71717A]">
          Sesi pendaftaran Google berlaku 10 menit. Jika jendela ini ditutup, muat ulang halaman untuk melanjutkan.
        </p>

        <Button type="submit" fullWidth disabled={busy} testId="google-signup-submit">
          Selesaikan Pendaftaran
        </Button>
        <button
          type="button"
          onClick={closeModal}
          className="w-full text-center text-[13px] text-[#3F3F46] hover:text-[#18181B] cursor-pointer"
        >
          Batal
        </button>
      </form>
    </Modal>
  );
}
