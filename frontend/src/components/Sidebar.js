'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home, Bed, Users, CreditCard, LogOut, Building2,
  ShieldCheck, UserCheck, FileText, Settings, Activity,
  Building, ClipboardList, Receipt, Heart, Star, AlertTriangle,
  Bell, UserCircle, Search, Menu, X, FileCheck2
} from 'lucide-react';
import { clearAuth, getStoredUser } from '@/utils/auth';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setUser(getStoredUser());
  }, [pathname]);

  const role = user?.role || 'ADMIN';
  const isVerifiedAdmin = role === 'ADMIN' && user?.verification_status === 'APPROVED';

  let navItems = [];
  let roleSubtitle = 'Manajemen Kost';

  if (role === 'SUPER_ADMIN') {
    roleSubtitle = 'Super Admin Platform';
    navItems = [
      { name: 'Dashboard', href: '/super-admin', icon: Home },
      { name: 'Verifikasi Admin', href: '/super-admin/verifikasi', icon: UserCheck },
      { name: 'Manajemen Pengguna', href: '/super-admin/pengguna', icon: Users },
      { name: 'Moderasi Properti', href: '/super-admin/properti', icon: Building },
      { name: 'Pengaduan', href: '/super-admin/pengaduan', icon: AlertTriangle },
      { name: 'Activity Logs', href: '/super-admin/logs', icon: Activity },
      { name: 'Pengaturan', href: '/super-admin/pengaturan', icon: Settings },
    ];
  } else if (role === 'ADMIN') {
    roleSubtitle = isVerifiedAdmin ? 'Panel Pemilik Kos' : 'Menunggu Verifikasi';
    if (!isVerifiedAdmin) {
      navItems = [
        { name: 'Status Verifikasi', href: '/admin/verification', icon: ShieldCheck },
      ];
    } else {
      navItems = [
        { name: 'Dashboard', href: '/dashboard', icon: Home },
        { name: 'Properti Saya', href: '/admin/properti', icon: Building },
        { name: 'Kamar', href: '/kamar', icon: Bed },
        { name: 'Permintaan Sewa', href: '/admin/permintaan', icon: ClipboardList },
        { name: 'Penghuni', href: '/penghuni', icon: Users },
        { name: 'Kontrak Sewa', href: '/admin/kontrak', icon: FileCheck2 },
        { name: 'Pembayaran', href: '/pembayaran', icon: CreditCard },
        { name: 'Tagihan & Rekening', href: '/admin/tagihan', icon: Receipt },
        { name: 'Laporan & Pengaduan', href: '/admin/laporan', icon: FileText },
        { name: 'Notifikasi', href: '/notifikasi', icon: Bell },
        { name: 'Profil', href: '/user/profil', icon: UserCircle },
      ];
    }
  } else {
    roleSubtitle = 'Portal Pencari Kos';
    navItems = [
      { name: 'Dashboard', href: '/user/dashboard', icon: Home },
      { name: 'Cari Kos', href: '/marketplace', icon: Search },
      { name: 'Kos Favorit', href: '/user/favorit', icon: Heart },
      { name: 'Pengajuan Saya', href: '/user/pengajuan', icon: ClipboardList },
      { name: 'Kontrak & Sewa', href: '/user/kontrak', icon: FileCheck2 },
      { name: 'Tagihan & Bayar', href: '/user/tagihan', icon: CreditCard },
      { name: 'Ulasan & Pengaduan', href: '/user/ulasan', icon: Star },
      { name: 'Notifikasi', href: '/notifikasi', icon: Bell },
      { name: 'Profil Saya', href: '/user/profil', icon: UserCircle },
    ];
  }

  const handleLogout = () => {
    if (confirm('Apakah Anda yakin ingin keluar dari sistem?')) {
      clearAuth();
      router.push('/login');
    }
  };

  const sidebarContent = (
    <div className="w-64 bg-slate-900 text-white min-h-screen flex flex-col justify-between shadow-lg">
      <div>
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wide text-white">KostKita</h1>
              <p className="text-xs text-slate-400">{roleSubtitle}</p>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="mt-4 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/' && item.href !== '/dashboard' && item.href !== '/super-admin' && item.href !== '/user/dashboard' && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800 space-y-2">
        <Link
          href="/marketplace"
          className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <Search className="w-4 h-4" />
          <span>Lihat Marketplace Publik</span>
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-slate-800 hover:text-red-300 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar (Logout)</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-4 right-4 z-40 bg-slate-900 text-white p-3 rounded-full shadow-lg border border-slate-700"
        aria-label="Menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block flex-shrink-0">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
