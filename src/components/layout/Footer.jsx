import React from 'react';
import { Building2, Shield, MapPin, CreditCard } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TANJUNGPINANG_DISTRICTS } from '../../data/landmarks';

export default function Footer() {
  const { navigate, setSearchParams, settings } = useApp();
  return (
    <footer className="mt-20 bg-white border-t border-[#F4F4F5] pt-14 pb-10 text-[#3F3F46] text-[13px]">
      <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-7 lg:px-8">
        <div className="grid grid-cols-1 gap-8 border-b border-[#F4F4F5] pb-12 md:grid-cols-3">
          {/* Col 1: Brand & Lokasi */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-6 h-6 text-[#0F766E]" />
              <span className="text-[20px] font-black text-[#18181B] tracking-tight">
                PAPIKOS
              </span>
            </div>
            <p className="leading-relaxed text-[#3F3F46]">
              Cari dan kelola kos di Tanjungpinang.
            </p>
            <div className="flex items-center gap-2 text-[#27272A] font-medium">
              <MapPin className="w-4 h-4 text-[#0F766E]" />
              <span>Kota Tanjungpinang, Kepulauan Riau</span>
            </div>
          </div>

          {/* Col 2: Wilayah Kecamatan */}
          <div>
            <h4 className="text-[14px] font-semibold text-[#18181B] mb-3">
              Wilayah Kecamatan
            </h4>
            <ul className="space-y-2">
              {TANJUNGPINANG_DISTRICTS.slice(1).map(district => (
                <li key={district}><button type="button" className="text-left hover:text-[#0F766E]" onClick={() => {
                  setSearchParams(previous => ({ ...previous, district }));
                  navigate('search');
                }}>{district}</button></li>
              ))}
            </ul>
          </div>

          {/* Col 3: Integrasi Sistem & Keamanan */}
          <div>
            <h4 className="text-[14px] font-semibold text-[#18181B] mb-3">
              Standar & Integrasi
            </h4>
            <ul className="space-y-2.5">
              <li className="flex items-center gap-2 text-[#27272A]">
                <Shield className="w-4 h-4 text-[#0F766E]" />
                <span>Verifikasi nomor HP penyewa</span>
              </li>
              <li className="flex items-center gap-2 text-[#27272A]">
                <CreditCard className="w-4 h-4 text-[#0F766E]" />
                <span>{settings.paymentConfigured ? 'Pembayaran Midtrans' : 'Pembayaran online belum aktif'}</span>
              </li>
              <li className="flex items-center gap-2 text-[#27272A]">
                <MapPin className="w-4 h-4 text-[#0F766E]" />
                <span>Peta Geospasial OpenStreetMap</span>
              </li>
              <li className="text-[12px] text-[#3F3F46] pt-1">
                Informasi akun dan bukti transaksi diakses sesuai hak pengguna.
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#52525B]">
          <div>
            © {new Date().getFullYear()} PAPIKOS Tanjungpinang.
          </div>
        </div>
      </div>
    </footer>
  );
}
