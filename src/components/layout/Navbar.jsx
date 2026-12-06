import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { navigateNotification } from '../../lib/notificationNavigation';
import Button from '../common/Button';
import UserAvatar from '../common/UserAvatar';
import {
  Home,
  Search,
  Bell,
  User,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  Building2,
  CreditCard,
  AlertTriangle,
  KeyRound,
  FileCheck2,
  Inbox,
} from 'lucide-react';

export default function Navbar() {
  const {
    currentUser,
    role,
    currentPage,
    navigate,
    openModal,
    logout,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    ownerTab,
    adminTab,
  } = useApp();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const userNotifs = notifications.filter(
    (n) =>
      !currentUser ||
      n.userId === currentUser.id ||
      (currentUser.role === 'admin' && n.type === 'admin')
  );
  const unreadCount = userNotifs.filter((n) => !n.isRead).length;

  return (
    <header className="sticky top-0 z-40 h-[72px] bg-white/90 shadow-[0_8px_30px_rgba(27,55,50,.07)] backdrop-blur-xl">
      <div className="flex h-full w-full items-center justify-between gap-6 px-5 sm:px-8 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-2 md:px-5 lg:gap-4 lg:px-12 xl:px-16 2xl:px-20">
        {/* Brand Logo */}
        <div
          onClick={() => {
            if (role === 'owner') navigate('owner-dashboard');
            else if (role === 'admin') navigate('admin-dashboard');
            else navigate('home');
          }}
          className="group flex flex-shrink-0 cursor-pointer select-none items-center gap-2.5 md:justify-self-start"
        >
          <Building2 className="h-7 w-7 text-[#0b5f58] transition-transform group-hover:-rotate-3" strokeWidth={2.4} />
          <div className="flex items-center gap-2">
            <span className="text-[21px] font-black tracking-[-.04em] text-[#17332f] group-hover:text-[#0F766E] transition-colors leading-none">
              PAPIKOS
            </span>
          </div>
        </div>

        {/* Center Navigation Links - Strictly Role-Based */}
        <nav aria-label="Navigasi Utama" className="hidden items-center gap-1 whitespace-nowrap rounded-2xl bg-[#f3f6f4] p-1.5 md:flex md:justify-self-center md:max-lg:[&_button]:gap-1 md:max-lg:[&_button]:px-1.5 md:max-lg:[&_button]:text-[11px]">
          {/* Tenant & Guest Links */}
          {(role === 'tenant' || role === 'guest') && (
            <>
              <button
                onClick={() => navigate('home')}
                className={`h-9 px-4 text-[13px] font-bold transition-all cursor-pointer rounded-xl flex items-center gap-2 ${
                  currentPage === 'home'
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#536863] hover:text-[#0F766E]'
                }`}
              >
                <Home className="w-4 h-4" />
                <span>Beranda</span>
              </button>

              <button
                onClick={() => navigate('search')}
                className={`h-9 px-4 text-[13px] font-bold transition-all cursor-pointer rounded-xl flex items-center gap-2 ${
                  currentPage === 'search'
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#536863] hover:text-[#0F766E]'
                }`}
              >
                <Search className="w-4 h-4" />
                <span>Telusur Kos</span>
              </button>

              {role === 'tenant' && (
                <button
                  onClick={() => navigate('tenant-dashboard')}
                  className={`h-9 px-4 text-[13px] font-bold transition-all cursor-pointer rounded-xl flex items-center gap-2 ${
                    currentPage === 'tenant-dashboard'
                      ? 'bg-white text-[#0F766E] shadow-sm'
                      : 'text-[#536863] hover:text-[#0F766E]'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Sewa Aktif Saya</span>
                </button>
              )}
            </>
          )}

          {/* Owner Links */}
          {role === 'owner' && (
            <>
              <button
                onClick={() => navigate('owner-dashboard', { tab: 'summary' })}
                className={`h-9 px-4 text-[13px] font-bold transition-all cursor-pointer rounded-xl flex items-center gap-2 ${
                  currentPage === 'owner-dashboard' && ownerTab === 'summary'
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#536863] hover:text-[#0F766E]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dasbor Properti</span>
              </button>

              <button
                onClick={() => navigate('owner-dashboard', { tab: 'my-kos' })}
                className={`h-9 px-4 text-[13px] font-bold transition-all cursor-pointer rounded-xl flex items-center gap-2 ${
                  currentPage === 'owner-dashboard' && ownerTab === 'my-kos'
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#536863] hover:text-[#0F766E]'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Daftar Kos dan Kamar</span>
              </button>

              <button
                onClick={() => navigate('owner-dashboard', { tab: 'bookings' })}
                className={`h-9 px-4 text-[13px] font-bold transition-all cursor-pointer rounded-xl flex items-center gap-2 ${
                  currentPage === 'owner-dashboard' && ownerTab === 'bookings'
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#536863] hover:text-[#0F766E]'
                }`}
              >
                <Inbox className="w-4 h-4" />
                <span>Pemesanan Masuk</span>
              </button>
            </>
          )}

          {/* Admin Links */}
          {role === 'admin' && (
            <>
              <button
                onClick={() => navigate('admin-dashboard', { tab: 'stats' })}
                className={`h-9 px-4 text-[13px] font-bold transition-all cursor-pointer rounded-xl flex items-center gap-2 ${
                  currentPage === 'admin-dashboard' && adminTab === 'stats'
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#536863] hover:text-[#0F766E]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dasbor Admin</span>
              </button>

              <button
                onClick={() => navigate('admin-dashboard', { tab: 'verification' })}
                className={`h-9 px-4 text-[13px] font-bold transition-all cursor-pointer rounded-xl flex items-center gap-2 ${
                  currentPage === 'admin-dashboard' && adminTab === 'verification'
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#536863] hover:text-[#0F766E]'
                }`}
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Verifikasi Kos</span>
              </button>

              <button
                onClick={() => navigate('admin-dashboard', { tab: 'disputes' })}
                className={`h-9 px-4 text-[13px] font-bold transition-all cursor-pointer rounded-xl flex items-center gap-2 ${
                  currentPage === 'admin-dashboard' && adminTab === 'disputes'
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#536863] hover:text-[#0F766E]'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Mediasi Sengketa</span>
              </button>
            </>
          )}
        </nav>

        {/* Right Actions - Strictly Role-Based */}
        <div className="flex items-center gap-3 md:justify-self-end">
          {/* Quick Search on Mobile */}
          <button
            onClick={() => navigate('search')}
            className="md:hidden p-2 rounded-[8px] text-[#27272A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            aria-label="Cari Kos"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Owner Primary CTA */}
          {role === 'owner' && (
            <button
              onClick={() => openModal('kosForm')}
              className="hidden sm:flex md:hidden xl:flex items-center gap-1.5 whitespace-nowrap px-4 py-2 rounded-[8px] bg-[#0F766E] hover:bg-[#0B5C56] text-white text-[13px] font-bold transition-colors cursor-pointer shadow-sm"
            >
              <span>+ Pasang Kos Baru</span>
            </button>
          )}

          {/* Guest CTAs */}
          {role === 'guest' && (
            <button
              onClick={() => openModal('register')}
              className="hidden lg:inline-block text-[13px] font-semibold text-[#3F3F46] hover:text-[#0F766E] transition-colors cursor-pointer mr-2"
            >
              Ingin Sewakan Kos?
            </button>
          )}

          {/* Notifications Bell */}
          {currentUser && (
            <div className="relative">
              <button
                onClick={() => {
                  setIsNotifOpen(!isNotifOpen);
                  setIsUserMenuOpen(false);
                }}
                className="relative p-2.5 rounded-[8px] text-[#27272A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                aria-label="Pusat Notifikasi"
              >
                <Bell className="w-5 h-5 text-[#27272A]" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#0F766E] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown Panel */}
              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_12px_32px_rgba(0,0,0,0.12)] p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7]">
                    <div className="flex items-center gap-2">
                      <h4 className="text-[15px] font-bold text-[#18181B]">
                        Pusat Notifikasi
                      </h4>
                      {unreadCount > 0 && (
                        <span className="text-xs font-semibold text-[#3F3F46] bg-[#F4F4F5] px-2 py-0.5 rounded">
                          {unreadCount} baru
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllNotificationsAsRead}
                        className="text-[12px] text-[#0F766E] font-semibold hover:underline cursor-pointer"
                      >
                        Tandai dibaca
                      </button>
                    )}
                  </div>

                  <div className="space-y-1 max-h-80 overflow-y-auto my-2">
                    {userNotifs.length === 0 ? (
                      <div className="py-8 text-center text-[#3F3F46] text-[13px]">
                        Belum ada notifikasi baru
                      </div>
                    ) : (
                      userNotifs.slice(0, 6).map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            markNotificationAsRead(notif.id);
                            navigateNotification(notif.link, role, navigate);
                            setIsNotifOpen(false);
                          }}
                          className={`py-3.5 px-3 flex items-start gap-3 cursor-pointer rounded-[8px] hover:bg-[#F4F4F5] transition-colors ${
                            !notif.isRead ? 'bg-[#F4F4F5]' : ''
                          }`}
                        >
                          <div className="p-1.5 rounded-full bg-[#E4E4E7] text-[#18181B] mt-0.5 flex-shrink-0">
                            {notif.type === 'payment' ? (
                              <CreditCard className="w-3.5 h-3.5 text-[#0F766E]" />
                            ) : notif.type === 'warning' ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-[#78350F]" />
                            ) : (
                              <Bell className="w-3.5 h-3.5 text-[#27272A]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[13px] font-semibold text-[#18181B] leading-tight">
                              {notif.title}
                            </div>
                            <div className="text-[12px] text-[#3F3F46] mt-1 leading-snug line-clamp-2">
                              {notif.message}
                            </div>
                            <div className="text-[11px] text-[#52525B] mt-1">
                              {new Date(notif.createdAt).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User Account / Login & Register */}
          {!currentUser ? (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => openModal('login')}
              >
                Masuk
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => openModal('register')}
              >
                Daftar
              </Button>
            </div>
          ) : (
            <div className="relative">
              <button
                data-testid="navbar-user-menu"
                aria-label={`Menu akun ${currentUser.name}`}
                aria-expanded={isUserMenuOpen}
                onClick={() => {
                  setIsUserMenuOpen(!isUserMenuOpen);
                  setIsNotifOpen(false);
                }}
                className="flex items-center gap-2.5 py-1.5 pl-1 pr-0.5 rounded-xl hover:bg-[#f4f7f5] transition-colors cursor-pointer"
              >
                <UserAvatar
                  user={currentUser}
                  size="sm"
                  className="shadow-sm"
                  data-testid="navbar-avatar"
                />
                <div className="hidden text-left sm:block md:hidden 2xl:block">
                  <div className="text-[13px] font-bold text-[#18181B] leading-tight max-w-[120px] truncate">
                    {currentUser.name}
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-[#3F3F46]" />
              </button>

              {/* User Dropdown */}
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-[12px] border border-[#E4E4E7] shadow-[0_12px_32px_rgba(0,0,0,0.12)] p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-2 border-b border-[#E4E4E7] mb-1">
                    <div className="text-[14px] font-bold text-[#18181B] truncate">
                      {currentUser.name}
                    </div>
                    <div className="text-[12px] text-[#3F3F46] truncate">
                      {currentUser.email}
                    </div>
                  </div>



                  <button
                    data-testid="navbar-profile-link"
                    onClick={() => {
                      openModal('profile');
                      setIsUserMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-semibold text-[#27272A] hover:bg-[#F4F4F5] rounded-[6px] transition-colors cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[#3F3F46]" />
                    <span>Pengaturan Akun</span>
                  </button>



                  <div className="my-1 border-t border-[#E4E4E7]" />

                  <button
                    onClick={() => {
                      logout();
                      setIsUserMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-bold text-[#B91C1C] hover:bg-[#FEF2F2] rounded-[6px] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-[#B91C1C]" />
                    <span>Keluar</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
