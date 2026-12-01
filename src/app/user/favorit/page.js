'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api, { getAssetUrl } from '@/utils/api';
import { getToken, formatRupiah } from '@/utils/auth';
import { Heart, MapPin, Building } from 'lucide-react';

export default function UserFavoritPage() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    fetchFavorites();
  }, [router]);

  const fetchFavorites = async () => {
    try {
      setLoading(true);
      const res = await api.get('/marketplace/favorites');
      setFavorites(res.data);
    } finally {
      setLoading(false);
    }
  };

  const removeFav = async (propId) => {
    await api.post(`/marketplace/favorites/${propId}`);
    fetchFavorites();
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Kos Favorit Saya" />
        <main className="p-6 md:p-8">
          {loading ? (
            <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
          ) : favorites.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
              Belum ada kos favorit. <Link href="/marketplace" className="text-blue-600 font-semibold hover:underline">Jelajahi Marketplace</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {favorites.map((f) => {
                const p = f.property;
                if (!p) return null;
                return (
                  <div key={f.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="h-40 bg-slate-200 flex items-center justify-center relative">
                      {p.main_image ? (
                        <img src={getAssetUrl(p.main_image)} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <Building className="w-10 h-10 text-slate-400" />
                      )}
                      <button onClick={() => removeFav(p.id)} className="absolute top-3 right-3 p-2 bg-rose-500 text-white rounded-full shadow">
                        <Heart className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                    <div className="p-4 space-y-2">
                      <h3 className="font-bold text-slate-800">{p.name}</h3>
                      <p className="text-xs text-slate-500 flex items-center space-x-1"><MapPin className="w-3.5 h-3.5" /><span>{p.city}</span></p>
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-sm font-bold text-blue-600">{formatRupiah(p.starting_price)}/bln</span>
                        <Link href={`/marketplace/${p.slug || p.id}`} className="text-xs font-semibold text-blue-600 hover:underline">Lihat →</Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
