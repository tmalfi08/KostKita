'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken, getStoredUser, formatRupiah } from '@/utils/auth';
import { Users, UserCheck, Building, Bed, CreditCard, AlertTriangle, ShieldAlert, ArrowRight } from 'lucide-react';

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user) {
      router.push('/login');
      return;
    }
    if (user.role !== 'SUPER_ADMIN') {
      router.push('/');
      return;
    }
    fetchStats();
  }, [router]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/super-admin/stats');
      setStats(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const statCards = stats
    ? [
        { label: 'Total Pengguna', value: stats.total_pengguna, icon: Users, color: 'bg-blue-100 text-blue-600' },
        { label: 'Pemilik Kos (Admin)', value: stats.total_admin, icon: UserCheck, color: 'bg-indigo-100 text-indigo-600' },
        { label: 'Pencari Kos (User)', value: stats.total_user, icon: Users, color: 'bg-emerald-100 text-emerald-600' },
        { label: 'Admin Tunggu Verifikasi', value: stats.admin_menunggu_verifikasi, icon: ShieldAlert, color: 'bg-amber-100 text-amber-600' },
        { label: 'Total Properti', value: stats.total_properti, icon: Building, color: 'bg-purple-100 text-purple-600' },
        { label: 'Properti Tunggu Moderasi', value: stats.properti_menunggu_moderasi, icon: Building, color: 'bg-rose-100 text-rose-600' },
        { label: 'Total Kamar', value: stats.total_kamar, icon: Bed, color: 'bg-cyan-100 text-cyan-600' },
        { label: 'Total Transaksi', value: stats.total_transaksi, icon: CreditCard, color: 'bg-teal-100 text-teal-600' },
        { label: 'Total Pembayaran Lunas', value: formatRupiah(stats.total_pembayaran), icon: CreditCard, color: 'bg-green-100 text-green-600' },
        { label: 'Total Pengaduan', value: stats.total_pengaduan, icon: AlertTriangle, color: 'bg-orange-100 text-orange-600' },
      ]
    : [];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Dashboard Super Admin" />
        <main className="p-6 md:p-8 space-y-6">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {statCards.map((c) => {
                  const Icon = c.icon;
                  return (
                    <div key={c.label} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex items-center space-x-3.5">
                      <div className={`p-3 rounded-xl ${c.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-500 uppercase truncate">{c.label}</p>
                        <p className="text-lg font-bold text-slate-800 mt-0.5 truncate">{c.value}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link href="/super-admin/verifikasi" className="bg-white p-5 rounded-xl border border-slate-200 hover:border-blue-400 transition-all flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800">Antrean Verifikasi Admin</h3>
                    <p className="text-xs text-slate-500 mt-1">{stats?.admin_menunggu_verifikasi || 0} pendaftar menunggu tinjauan</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-blue-600" />
                </Link>
                <Link href="/super-admin/properti" className="bg-white p-5 rounded-xl border border-slate-200 hover:border-blue-400 transition-all flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800">Moderasi Properti</h3>
                    <p className="text-xs text-slate-500 mt-1">{stats?.properti_menunggu_moderasi || 0} properti menunggu persetujuan</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-blue-600" />
                </Link>
                <Link href="/super-admin/pengguna" className="bg-white p-5 rounded-xl border border-slate-200 hover:border-blue-400 transition-all flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800">Manajemen Pengguna</h3>
                    <p className="text-xs text-slate-500 mt-1">Kelola status aktif, suspend, dan ban</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-blue-600" />
                </Link>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-800">Aktivitas Platform Terbaru</h2>
                  <Link href="/super-admin/logs" className="text-xs font-semibold text-blue-600 hover:underline">
                    Lihat Semua Log
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase border-b border-slate-200">
                        <th className="py-3 px-5">Waktu</th>
                        <th className="py-3 px-5">Pengguna</th>
                        <th className="py-3 px-5">Aksi</th>
                        <th className="py-3 px-5">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats?.recent_logs?.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50">
                          <td className="py-3 px-5 text-xs text-slate-500 whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 px-5 font-medium text-slate-800">
                            {log.user ? `${log.user.full_name || log.user.username} (${log.user.role})` : 'System'}
                          </td>
                          <td className="py-3 px-5">
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs font-mono">{log.action}</span>
                          </td>
                          <td className="py-3 px-5 text-xs text-slate-600 max-w-xs truncate">{log.details || '-'}</td>
                        </tr>
                      ))}
                      {(!stats?.recent_logs || stats.recent_logs.length === 0) && (
                        <tr>
                          <td colSpan="4" className="py-8 text-center text-slate-400">Belum ada aktivitas tercatat</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
