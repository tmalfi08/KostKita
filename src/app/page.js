'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import api, { getAssetUrl } from '@/utils/api';
import { formatRupiah } from '@/utils/auth';
import { Search, MapPin, ShieldCheck, CreditCard, FileCheck2, Building, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const [properties, setProperties] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    api.get('/properties/public')
      .then((res) => setProperties(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    router.push(`/marketplace${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white py-20 px-4">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <span className="inline-block px-3.5 py-1 bg-blue-600/30 border border-blue-400/30 rounded-full text-xs font-semibold text-blue-200">
            Platform Marketplace & Manajemen Kos Terpercaya
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Temukan Kos Nyaman & Kelola Properti dalam Satu Sistem
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto">
            Cari kamar kos terverifikasi dengan harga transparan, ajukan sewa online, tanda tangani kontrak digital, dan bayar tagihan dengan aman.
          </p>

          <form onSubmit={handleHeroSearch} className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-2 bg-white p-2 rounded-xl shadow-2xl">
            <div className="flex-1 flex items-center px-3">
              <Search className="w-5 h-5 text-slate-400 mr-2 flex-shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari lokasi, nama kos, atau kota (misal: Jakarta)..."
                className="w-full py-2 text-slate-800 text-sm focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm transition-colors"
            >
              Cari Kos
            </button>
          </form>

          {/* Kategori Cepat */}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {['PUTRA', 'PUTRI', 'CAMPUR'].map((g) => (
              <Link
                key={g}
                href={`/marketplace?gender_type=${g}`}
                className="px-4 py-1.5 bg-white/10 hover:bg-white/20 rounded-full text-xs font-medium text-slate-200 transition-colors"
              >
                Kos {g.charAt(0) + g.slice(1).toLowerCase()}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Rekomendasi & Kos Terbaru */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full flex-1">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Rekomendasi & Kos Terbaru</h2>
            <p className="text-sm text-slate-500">Properti kos terverifikasi yang siap huni</p>
          </div>
          <Link href="/marketplace" className="text-sm font-semibold text-blue-600 hover:underline inline-flex items-center space-x-1">
            <span>Lihat Semua</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : properties.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.slice(0, 6).map((p) => (
              <Link
                key={p.id}
                href={`/marketplace/${p.slug || p.id}`}
                className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
              >
                <div className="h-48 bg-slate-200 relative flex items-center justify-center overflow-hidden">
                  {p.main_image ? (
                    <img src={getAssetUrl(p.main_image)} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <Building className="w-12 h-12 text-slate-400" />
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-slate-900/80 text-white text-[11px] font-semibold rounded-md">
                    {p.gender_type}
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 bg-emerald-600 text-white text-[11px] font-semibold rounded-md">
                    {p.available_rooms_count || 0} Kamar Tersedia
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">{p.name}</h3>
                    <p className="text-xs text-slate-500 flex items-center space-x-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                      <span className="truncate">{p.city}{p.district ? `, ${p.district}` : ''}</span>
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-400">Mulai dari</p>
                      <p className="text-base font-bold text-blue-600">{formatRupiah(p.starting_price)}<span className="text-xs font-normal text-slate-500">/bln</span></p>
                    </div>
                    <span className="text-xs font-semibold text-blue-600">Detail →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
            Belum ada properti kos yang dipublikasikan.
          </div>
        )}
      </section>

      {/* Keunggulan Platform */}
      <section className="bg-white border-t border-slate-200 py-14 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-800 text-center mb-10">Mengapa Memilih KostKita?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <ShieldCheck className="w-8 h-8 text-blue-600" />
              <h3 className="font-bold text-slate-800">Pemilik & Properti Terverifikasi</h3>
              <p className="text-xs text-slate-600">Setiap pemilik kos dan properti melewati proses verifikasi dokumen & moderasi oleh Super Admin.</p>
            </div>
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <FileCheck2 className="w-8 h-8 text-blue-600" />
              <h3 className="font-bold text-slate-800">Booking & Kontrak Digital</h3>
              <p className="text-xs text-slate-600">Pengajuan sewa transparan dengan penguncian kamar otomatis dan kontrak sewa digital.</p>
            </div>
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <CreditCard className="w-8 h-8 text-blue-600" />
              <h3 className="font-bold text-slate-800">Pembayaran Fleksibel & Aman</h3>
              <p className="text-xs text-slate-600">Mendukung transfer bank manual dengan bukti bayar maupun payment gateway terintegrasi.</p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
