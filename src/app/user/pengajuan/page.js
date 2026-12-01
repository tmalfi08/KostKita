'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken, formatRupiah } from '@/utils/auth';

export default function UserPengajuanPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    fetchRequests();
  }, [router]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await api.get('/rentals/my-requests');
      setRequests(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Batalkan pengajuan sewa ini?')) return;
    try {
      await api.patch(`/rentals/requests/${id}/cancel`);
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal membatalkan pengajuan.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Pengajuan Sewa Saya" />
        <main className="p-6 md:p-8">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase border-b border-slate-200">
                      <th className="py-3.5 px-5">Properti & Kamar</th>
                      <th className="py-3.5 px-5">Tgl Masuk & Durasi</th>
                      <th className="py-3.5 px-5">Total</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requests.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-5">
                          <p className="font-bold text-slate-800">{r.property?.name || '-'}</p>
                          <p className="text-xs text-slate-500">Kamar {r.room?.nomor_kamar} • {r.property?.city}</p>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-600">
                          <p>{r.check_in_date}</p>
                          <p>{r.duration_months} Bulan</p>
                        </td>
                        <td className="py-3.5 px-5 font-bold text-blue-600">{formatRupiah(r.total_amount)}</td>
                        <td className="py-3.5 px-5">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            r.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' :
                            r.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                            'bg-red-100 text-red-700'
                          }`}>{r.status}</span>
                          {r.rejection_reason && <p className="text-[11px] text-red-600 mt-1">{r.rejection_reason}</p>}
                        </td>
                        <td className="py-3.5 px-5 text-center space-x-2">
                          {r.status === 'APPROVED' && (
                            <Link href="/user/tagihan" className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700">
                              Bayar Tagihan
                            </Link>
                          )}
                          {['PENDING', 'APPROVED'].includes(r.status) && !r.invoices?.some((i) => i.status === 'PAID') && (
                            <button onClick={() => handleCancel(r.id)} className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-100">
                              Batalkan
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {requests.length === 0 && (
                      <tr><td colSpan="5" className="py-8 text-center text-slate-400">Belum ada pengajuan sewa</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
