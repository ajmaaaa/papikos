import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  Home,
  Search,
  KeyRound,
  Building2,
  Shield,
  User,
  Inbox,
  LayoutDashboard,
  FileCheck2,
  AlertTriangle,
} from 'lucide-react';

export default function MobileBottomNav() {
  const { currentPage, navigate, role, currentUser, openModal, ownerTab, adminTab } = useApp();

  return (
    <nav
      aria-label="Navigasi Bawah Seluler"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E4E4E7] shadow-[0_-2px_10px_rgba(0,0,0,0.06)] px-3 py-2 flex items-center justify-around"
    >
      {/* 1. Tenant & Guest Mobile Navigation */}
      {(role === 'tenant' || role === 'guest') && (
        <>
          <button
            onClick={() => navigate('home')}
            className={`flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] transition-colors cursor-pointer ${
              currentPage === 'home'
                ? 'text-[#0F766E] font-bold'
                : 'text-[#3F3F46] hover:text-[#18181B]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Beranda</span>
          </button>

          <button
            onClick={() => navigate('search')}
            className={`flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] transition-colors cursor-pointer ${
              currentPage === 'search'
                ? 'text-[#0F766E] font-bold'
                : 'text-[#3F3F46] hover:text-[#18181B]'
            }`}
          >
            <Search className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Cari Kos</span>
          </button>

          {role === 'tenant' && (
            <button
              onClick={() => navigate('tenant-dashboard')}
              className={`flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] transition-colors cursor-pointer ${
                currentPage === 'tenant-dashboard'
                  ? 'text-[#0F766E] font-bold'
                  : 'text-[#3F3F46] hover:text-[#18181B]'
              }`}
            >
              <KeyRound className="w-5 h-5" />
              <span className="text-[11px] mt-0.5">Sewa Saya</span>
            </button>
          )}

          <button
            onClick={() => {
              if (currentUser) openModal('profile');
              else openModal('login');
            }}
            className="flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] text-[#3F3F46] hover:text-[#18181B] transition-colors cursor-pointer"
          >
            <User className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">{currentUser ? 'Akun' : 'Masuk'}</span>
          </button>
        </>
      )}

      {/* 2. Owner Mobile Navigation */}
      {role === 'owner' && (
        <>
          <button
            onClick={() => navigate('owner-dashboard', { tab: 'summary' })}
            className={`flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] transition-colors cursor-pointer ${
              currentPage === 'owner-dashboard' && ownerTab === 'summary'
                ? 'text-[#0F766E] font-bold'
                : 'text-[#3F3F46] hover:text-[#18181B]'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Dasbor</span>
          </button>

          <button
            onClick={() => openModal('kosForm')}
            className="flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] text-[#0F766E] font-bold transition-colors cursor-pointer"
          >
            <Building2 className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">+ Pasang Kos</span>
          </button>

          <button
            onClick={() => navigate('owner-dashboard', { tab: 'bookings' })}
            className={`flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] transition-colors cursor-pointer ${
              currentPage === 'owner-dashboard' && ownerTab === 'bookings'
                ? 'text-[#0F766E] font-bold'
                : 'text-[#3F3F46] hover:text-[#18181B]'
            }`}
          >
            <Inbox className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Pemesanan</span>
          </button>

          <button
            onClick={() => openModal('profile')}
            className="flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] text-[#3F3F46] hover:text-[#18181B] transition-colors cursor-pointer"
          >
            <User className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Profil</span>
          </button>
        </>
      )}

      {/* 3. Admin Mobile Navigation */}
      {role === 'admin' && (
        <>
          <button
            onClick={() => navigate('admin-dashboard', { tab: 'stats' })}
            className={`flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] transition-colors cursor-pointer ${
              currentPage === 'admin-dashboard' && adminTab === 'stats'
                ? 'text-[#0F766E] font-bold'
                : 'text-[#3F3F46] hover:text-[#18181B]'
            }`}
          >
            <Shield className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Panel Admin</span>
          </button>

          <button
            onClick={() => navigate('admin-dashboard', { tab: 'verification' })}
            className={`flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] transition-colors cursor-pointer ${
              currentPage === 'admin-dashboard' && adminTab === 'verification'
                ? 'text-[#0F766E] font-bold'
                : 'text-[#3F3F46] hover:text-[#18181B]'
            }`}
          >
            <FileCheck2 className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Verifikasi</span>
          </button>

          <button
            onClick={() => navigate('admin-dashboard', { tab: 'disputes' })}
            className={`flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] transition-colors cursor-pointer ${
              currentPage === 'admin-dashboard' && adminTab === 'disputes'
                ? 'text-[#0F766E] font-bold'
                : 'text-[#3F3F46] hover:text-[#18181B]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Sengketa</span>
          </button>

          <button
            onClick={() => openModal('profile')}
            className="flex flex-col items-center justify-center py-0.5 px-3 rounded-[6px] text-[#3F3F46] hover:text-[#18181B] transition-colors cursor-pointer"
          >
            <User className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">Profil</span>
          </button>
        </>
      )}
    </nav>
  );
}
