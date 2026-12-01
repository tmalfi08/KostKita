'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import api from '@/utils/api';
import { getToken, formatRupiah } from '@/utils/auth';
import { CheckCircle, XCircle, Eye } from 'lucide-react';

export default function AdminPermintaanPage() {
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState('');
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
      const res = await api.get('/rentals/admin-requests');
      setRequests(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleDecide = async (decision) => {
    if (!selected) return;
    if (decision === 'REJECTED' && !reason.trim()) {
      alert('Alasan penolakan wajib diisi!');
      return;
    }
    try {
      await api.post(`/rentals/requests/${selected.id}/decide`, {
        decision,
        rejection_reason: reason,
      });
      setSelected(null);
      setReason('');
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal memproses permintaan.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Permintaan Sewa Masuk" />
        <main className="p-6 md:p-8">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase border-b border-slate-200">
                      <th className="py-3.5 px-5">Calon Penyewa</th>
                      <th className="py-3.5 px-5">Properti & Kamar</th>
                      <th className="py-3.5 px-5">Masuk & Durasi</th>
                      <th className="py-3.5 px-5">Nominal</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requests.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-5">
                          <p className="font-bold text-slate-800">{r.tenant?.full_name || '-'}</p>
                          <p className="text-xs text-slate-500">{r.tenant?.phone} • NIK: {r.identity_number || '-'}</p>
                        </td>
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-700">{r.property?.name}</p>
                          <p className="text-xs text-slate-500">Kamar {r.room?.nomor_kamar}</p>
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
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <button onClick={() => { setSelected(r); setReason(''); }} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold inline-flex items-center space-x-1 hover:bg-blue-100">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                    {requests.length === 0 && (
                      <tr><td colSpan="6" className="py-8 text-center text-slate-400">Belum ada permintaan sewa masuk</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Tinjau Permintaan Sewa">
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
              <p><strong>Calon Penyewa:</strong> {selected.tenant?.full_name} ({selected.tenant?.email})</p>
              <p><strong>No. HP:</strong> {selected.tenant?.phone} | <strong>NIK:</strong> {selected.identity_number}</p>
              <p><strong>Kamar:</strong> {selected.property?.name} — Kamar {selected.room?.nomor_kamar}</p>
              <p><strong>Check-in:</strong> {selected.check_in_date} ({selected.duration_months} Bulan)</p>
              <p><strong>Total Sewa:</strong> <span className="font-bold text-blue-600">{formatRupiah(selected.total_amount)}</span></p>
              {selected.notes && <p><strong>Catatan:</strong> {selected.notes}</p>}
            </div>

            {selected.status === 'PENDING' && (
              <>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alasan Penolakan (wajib jika ditolak)</label>
                  <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div className="flex justify-end space-x-2">
                  <button onClick={() => handleDecide('REJECTED')} className="px-3 py-2 bg-red-600 text-white rounded-lg font-semibold inline-flex items-center space-x-1">
                    <XCircle className="w-3.5 h-3.5" /><span>Tolak</span>
                  </button>
                  <button onClick={() => handleDecide('APPROVED')} className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold inline-flex items-center space-x-1">
                    <CheckCircle className="w-3.5 h-3.5" /><span>Setujui & Buat Tagihan</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
