import React from 'react';
import { useApp } from '../context/AppContext';
import SearchSection from '../components/listing/SearchSection';
import KosCard from '../components/listing/KosCard';
import MapView from '../components/common/MapView';
import ListingPhoto from '../components/listing/ListingPhoto';
import { TANJUNGPINANG_DISTRICTS } from '../data/landmarks';
import { ShieldCheck, CreditCard, Scale, ArrowRight, Compass, MapPin, Star } from 'lucide-react';

export default function HomePage() {
  const { kostList, navigate, selectedLandmark, setSelectedLandmark, setSearchParams, settings } = useApp();
  const verifiedList = kostList.filter((kos) => kos.status === 'verified');
  const popularKosts = verifiedList.filter(kos => kos.reviewCount > 0).sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount).slice(0, 3);
  const heroPhotos = [];
  const districts = new Map();
  for (const kos of verifiedList) {
    const photo = kos.images[0];
    if (photo && heroPhotos.length < 3) heroPhotos.push({ photo, name: kos.name });
    const district = districts.get(kos.district) ?? { count: 0, photo: null };
    district.count++;
    district.photo ??= photo;
    districts.set(kos.district, district);
  }

  const selectDistrict = (district) => {
    setSearchParams((prev) => ({ ...prev, district }));
    navigate('search');
  };

  return (
    <main className="w-full bg-[#f7f5ef] lg:snap-y lg:snap-proximity">
      <section className="relative flex min-h-[calc(100svh-72px)] items-center overflow-hidden bg-[#eaf3ef] py-12 lg:snap-start lg:py-16">
        <div className="absolute -left-28 top-16 h-72 w-72 rounded-full bg-[#cbe2d8]/70 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#d9e8c9]/60 blur-3xl" />
        <div className="relative mx-auto w-full max-w-[1680px] px-5 sm:px-7 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_.98fr] lg:gap-14">
            <div className="max-w-2xl">
              <h1 className="max-w-xl text-[42px] font-black leading-[1.04] tracking-[-.045em] text-[#12312d] sm:text-5xl lg:text-[64px]">
                Temukan kamar yang terasa seperti pulang.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-[#506661] sm:text-lg">
                Cari kos berdasarkan lokasi, anggaran, dan fasilitas yang benar-benar kamu butuhkan. Semua informasi penting ada di satu tempat.
              </p>
              <div className="mt-7 flex flex-wrap gap-5 text-sm font-bold text-[#264b45]">
                <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#0f766e]" /> Kos ditinjau admin</span>
                <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[#0f766e]" /> Jarak terukur</span>
                <span className="flex items-center gap-2"><Star className="h-4 w-4 fill-[#d59b3d] text-[#d59b3d]" /> Ulasan penyewa</span>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="grid h-[320px] auto-rows-fr grid-cols-2 gap-3">
                {heroPhotos.map(({ photo, name }, index) => (
                  <ListingPhoto key={`${name}:${photo}`} src={photo} alt={name}
                    className={`h-full min-h-0 w-full rounded-[22px] object-cover ${index === 0 && heroPhotos.length > 2 ? 'row-span-2' : ''} ${heroPhotos.length === 1 ? 'col-span-2' : ''}`} />
                ))}
                {!heroPhotos.length && <ListingPhoto className="col-span-2 rounded-[22px]" />}
              </div>
              <p className="mt-3 text-sm font-semibold text-[#506661]">{verifiedList.length} kos terverifikasi tayang</p>
            </div>
          </div>
          <div className="relative z-10 mt-10 lg:mt-12"><SearchSection /></div>
        </div>
      </section>

      <section className="flex min-h-[calc(100svh-72px)] items-center bg-[#f7f5ef] py-16 lg:snap-start">
        <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-7 lg:px-8">
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div><p className="mb-3 text-xs font-black uppercase tracking-[.2em] text-[#0f766e]">Pilih lingkunganmu</p><h2 className="max-w-xl text-3xl font-black tracking-[-.035em] text-[#17332f] sm:text-4xl">Dekat ke tempat yang paling penting buatmu.</h2></div>
            <button onClick={() => navigate('search')} className="flex items-center gap-2 text-sm font-extrabold text-[#0b5f58] cursor-pointer hover:gap-3 transition-all">Lihat semua area <ArrowRight className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TANJUNGPINANG_DISTRICTS.slice(1).map((district, index) => {
              const { count, photo } = districts.get(district) ?? { count: 0, photo: null };
              return (
                <button key={district} onClick={() => selectDistrict(district)} className={`group relative overflow-hidden rounded-[24px] text-left shadow-[0_12px_35px_rgba(31,51,46,.12)] cursor-pointer ${index % 2 ? 'lg:translate-y-8' : ''}`}>
                  <ListingPhoto src={photo} alt="" className="aspect-[4/5] w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-[#102c28]/95 p-5 text-white"><span className="mb-2 block text-xl font-black">{district}</span><span className="inline-flex items-center gap-1.5 text-xs font-extrabold">{count ? `${count} kos tayang` : 'Belum ada kos tayang'} <ArrowRight className="h-3.5 w-3.5" /></span></span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="flex min-h-[calc(100svh-72px)] items-center bg-white py-16 lg:snap-start">
        <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-7 lg:px-8">
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div><h2 className="text-3xl font-black tracking-[-.035em] text-[#17332f] sm:text-4xl">Kos dengan rating tertinggi</h2></div>
            <button onClick={() => navigate('search')} className="flex items-center gap-2 text-sm font-extrabold text-[#0b5f58] cursor-pointer">Telusuri {verifiedList.length} kos <ArrowRight className="h-4 w-4" /></button>
          </div>
          {popularKosts.length ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{popularKosts.map((kos) => <KosCard key={kos.id} kos={kos} />)}</div> : <p className="text-sm text-[#52525B]">Belum ada ulasan kos.</p>}
        </div>
      </section>

      <section className="flex min-h-[calc(100svh-72px)] items-center bg-[#e8f0ec] py-16 lg:snap-start">
        <div className="mx-auto grid w-full max-w-[1680px] items-center gap-9 px-5 sm:px-7 lg:grid-cols-[.38fr_.62fr] lg:px-8">
          <div><p className="mb-3 text-xs font-black uppercase tracking-[.2em] text-[#0f766e]">Lihat sebelum berangkat</p><h2 className="text-3xl font-black tracking-[-.035em] text-[#17332f] sm:text-4xl">Lokasi nyata, bukan sekadar nama area.</h2><p className="mt-5 text-sm leading-7 text-[#5d706c]">Bandingkan jarak kos dari kampus, rumah sakit, pelabuhan, atau pusat aktivitasmu langsung dari peta.</p><button onClick={() => navigate('search')} className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#123f39] px-5 py-3 text-sm font-extrabold text-white shadow-lg cursor-pointer">Buka peta penuh <ArrowRight className="h-4 w-4" /></button></div>
          <div className="overflow-hidden rounded-[28px] bg-white p-2 shadow-[0_25px_60px_rgba(31,70,62,.18)]"><MapView kosList={verifiedList} activeLandmark={selectedLandmark} onSelectLandmark={setSelectedLandmark} /></div>
        </div>
      </section>

      <section className="flex min-h-[calc(100svh-72px)] items-center bg-[#123f39] py-16 text-white lg:snap-start">
        <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-7 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[.42fr_.58fr] lg:gap-20">
            <div><h2 className="text-3xl font-black tracking-[-.035em] sm:text-5xl">Pengajuan dan tagihan dalam satu akun</h2><p className="mt-5 max-w-md text-sm leading-7 text-white/65">Lihat status pemesanan, pembayaran, dan pengaduan di dasbor.</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                [ShieldCheck, 'Nomor HP penyewa', 'Penyewa memverifikasi nomor HP sebelum mengajukan sewa.'],
                [CreditCard, 'Pembayaran Midtrans', settings.paymentConfigured ? 'Kuitansi tersedia untuk pembayaran yang terkonfirmasi.' : 'Pembayaran online belum diaktifkan.'],
                [Compass, 'Jarak yang transparan', 'Perhitungan lokasi berdasarkan titik koordinat nyata.'],
                [Scale, 'Ada jalur mediasi', 'Bantuan admin saat terjadi perselisihan deposit.'],
              ].map(([Icon, title, desc]) => <div key={title} className="rounded-[22px] bg-white/[.08] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"><Icon className="mb-5 h-7 w-7 text-[#8fd0bd]" strokeWidth={1.8} /><h3 className="font-extrabold">{title}</h3><p className="mt-2 text-sm leading-6 text-white/60">{desc}</p></div>)}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
