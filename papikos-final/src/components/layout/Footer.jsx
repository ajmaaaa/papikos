import React from 'react';
import { Building2, Shield, MapPin, CreditCard } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-20 bg-white border-t border-[#F4F4F5] pt-14 pb-10 text-[#3F3F46] text-[13px]">
      <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-7 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-12 border-b border-[#F4F4F5]">
          {/* Col 1: Brand & Lokasi */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-6 h-6 text-[#0F766E]" />
              <span className="text-[20px] font-black text-[#18181B] tracking-tight">
                PAPIKOS
              </span>
            </div>
            <p className="leading-relaxed text-[#3F3F46]">
              Platform Marketplace Kost terpercaya di Kota Tanjungpinang. Menghubungkan pencari kos dengan pemilik properti secara transparan, aman, dan mudah.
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
              <li>
                <span className="hover:text-[#0F766E] cursor-pointer">
                  Kos Bukit Bestari (Dekat UMRAH Dompak)
                </span>
              </li>
              <li>
                <span className="hover:text-[#0F766E] cursor-pointer">
                  Kos Tanjungpinang Timur (Batu 8 & Bintan Center)
                </span>
              </li>
              <li>
                <span className="hover:text-[#0F766E] cursor-pointer">
                  Kos Tanjungpinang Kota (Dekat UMRAH Senggarang)
                </span>
              </li>
              <li>
                <span className="hover:text-[#0F766E] cursor-pointer">
                  Kos Tanjungpinang Barat (Dekat Tepi Laut)
                </span>
              </li>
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
                <span>Verifikasi identitas dan nomor HP</span>
              </li>
              <li className="flex items-center gap-2 text-[#27272A]">
                <CreditCard className="w-4 h-4 text-[#0F766E]" />
                <span>Pembayaran Otomatis Midtrans Gateway</span>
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

          {/* Col 4: Tim Pengembang */}
          <div>
            <h4 className="text-[14px] font-semibold text-[#18181B] mb-3">
              Tim Pengembang
            </h4>
            <p className="leading-relaxed mb-2 text-[#3F3F46]">
              Rekayasa Perangkat Lunak Marketplace Kost Tanjungpinang
            </p>
            <div className="space-y-1 font-medium text-[#27272A] text-[12px]">
              <div className="font-semibold text-[#18181B]">Kelompok 7:</div>
              <div>Mohammad Rahman Afrialdi</div>
              <div>Vito Hendriansyah</div>
              <div>Adib Farhan Sihombing</div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#52525B]">
          <div>
            © 2026 PAPIKOS Tanjungpinang. Hak cipta dilindungi undang-undang.
          </div>
          <div className="flex items-center gap-4">
            <span className="hover:text-[#3F3F46] cursor-pointer">Ketentuan Layanan</span>
            <span className="hover:text-[#3F3F46] cursor-pointer">Kebijakan Privasi</span>
            <span className="hover:text-[#3F3F46] cursor-pointer">Pusat Bantuan Sengketa</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
