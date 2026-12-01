'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import api from '@/utils/api';
import { getToken, getStoredUser, formatRupiah } from '@/utils/auth';
import { CheckCircle, XCircle, PauseCircle, Eye } from 'lucide-react';

export default function SuperAdminPropertiPage() {
  const [properties, setProperties] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user || user.role !== 'SUPER_ADMIN') {
      router.push('/login');
      return;
    }
    fetchProperties();
  }, [statusFilter, router]);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const res = await api.get('/super-admin/properties', {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setProperties(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (status) => {
    if (!selected) return;
    if ((status === 'REJECTED' || status === 'SUSPENDED') && !reason.trim()) {
      alert('Alasan penolakan / penangguhan wajib diisi!');
      return;
    }
    try {
      await api.patch(`/super-admin/properties/${selected.id}/moderate`, {
        status,
        rejection_reason: reason,
      });
      setSelected(null);
      setReason('');
      fetchProperties();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal memoderasi properti.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Monitoring & Moderasi Properti" />
        <main className="p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-800">Daftar Seluruh Properti Kos</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Semua Status</option>
              <option value="PENDING_REVIEW">PENDING_REVIEW</option>
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="DRAFT">DRAFT</option>
            </select>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex justify-center py-16">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase border-b border-slate-200">
                      <th className="py-3.5 px-5">Nama Kos</th>
                      <th className="py-3.5 px-5">Pemilik</th>
                      <th className="py-3.5 px-5">Kota</th>
                      <th className="py-3.5 px-5">Kamar</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-center">Moderasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {properties.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-5">
                          <p className="font-bold text-slate-800">{p.name}</p>
                          <p className="text-xs text-slate-500">Mulai {formatRupiah(p.starting_price)} / bln</p>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-700">{p.owner?.full_name || p.owner?.business_name || '-'}</td>
                        <td className="py-3.5 px-5 text-slate-600">{p.city}</td>
                        <td className="py-3.5 px-5 text-slate-600">{p.rooms?.length || 0} kamar</td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              p.status === 'PUBLISHED'
                                ? 'bg-emerald-100 text-emerald-700'
                                : p.status === 'PENDING_REVIEW'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <button
                            onClick={() => { setSelected(p); setReason(p.rejection_reason || ''); }}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Moderasi</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                    {properties.length === 0 && (
                      <tr>
                        <td colSpan="6" className="py-8 text-center text-slate-400">Belum ada properti</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Moderasi Publikasi Properti">
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1 text-xs">
              <p className="font-bold text-slate-800 text-sm">{selected.name}</p>
              <p className="text-slate-600">{selected.address}, {selected.city}</p>
              <p className="text-slate-600">Tipe: {selected.property_type} ({selected.gender_type})</p>
              <p className="text-slate-500 mt-1">{selected.description}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alasan Penolakan / Penangguhan</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                placeholder="Isi jika menolak atau menangguhkan properti"
              />
            </div>

            <div className="flex flex-wrap gap-2 justify-end">
              <button
                onClick={() => handleModerate('SUSPENDED')}
                className="px-3 py-2 bg-amber-100 text-amber-800 hover:bg-amber-200 rounded-lg text-xs font-semibold inline-flex items-center space-x-1"
              >
                <PauseCircle className="w-3.5 h-3.5" />
                <span>Tangguhkan</span>
              </button>
              <button
                onClick={() => handleModerate('REJECTED')}
                className="px-3 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-semibold inline-flex items-center space-x-1"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Tolak</span>
              </button>
              <button
                onClick={() => handleModerate('PUBLISHED')}
                className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg text-xs font-semibold inline-flex items-center space-x-1"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Setujui Publikasi</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
