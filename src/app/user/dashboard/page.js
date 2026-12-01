'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken, getStoredUser } from '@/utils/auth';
import { Heart, ClipboardList, FileCheck2, CreditCard, Bell, Search } from 'lucide-react';

export default function UserDashboardPage() {
  const [summary, setSummary] = useState({ favorites_count: 0, unread_notifications: 0 });
  const [requests, setRequests] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [router]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sumRes, reqRes, conRes, invRes] = await Promise.all([
        api.get('/marketplace/user-dashboard').catch(() => ({ data: { favorites_count: 0, unread_notifications: 0 } })),
        api.get('/rentals/my-requests').catch(() => ({ data: [] })),
        api.get('/rentals/my-contracts').catch(() => ({ data: [] })),
        api.get('/payments/my-invoices').catch(() => ({ data: [] })),
      ]);
      setSummary(sumRes.data);
      setRequests(reqRes.data);
      setContracts(conRes.data);
      setInvoices(invRes.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Dashboard Pencari Kos" />
        <main className="p-6 md:p-8 space-y-6">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <Link href="/user/favorit" className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4 hover:border-blue-300">
                  <div className="p-3 bg-rose-100 text-rose-600 rounded-xl"><Heart className="w-6 h-6" /></div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Kos Favorit</p>
                    <p className="text-2xl font-bold text-slate-800">{summary.favorites_count}</p>
                  </div>
                </Link>
                <Link href="/user/pengajuan" className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4 hover:border-blue-300">
                  <div className="p-3 bg-blue-100 text-blue-600 rounded-xl"><ClipboardList className="w-6 h-6" /></div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Pengajuan Sewa</p>
                    <p className="text-2xl font-bold text-slate-800">{requests.length}</p>
                  </div>
                </Link>
                <Link href="/user/kontrak" className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4 hover:border-blue-300">
                  <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl"><FileCheck2 className="w-6 h-6" /></div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Kontrak Saya</p>
                    <p className="text-2xl font-bold text-slate-800">{contracts.length}</p>
                  </div>
                </Link>
                <Link href="/user/tagihan" className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center space-x-4 hover:border-blue-300">
                  <div className="p-3 bg-amber-100 text-amber-600 rounded-xl"><CreditCard className="w-6 h-6" /></div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Tagihan Belum Lunas</p>
                    <p className="text-2xl font-bold text-slate-800">{invoices.filter((i) => i.status !== 'PAID').length}</p>
                  </div>
                </Link>
              </div>

              <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">Sedang Mencari Kos Baru?</h2>
                  <p className="text-xs text-blue-100 mt-1">Jelajahi ratusan pilihan kos terverifikasi dengan filter harga, lokasi, dan fasilitas lengkap.</p>
                </div>
                <Link href="/marketplace" className="px-5 py-2.5 bg-white text-blue-700 font-semibold rounded-lg text-sm inline-flex items-center space-x-2 shadow">
                  <Search className="w-4 h-4" />
                  <span>Cari Kos Sekarang</span>
                </Link>
              </div>

              {summary.unread_notifications > 0 && (
                <Link href="/notifikasi" className="block p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm flex items-center space-x-3">
                  <Bell className="w-5 h-5" />
                  <span>Anda memiliki <strong>{summary.unread_notifications}</strong> notifikasi baru yang belum dibaca.</span>
                </Link>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
