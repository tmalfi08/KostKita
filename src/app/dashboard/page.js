'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getStoredUser, getRedirectPathByRole } from '@/utils/auth';
import { Bed, CheckCircle, DoorClosed, Users, DollarSign, AlertCircle, Building, Receipt, Clock } from 'lucide-react';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    total_properti: 0,
    total_kamar: 0,
    kamar_tersedia: 0,
    kamar_dipesan: 0,
    kamar_terisi: 0,
    kamar_maintenance: 0,
    total_penghuni: 0,
    tagihan_belum_lunas: 0,
    pembayaran_bulan_ini: 0,
    recent_pembayaran: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = getStoredUser();
    if (!token || !user) {
      router.push('/login');
      return;
    }
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      router.push(getRedirectPathByRole(user));
      return;
    }
    if (user.role === 'ADMIN' && user.verification_status !== 'APPROVED') {
      router.push('/admin/verification');
      return;
    }

    fetchDashboardData();
  }, [router]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard');
      setStats(res.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        const msg = err.response?.data?.verification_status;
        if (msg && msg !== 'APPROVED') {
          router.push('/admin/verification');
          return;
        }
        localStorage.removeItem('token');
        router.push('/login');
      } else {
        setError('Gagal memuat data dashboard. Pastikan backend server berjalan!');
      }
    } finally {
      setLoading(false);
    }
  };

  const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(number || 0);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Dashboard Pemilik Kos" />

        <main className="p-6 md:p-8 flex-1 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-3 text-red-700 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
            </div>
          ) : (
            <>
              {/* Summary Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center space-x-4">
                  <div className="bg-indigo-100 text-indigo-600 p-3 rounded-xl">
                    <Building className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Total Properti</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-0.5">{stats.total_properti}</h3>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center space-x-4">
                  <div className="bg-blue-100 text-blue-600 p-3 rounded-xl">
                    <Bed className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Total Kamar</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-0.5">{stats.total_kamar}</h3>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center space-x-4">
                  <div className="bg-emerald-100 text-emerald-600 p-3 rounded-xl">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Kamar Tersedia</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-0.5">{stats.kamar_tersedia}</h3>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center space-x-4">
                  <div className="bg-amber-100 text-amber-600 p-3 rounded-xl">
                    <DoorClosed className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Kamar Terisi</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-0.5">{stats.kamar_terisi}</h3>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center space-x-4">
                  <div className="bg-cyan-100 text-cyan-600 p-3 rounded-xl">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Kamar Dipesan</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-0.5">{stats.kamar_dipesan || 0}</h3>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center space-x-4">
                  <div className="bg-purple-100 text-purple-600 p-3 rounded-xl">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Penghuni Aktif</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-0.5">{stats.total_penghuni}</h3>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center space-x-4">
                  <div className="bg-rose-100 text-rose-600 p-3 rounded-xl">
                    <Receipt className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Belum Lunas</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-0.5">{stats.tagihan_belum_lunas || 0}</h3>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200 flex items-center space-x-4">
                  <div className="bg-teal-100 text-teal-600 p-3 rounded-xl">
                    <DollarSign className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase">Total Lunas</p>
                    <h3 className="text-lg font-bold text-slate-800 mt-0.5">{formatRupiah(stats.pembayaran_bulan_ini)}</h3>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap gap-3">
                <Link href="/admin/properti" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700">
                  Kelola Properti
                </Link>
                <Link href="/admin/permintaan" className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-100">
                  Permintaan Sewa
                </Link>
                <Link href="/admin/tagihan" className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-100">
                  Tagihan & Verifikasi Bayar
                </Link>
              </div>

              {/* Table Pembayaran Terbaru */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-800">Pembayaran Terbaru</h2>
                  <span className="text-xs font-medium text-slate-500 bg-slate-200 px-2.5 py-1 rounded-full">5 Data Terakhir</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
                        <th className="py-3.5 px-6">Penghuni</th>
                        <th className="py-3.5 px-6">Kamar</th>
                        <th className="py-3.5 px-6">Bulan</th>
                        <th className="py-3.5 px-6">Jumlah</th>
                        <th className="py-3.5 px-6">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {stats.recent_pembayaran && stats.recent_pembayaran.length > 0 ? (
                        stats.recent_pembayaran.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-4 px-6 font-semibold text-slate-800">
                              {item.penghuni ? item.penghuni.nama : '-'}
                            </td>
                            <td className="py-4 px-6 text-slate-600">
                              {item.penghuni && item.penghuni.kamar ? item.penghuni.kamar.nomor_kamar : '-'}
                            </td>
                            <td className="py-4 px-6 text-slate-600">{item.bulan}</td>
                            <td className="py-4 px-6 font-medium text-slate-700">{formatRupiah(item.jumlah)}</td>
                            <td className="py-4 px-6">
                              <span
                                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                                  item.status === 'Lunas'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-amber-100 text-amber-700'
                                }`}
                              >
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="5" className="py-8 text-center text-slate-400 font-medium">
                            Belum ada data pembayaran terbaru
                          </td>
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
