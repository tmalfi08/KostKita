'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getStoredUser, saveAuth, getToken } from '@/utils/auth';
import { ShieldCheck, Clock, XCircle, CheckCircle, Upload, FileText, AlertCircle } from 'lucide-react';

export default function AdminVerificationPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [identityDoc, setIdentityDoc] = useState(null);
  const [supportingDoc, setSupportingDoc] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user) {
      router.push('/login');
      return;
    }
    if (user.role !== 'ADMIN') {
      router.push('/');
      return;
    }
    fetchStatus();
  }, [router]);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const res = await api.get('/verifications/my-status');
      setData(res.data);
      setBusinessName(res.data.business_name || '');
      setAddress(res.data.address || '');
      setIdentityNumber(res.data.identity_number || '');

      // Sync latest verification_status into localStorage user
      const meRes = await api.get('/auth/me');
      saveAuth(getToken(), meRes.data);
      if (meRes.data.verification_status === 'APPROVED') {
        router.push('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat status verifikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleResubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('business_name', businessName);
      fd.append('address', address);
      fd.append('identity_number', identityNumber);
      fd.append('notes', notes);
      if (identityDoc) fd.append('identity_doc', identityDoc);
      if (supportingDoc) fd.append('supporting_doc', supportingDoc);

      const res = await api.post('/verifications/resubmit', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage(res.data.message);
      fetchStatus();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mengirim ulang dokumen.');
    } finally {
      setSubmitting(false);
    }
  };

  const latestVerification = data?.verifications?.[0];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Status Verifikasi Pemilik Kos" />
        <main className="p-6 md:p-8 space-y-6 max-w-4xl">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
            </div>
          ) : (
            <>
              {/* Status Banner */}
              <div
                className={`p-6 rounded-xl border flex items-start space-x-4 ${
                  data?.verification_status === 'APPROVED'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : data?.verification_status === 'REJECTED'
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                {data?.verification_status === 'APPROVED' ? (
                  <CheckCircle className="w-8 h-8 flex-shrink-0" />
                ) : data?.verification_status === 'REJECTED' ? (
                  <XCircle className="w-8 h-8 flex-shrink-0" />
                ) : (
                  <Clock className="w-8 h-8 flex-shrink-0" />
                )}
                <div>
                  <h2 className="text-lg font-bold">
                    Status Verifikasi: {data?.verification_status}
                  </h2>
                  <p className="text-sm mt-1">
                    {data?.verification_status === 'PENDING_VERIFICATION'
                      ? 'Permohonan Anda sedang ditinjau oleh Super Admin. Anda belum dapat memublikasikan properti hingga disetujui.'
                      : data?.verification_status === 'REJECTED'
                      ? `Permohonan ditolak / perlu perbaikan. Alasan: ${latestVerification?.rejection_reason || '-'}`
                      : 'Akun Anda telah disetujui!'}
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>{error}</span>
                </div>
              )}
              {message && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{message}</span>
                </div>
              )}

              {/* Resubmit / Update Documents Form */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                <h3 className="text-base font-bold text-slate-800 mb-4">Lengkapi / Perbarui Dokumen Verifikasi</h3>
                <form onSubmit={handleResubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Usaha / Kos</label>
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Identitas (NIK/KTP)</label>
                      <input
                        type="text"
                        value={identityNumber}
                        onChange={(e) => setIdentityNumber(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap</label>
                    <textarea
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3 border border-dashed border-slate-300 rounded-lg bg-slate-50">
                      <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 mb-1">
                        <Upload className="w-4 h-4 text-blue-600" />
                        <span>Upload Ulang KTP / Identitas</span>
                      </label>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={(e) => setIdentityDoc(e.target.files?.[0] || null)}
                        className="text-xs w-full"
                      />
                    </div>
                    <div className="p-3 border border-dashed border-slate-300 rounded-lg bg-slate-50">
                      <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 mb-1">
                        <Upload className="w-4 h-4 text-blue-600" />
                        <span>Upload Ulang Dokumen Pendukung</span>
                      </label>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={(e) => setSupportingDoc(e.target.files?.[0] || null)}
                        className="text-xs w-full"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Tambahan</label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Contoh: Dokumen KTP sudah diperjelas"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm disabled:opacity-50"
                  >
                    {submitting ? 'Mengirim...' : 'Kirim Ulang Pengajuan Verifikasi'}
                  </button>
                </form>
              </div>

              {/* Uploaded Docs & History */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                <h3 className="text-base font-bold text-slate-800 mb-3">Dokumen Terunggah ({data?.documents?.length || 0})</h3>
                <div className="space-y-2">
                  {data?.documents?.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200 text-sm">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span className="font-semibold text-slate-700">{doc.document_type}</span>
                        <span className="text-slate-500 text-xs">({doc.original_name})</span>
                      </div>
                      <span className="text-xs text-slate-400">{new Date(doc.createdAt).toLocaleDateString('id-ID')}</span>
                    </div>
                  ))}
                  {(!data?.documents || data.documents.length === 0) && (
                    <p className="text-xs text-slate-400">Belum ada dokumen yang diunggah.</p>
                  )}
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
