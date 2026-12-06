import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';

export default function ForgotPasswordModal() {
  const { activeModal, closeModal, mutate } = useApp();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  if (activeModal !== 'forgotPassword') return null;

  const submit = async (e) => {
    e.preventDefault();
    if (await mutate('/api/auth/forgot-password', { email })) setSent(true);
  };

  return (
    <Modal
      isOpen={activeModal === 'forgotPassword'}
      onClose={closeModal}
      title="Atur Ulang Kata Sandi"
      subtitle="Instruksi pemulihan dikirim ke email terdaftar"
      maxWidth="max-w-[420px]"
    >
      {sent ? (
        <div className="space-y-4">
          <p className="text-[14px]">
            Jika email terdaftar pada akun dengan kata sandi, instruksi pemulihan akan dikirimkan. Periksa kotak masuk dan folder spam.
          </p>
          <Button fullWidth onClick={closeModal}>Selesai</Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit} data-testid="forgot-password-form">
          <label htmlFor="forgot-email" className="block text-[13px]">Email</label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 rounded-[8px] border border-[#E4E4E7] px-3 focus:border-[#0F766E] focus:ring-2 focus:ring-[#CCFBF1] outline-none"
          />
          <p className="text-[12px] text-[#71717A]">
            Akun yang hanya memakai Google tidak memiliki kata sandi. Gunakan tombol Masuk dengan Google.
          </p>
          <Button type="submit" fullWidth testId="forgot-password-submit">Kirim instruksi pemulihan</Button>
        </form>
      )}
    </Modal>
  );
}
