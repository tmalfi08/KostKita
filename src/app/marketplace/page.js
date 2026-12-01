'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import api, { getAssetUrl } from '@/utils/api';
import { formatRupiah, getToken } from '@/utils/auth';
import { Search, MapPin, Building, Heart, Grid, List } from 'lucide-react';

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [properties, setProperties] = useState([]);
  const [favIds, setFavIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    city: searchParams.get('city') || '',
    gender_type: searchParams.get('gender_type') || '',
    min_price: '',
    max_price: '',
    available_only: false,
    sort: 'newest',
  });

  useEffect(() => {
    fetchProperties();
    if (getToken()) {
      api.get('/marketplace/favorites')
        .then((res) => setFavIds(res.data.map((f) => f.property_id)))
        .catch(() => {});
    }
  }, []);

  const fetchProperties = async (overrideFilters) => {
    const f = overrideFilters || filters;
    try {
      setLoading(true);
      const params = {};
      if (f.search) params.search = f.search;
      if (f.city) params.city = f.city;
      if (f.gender_type) params.gender_type = f.gender_type;
      if (f.min_price) params.min_price = f.min_price;
      if (f.max_price) params.max_price = f.max_price;
      if (f.available_only) params.available_only = 'true';
      if (f.sort) params.sort = f.sort;

      const res = await api.get('/properties/public', { params });
      setProperties(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFav = async (e, propId) => {
    e.preventDefault();
    if (!getToken()) {
      router.push('/login');
      return;
    }
    try {
      const res = await api.post(`/marketplace/favorites/${propId}`);
      if (res.data.favorited) {
        setFavIds((prev) => [...prev, propId]);
      } else {
        setFavIds((prev) => prev.filter((id) => id !== propId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 space-y-6">
        {/* Filter Bar */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Nama kos, kota, kecamatan..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <select
              value={filters.gender_type}
              onChange={(e) => setFilters({ ...filters, gender_type: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">Semua Gender</option>
              <option value="PUTRA">Putra</option>
              <option value="PUTRI">Putri</option>
              <option value="CAMPUR">Campur</option>
            </select>
            <input
              type="number"
              value={filters.min_price}
              onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
              placeholder="Harga Min (Rp)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="number"
              value={filters.max_price}
              onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
              placeholder="Harga Max (Rp)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <button
              onClick={() => fetchProperties()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
            >
              Terapkan Filter
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
            <label className="flex items-center space-x-2 text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.available_only}
                onChange={(e) => {
                  const next = { ...filters, available_only: e.target.checked };
                  setFilters(next);
                  fetchProperties(next);
                }}
              />
              <span>Hanya tampilkan yang ada kamar tersedia</span>
            </label>

            <div className="flex items-center space-x-3">
              <select
                value={filters.sort}
                onChange={(e) => {
                  const next = { ...filters, sort: e.target.value };
                  setFilters(next);
                  fetchProperties(next);
                }}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
              >
                <option value="newest">Terbaru</option>
                <option value="price_asc">Harga Termurah</option>
                <option value="price_desc">Harga Tertinggi</option>
              </select>
              <div className="flex border border-slate-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'}`}
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'}`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : properties.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
            Tidak ada kos yang sesuai dengan filter pencarian Anda.
          </div>
        ) : (
          <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6' : 'space-y-4'}>
            {properties.map((p) => {
              const isFav = favIds.includes(p.id);
              return (
                <Link
                  key={p.id}
                  href={`/marketplace/${p.slug || p.id}`}
                  className={`bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex ${
                    viewMode === 'list' ? 'flex-col sm:flex-row' : 'flex-col'
                  }`}
                >
                  <div className={`${viewMode === 'list' ? 'sm:w-64 h-48 sm:h-auto' : 'h-48'} bg-slate-200 relative flex items-center justify-center flex-shrink-0 overflow-hidden`}>
                    {p.main_image ? (
                      <img src={getAssetUrl(p.main_image)} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <Building className="w-12 h-12 text-slate-400" />
                    )}
                    <button
                      onClick={(e) => handleToggleFav(e, p.id)}
                      className={`absolute top-3 right-3 p-2 rounded-full shadow ${
                        isFav ? 'bg-rose-500 text-white' : 'bg-white/90 text-slate-600 hover:text-rose-500'
                      }`}
                      title="Favorit"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                    <span className="absolute bottom-3 left-3 px-2 py-0.5 bg-slate-900/80 text-white text-[11px] font-semibold rounded">
                      {p.gender_type}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-slate-800 text-base">{p.name}</h3>
                        <span className="text-[11px] font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full whitespace-nowrap">
                          {p.available_rooms_count || 0} tersedia
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 flex items-center space-x-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{p.address}, {p.city}</span>
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {(p.facilities || []).slice(0, 3).map((f) => (
                          <span key={f.id} className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                            {f.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <p className="text-base font-bold text-blue-600">
                        {formatRupiah(p.starting_price)}
                        <span className="text-xs font-normal text-slate-500"> / bulan</span>
                      </p>
                      <span className="text-xs font-semibold text-blue-600">Lihat Detail →</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Memuat...</div>}>
      <MarketplaceContent />
    </Suspense>
  );
}
