import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import { ShieldCheck, Lock } from 'lucide-react';

export default function ProfileModal() {
  const { activeModal, closeModal, currentUser, updateProfile, completeProfile, settings, changePassword, showToast } = useApp();

  const [nik, setNik] = useState('');
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  if (activeModal !== 'profile' || !currentUser) return null;

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateProfile({ name, phone, email });
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast('Gagal', 'Harap isi kata sandi lama dan baru.', 'danger');
      return;
    }
    if (newPassword.length < 8) {
      showToast('Gagal', 'Kata sandi baru minimal 8 karakter.', 'danger');
      return;
    }
    changePassword({ currentPassword, newPassword });
  };

  return (
    <Modal
      isOpen={activeModal === 'profile'}
      onClose={closeModal}
      title="Pengaturan Akun"
      maxWidth="max-w-[480px]"
    >
      <div className="flex flex-col items-center justify-center pt-2 pb-6 border-b border-[#E4E4E7]">
        <div className="relative">
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="w-20 h-20 rounded-full object-cover shadow-sm ring-4 ring-[#F4F4F5]"
          />
        </div>
        <h3 className="mt-3 text-[18px] font-bold text-[#18181B]">{currentUser.name}</h3>
        <div className="flex items-center gap-1.5 mt-1.5">
          <Badge color="neutral" variant="soft">
            {currentUser.role === 'admin' ? 'Admin' : currentUser.role === 'owner' ? 'Pemilik Kos' : 'Penyewa'}
          </Badge>
          {currentUser.identityVerified && (
            <div className="flex items-center gap-1 text-[12px] font-semibold text-[#166534]">
              <ShieldCheck className="w-3.5 h-3.5" /> {currentUser.identityMode === 'uji' ? 'Identitas terverifikasi data uji' : 'Identitas terverifikasi'}
            </div>
          )}
        </div>
      </div>

      <div className="py-5 space-y-6">
        {currentUser.role !== 'admin' && <form className="space-y-4 rounded-xl bg-[#F0FDFA] p-4" onSubmit={async e => { e.preventDefault(); await completeProfile({ name, nik, phone }); }}>
          <h4 className="font-bold">Lengkapi akun untuk pengajuan</h4>
          <p className="text-[13px]">{currentUser.profileComplete ? 'Identitas dan nomor HP sudah terverifikasi. Anda dapat mengajukan kos.' : 'Simpan kos tetap bisa dilakukan. Sebelum mengajukan, isi nama sesuai KTP, NIK, dan verifikasi nomor HP.'}</p>
          {!currentUser.profileComplete && <>
            <label className="block text-sm">Nama sesuai KTP<input required minLength={3} value={name} onChange={e => setName(e.target.value)} className="mt-1 w-full rounded-lg border p-3" /></label>
            <label className="block text-sm">NIK<input required inputMode="numeric" pattern="[0-9]{16}" maxLength={16} value={nik} onChange={e => setNik(e.target.value)} className="mt-1 w-full rounded-lg border p-3" /></label>
            <label className="block text-sm">Nomor HP<input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="08 atau 62" className="mt-1 w-full rounded-lg border p-3" /></label>
            {settings.identityMode === 'uji' && <div className="text-xs"><p>Identitas untuk pengujian lokal:</p>{Object.entries(settings.identityFixtures || {}).map(([id, label]) => <button type="button" key={id} className="mr-3 underline" onClick={() => { setNik(id); setName(label); }}>{label}</button>)}</div>}
            <Button type="submit" fullWidth>Verifikasi dan lengkapi akun</Button>
          </>}
        </form>}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <h4 className="text-[14px] font-bold text-[#18181B] mb-2">Informasi Pribadi</h4>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-[12px] font-semibold text-[#3F3F46] mb-1.5 uppercase tracking-wide">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-0 border-b border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none bg-transparent transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#3F3F46] mb-1.5 uppercase tracking-wide">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-0 border-b border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none bg-transparent transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#3F3F46] mb-1.5 uppercase tracking-wide">
                Nomor Handphone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-0 border-b border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none bg-transparent transition-colors"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm">
              Simpan Profil
            </Button>
          </div>
        </form>

        <form onSubmit={handleChangePassword} className="space-y-4 pt-4 border-t border-[#E4E4E7]">
          <h4 className="text-[14px] font-bold text-[#18181B] mb-2 flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-[#3F3F46]" />
            Keamanan Sandi
          </h4>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-[12px] font-semibold text-[#3F3F46] mb-1.5 uppercase tracking-wide">
                Sandi Saat Ini
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-0 border-b border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none bg-transparent transition-colors"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#3F3F46] mb-1.5 uppercase tracking-wide">
                Sandi Baru
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-0 border-b border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none bg-transparent transition-colors"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="secondary" size="sm">
              Ubah Sandi
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
