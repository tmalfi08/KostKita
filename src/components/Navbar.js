'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { User, Bell } from 'lucide-react';
import { getStoredUser } from '@/utils/auth';

export default function Navbar({ title }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  const displayName = user?.full_name || user?.username || 'Pengguna';
  const roleBadge =
    user?.role === 'SUPER_ADMIN'
      ? 'Super Admin'
      : user?.role === 'ADMIN'
      ? 'Pemilik Kos'
      : 'Pencari Kos';

  return (
    <header className="bg-white border-b border-slate-200 px-6 md:px-8 py-4 flex items-center justify-between shadow-sm">
      <h1 className="text-xl md:text-2xl font-bold text-slate-800 truncate">{title}</h1>
      <div className="flex items-center space-x-3">
        <Link
          href="/notifikasi"
          className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
          title="Notifikasi"
        >
          <Bell className="w-4 h-4" />
        </Link>
        <div className="flex items-center space-x-3 bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
          <div className="bg-blue-600 text-white rounded-full p-1.5">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden sm:block leading-tight">
            <p className="text-xs font-semibold text-slate-700 capitalize">{displayName}</p>
            <p className="text-[10px] text-slate-500">{roleBadge}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
