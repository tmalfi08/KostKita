'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import api from '@/utils/api';
import { getToken, getStoredUser } from '@/utils/auth';
import { CheckCircle, XCircle, Eye, FileText, AlertCircle } from 'lucide-react';

export default function SuperAdminVerifikasiPage() {
  const [admins, setAdmins] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user || user.role !== 'SUPER_ADMIN') {
      router.push('/login');
      return;
    }
    fetchAdmins();
  }, [filterStatus, router]);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const res = await api.get('/super-admin/verifications', {
        params: filterStatus ? { status: filterStatus } : {},
      });
      setAdmins(res.data);
    } catch (err) {
      setError('Gagal memuat antrean verifikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (decision) => {
    if (!selected) return;
    if ((decision === 'REJECTED' || decision === 'REVISION_REQUESTED') && !reason.trim()) {
      alert('Alasan penolakan / catatan perbaikan wajib diisi!');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/super-admin/verifications/${selected.id}/decision`, {
        decision,
        rejection_reason: reason,
      });
      setSelected(null);
      setReason('');
      fetchAdmins();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal memproses keputusan.');
    } finally {
      setSubmitting(false);
    }
  };

  const openDocument = async (docId, originalName) => {
    try {
      const res = await api.get(`/verifications/documents/${docId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: res.headers['content-type'] }));
      window.open(url, '_blank');
    } catch (err) {
      alert(`Gagal membuka dokumen ${originalName}`);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Verifikasi Pemilik Kos (Admin)" />
        <main className="p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">Antrean Pendaftar Admin</h2>
              <p className="text-xs text-slate-500">Tinjau identitas, dokumen kepemilikan, dan setujui atau tolak pendaftaran.</p>
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Semua Status</option>
              <option value="PENDING_VERIFICATION">Menunggu Verifikasi</option>
              <option value="APPROVED">Disetujui</option>
              <option value="REJECTED">Ditolak / Revisi</option>
            </select>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center space-x-2">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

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
                      <th className="py-3.5 px-5">Pemilik</th>
                      <th className="py-3.5 px-5">Usaha Kos</th>
                      <th className="py-3.5 px-5">Kontak</th>
                      <th className="py-3.5 px-5">Status Verifikasi</th>
                      <th className="py-3.5 px-5 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {admins.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="py-4 px-5">
                          <p className="font-bold text-slate-800">{a.full_name || a.username}</p>
                          <p className="text-xs text-slate-500">NIK: {a.identity_number || '-'}</p>
                        </td>
                        <td className="py-4 px-5 font-medium text-slate-700">{a.business_name || '-'}</td>
                        <td className="py-4 px-5 text-xs text-slate-600">
                          <p>{a.email}</p>
                          <p>{a.phone}</p>
                        </td>
                        <td className="py-4 px-5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              a.verification_status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-700'
                                : a.verification_status === 'REJECTED'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {a.verification_status}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-center">
                          <button
                            onClick={() => { setSelected(a); setReason(''); }}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Tinjau</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                    {admins.length === 0 && (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-slate-400">Tidak ada data pendaftar Admin</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Detail Verifikasi Pemilik Kos">
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
              <div><span className="text-slate-500">Nama:</span> <strong className="block text-slate-800">{selected.full_name}</strong></div>
              <div><span className="text-slate-500">Usaha Kos:</span> <strong className="block text-slate-800">{selected.business_name || '-'}</strong></div>
              <div><span className="text-slate-500">Email:</span> <strong className="block text-slate-800">{selected.email}</strong></div>
              <div><span className="text-slate-500">Telepon:</span> <strong className="block text-slate-800">{selected.phone}</strong></div>
              <div><span className="text-slate-500">NIK:</span> <strong className="block text-slate-800">{selected.identity_number || '-'}</strong></div>
              <div><span className="text-slate-500">Alamat:</span> <strong className="block text-slate-800">{selected.address || '-'}</strong></div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-700 mb-2">Dokumen Pendukung ({selected.documents?.length || 0})</h4>
              <div className="space-y-2">
                {selected.documents?.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded border border-slate-200 text-xs">
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      <span>{doc.document_type}: {doc.original_name}</span>
                    </div>
                    <button
                      onClick={() => openDocument(doc.id, doc.original_name)}
                      className="text-blue-600 font-semibold hover:underline"
                    >
                      Buka File
                    </button>
                  </div>
                ))}
                {(!selected.documents || selected.documents.length === 0) && (
                  <p className="text-xs text-slate-400">Belum ada dokumen diunggah.</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alasan Penolakan / Catatan Perbaikan (wajib jika ditolak)</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                placeholder="Contoh: Foto KTP buram, mohon unggah ulang"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2 justify-end">
              <button
                onClick={() => handleDecision('REVISION_REQUESTED')}
                disabled={submitting}
                className="px-3 py-2 bg-amber-100 text-amber-800 hover:bg-amber-200 rounded-lg text-xs font-semibold"
              >
                Minta Perbaikan
              </button>
              <button
                onClick={() => handleDecision('REJECTED')}
                disabled={submitting}
                className="px-3 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-xs font-semibold inline-flex items-center space-x-1"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Tolak</span>
              </button>
              <button
                onClick={() => handleDecision('APPROVED')}
                disabled={submitting}
                className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg text-xs font-semibold inline-flex items-center space-x-1"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Setujui Admin</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
