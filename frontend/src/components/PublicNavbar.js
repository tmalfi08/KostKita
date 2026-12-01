'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, Search, User, LayoutDashboard, LogOut } from 'lucide-react';
import { getStoredUser, getToken, clearAuth, getRedirectPathByRole } from '@/utils/auth';

export default function PublicNavbar() {
  const [user, setUser] = useState(null);
  const [keyword, setKeyword] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (getToken()) {
      setUser(getStoredUser());
    } else {
      setUser(null);
    }
  }, []);

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    router.push('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    router.push(`/marketplace${keyword.trim() ? `?search=${encodeURIComponent(keyword.trim())}` : ''}`);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center space-x-2.5 flex-shrink-0">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold text-slate-900 tracking-tight">KostKita</span>
        </Link>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Cari nama kos, kota, atau kecamatan..."
            className="w-full pl-10 pr-20 py-2 bg-slate-100 border border-slate-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1 px-3.5 py-1 bg-blue-600 text-white rounded-full text-xs font-semibold hover:bg-blue-700"
          >
            Cari
          </button>
        </form>

        <nav className="flex items-center space-x-3">
          <Link href="/marketplace" className="text-sm font-medium text-slate-600 hover:text-blue-600 hidden sm:inline">
            Jelajahi Kos
          </Link>
          {user ? (
            <div className="flex items-center space-x-2">
              <Link
                href={getRedirectPathByRole(user)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 shadow-sm"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center space-x-1 px-3 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-100"
                title="Keluar / Ganti Akun"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Masuk
              </Link>
              <Link
                href="/register/user"
                className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm hidden sm:inline-flex items-center space-x-1"
              >
                <User className="w-3.5 h-3.5" />
                <span>Daftar</span>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
