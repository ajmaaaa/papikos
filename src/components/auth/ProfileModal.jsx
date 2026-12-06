import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import UserAvatar from '../common/UserAvatar';
import { Lock, Pencil } from 'lucide-react';
import PasswordInput from './PasswordInput';

const GOOGLE_PLACEHOLDER_NAME = 'Pengguna PAPIKOS';
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const profileLabel = 'block text-[12px] font-semibold text-[#3F3F46] uppercase tracking-wide';
const profileInput = 'block w-full h-9 px-0 border-b border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none bg-transparent transition-colors';
const nameForForm = (user) =>
  user?.name?.trim() === GOOGLE_PLACEHOLDER_NAME ? '' : user?.name || '';

export default function ProfileModal() {
  const {
    activeModal,
    closeModal,
    currentUser,
    updateProfile,
    startGoogle,
    settings,
    busy,
    changePassword,
    showToast,
    modalData,
    mutate,
  } = useApp();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);

  const fromBooking = Boolean(modalData?.fromBooking);

  useEffect(() => {
    if (activeModal !== 'profile' || !currentUser) return;
    setName(nameForForm(currentUser));
    setPhone(currentUser.phone || '');
    setEmail(currentUser.email || '');
    setCurrentPassword('');
    setNewPassword('');
  }, [activeModal, currentUser?.id]);

  if (activeModal !== 'profile' || !currentUser) return null;

  const hasPassword = currentUser.hasPassword !== false;
  const isPhoneVerified = Boolean(currentUser.isPhoneVerified);
  const phoneRequired = fromBooking && !currentUser.bookingProfileComplete;
  const roleLabel =
    currentUser.role === 'admin'
      ? 'Admin'
      : currentUser.role === 'owner'
        ? 'Pemilik Kos'
        : 'Penyewa';

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const data = { name: name.trim(), phone: phone.trim() || null };
    if (hasPassword) data.email = email.trim();
    updateProfile(data);
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast('Sandi belum lengkap', 'Isi sandi saat ini dan sandi baru.', 'warning');
      return;
    }
    if (newPassword.length < 8) {
      showToast('Sandi terlalu pendek', 'Sandi baru minimal 8 karakter.', 'warning');
      return;
    }
    changePassword({ currentPassword, newPassword });
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) {
      showToast('Format foto belum didukung', 'Gunakan JPG, PNG, atau WebP.', 'warning');
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      showToast('Foto terlalu besar', 'Ukuran foto maksimal 2 MB.', 'warning');
      return;
    }
    const body = new FormData();
    body.append('avatar', file);
    setAvatarBusy(true);
    try {
      await mutate('/api/profile/avatar', body, 'POST');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleAvatarRemove = async () => {
    setAvatarBusy(true);
    try {
      await mutate('/api/profile/avatar', {}, 'DELETE');
    } finally {
      setAvatarBusy(false);
    }
  };

  return (
    <Modal
      isOpen={activeModal === 'profile'}
      onClose={closeModal}
      title="Pengaturan Akun"
      maxWidth="max-w-[480px]"
    >
      <section
        data-testid="profile-avatar-section"
        className="flex items-center gap-4 pb-5 border-b border-[#E4E4E7]"
      >
        <div className="relative shrink-0">
          <UserAvatar user={currentUser} size="lg" data-testid="profile-avatar-preview" />
          <input
            id="profile-avatar"
            data-testid="profile-avatar-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Unggah foto profil"
            aria-describedby="profile-avatar-help"
            disabled={avatarBusy}
            onChange={handleAvatarChange}
            className="peer sr-only"
          />
          <label
            htmlFor="profile-avatar"
            title="Unggah foto profil"
            className="absolute -bottom-1 -right-1 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[#E4E4E7] bg-white text-[#3F3F46] shadow-sm hover:bg-[#F4F4F5] peer-focus-visible:ring-2 peer-focus-visible:ring-[#0F766E] peer-focus-visible:ring-offset-2 peer-disabled:cursor-wait peer-disabled:opacity-60"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </label>
          <p id="profile-avatar-help" className="sr-only">JPG, PNG, atau WebP. Maksimal 2 MB.</p>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[18px] font-bold text-[#18181B] break-words">
            {currentUser.name}
          </h3>
          <div className="mt-1">
            <Badge color="neutral" variant="soft">{roleLabel}</Badge>
          </div>
          {currentUser.avatar && (
            <button
              type="button"
              data-testid="profile-avatar-remove"
              disabled={avatarBusy}
              onClick={handleAvatarRemove}
              className="mt-2 rounded-md py-1 text-[13px] text-[#52525B] underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              Hapus foto
            </button>
          )}
        </div>
      </section>

      <div className="py-5 space-y-6">
        {fromBooking && (
          <div
            data-testid="profile-booking-note"
            className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#E4E4E7] bg-[#F7F8F8] px-3.5 py-3"
          >
            <p className="text-[13px] text-[#3F3F46]">
              Isi nama dan verifikasi nomor HP untuk mengajukan kos.
            </p>
            <span
              data-testid="profile-phone-status"
              className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${
                isPhoneVerified ? 'text-[#176b49]' : 'text-[#92400E]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  isPhoneVerified ? 'bg-[#15803D]' : 'bg-[#B45309]'
                }`}
              />
              {isPhoneVerified ? 'Nomor HP terverifikasi' : 'Nomor HP belum terverifikasi'}
            </span>
          </div>
        )}

        {settings.googleConfigured && !currentUser.googleLinked && (
          <section data-testid="profile-google-section" className="space-y-2">
            <h4 className="text-[14px] font-bold text-[#18181B]">Akun Google</h4>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              testId="profile-google-link"
              disabled={busy}
              onClick={() => startGoogle(true)}
            >
              Tautkan Google
            </Button>
          </section>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-3" data-testid="profile-details-form">
          <h4 className="text-[14px] font-bold text-[#18181B]">Data Diri</h4>
          <div className="grid grid-cols-1 gap-2.5">
            <div>
              <label htmlFor="profile-name" className={profileLabel}>
                Nama Lengkap
              </label>
              <input
                id="profile-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={profileInput}
                required
              />
            </div>
            {hasPassword && (
              <div>
                <label htmlFor="profile-email" className={profileLabel}>
                  Email
                </label>
                <input
                  id="profile-email"
                  data-testid="profile-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={profileInput}
                  required
                />
              </div>
            )}
            <div>
              <label htmlFor="profile-phone" className={profileLabel}>
                Nomor HP
              </label>
              <input
                id="profile-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                required={phoneRequired}
                pattern="(?:08|62)[0-9]{8,13}"
                className={profileInput}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="sm" testId="profile-save">
              Simpan
            </Button>
          </div>
        </form>

        {hasPassword && (
          <form onSubmit={handleChangePassword} className="space-y-4 pt-4 border-t border-[#E4E4E7]" data-testid="profile-password-form">
            <h4 className="text-[14px] font-bold text-[#18181B] flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#3F3F46]" />
              Kata Sandi
            </h4>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label htmlFor="profile-current-password" className="block text-[12px] font-semibold text-[#3F3F46] mb-1.5 uppercase tracking-wide">
                  Sandi Saat Ini
                </label>
                <PasswordInput
                  id="profile-current-password"
                  label="sandi saat ini"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-0 border-b border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none bg-transparent transition-colors"
                />
              </div>
              <div>
                <label htmlFor="profile-new-password" className="block text-[12px] font-semibold text-[#3F3F46] mb-1.5 uppercase tracking-wide">
                  Sandi Baru
                </label>
                <PasswordInput
                  id="profile-new-password"
                  label="sandi baru"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-0 border-b border-[#E4E4E7] text-[14px] text-[#18181B] focus:border-[#0F766E] outline-none bg-transparent transition-colors"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="secondary" size="sm" testId="profile-password-submit">
                Ubah Sandi
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
