'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import api from '@/utils/api';
import { getToken, formatRupiah } from '@/utils/auth';
import { CheckCircle, XCircle, Eye, Plus, Trash2, Landmark } from 'lucide-react';

export default function AdminTagihanPage() {
  const [invoices, setInvoices] = useState([]);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifyTx, setVerifyTx] = useState(null);
  const [reason, setReason] = useState('');
  const [newBank, setNewBank] = useState({ bank_name: '', account_number: '', account_holder: '' });
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [router]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [invRes, bankRes] = await Promise.all([
        api.get('/payments/admin-invoices'),
        api.get('/payments/bank-accounts'),
      ]);
      setInvoices(invRes.data);
      setBanks(bankRes.data);
    } finally {
      setLoading(false);
    }
  };

  const handleAddBank = async (e) => {
    e.preventDefault();
    await api.post('/payments/bank-accounts', newBank);
    setNewBank({ bank_name: '', account_number: '', account_holder: '' });
    fetchData();
  };

  const handleDeleteBank = async (id) => {
    await api.delete(`/payments/bank-accounts/${id}`);
    fetchData();
  };

  const openProof = async (proofId) => {
    try {
      const res = await api.get(`/payments/proofs/${proofId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: res.headers['content-type'] }));
      window.open(url, '_blank');
    } catch {
      alert('Gagal membuka bukti transfer.');
    }
  };

  const handleVerify = async (decision) => {
    if (!verifyTx) return;
    if (decision === 'REJECTED' && !reason.trim()) {
      alert('Alasan penolakan wajib diisi!');
      return;
    }
    try {
      await api.post(`/payments/manual/${verifyTx.id}/verify`, {
        decision,
        rejection_reason: reason,
      });
      setVerifyTx(null);
      setReason('');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal memverifikasi pembayaran.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Tagihan, Verifikasi & Rekening" />
        <main className="p-6 md:p-8 space-y-6">
          {/* Bank Accounts Section */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center space-x-2">
              <Landmark className="w-5 h-5 text-blue-600" />
              <span>Rekening Bank Penerimaan Pembayaran Manual</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {banks.map((b) => (
                <div key={b.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{b.bank_name} — {b.account_number}</p>
                    <p className="text-slate-500">a.n. {b.account_holder}</p>
                  </div>
                  <button onClick={() => handleDeleteBank(b.id)} className="text-red-600 hover:bg-red-50 p-1 rounded">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddBank} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
              <input type="text" value={newBank.bank_name} onChange={(e) => setNewBank({ ...newBank, bank_name: e.target.value })} placeholder="Nama Bank (BCA/BRI)" className="px-3 py-2 border border-slate-300 rounded-lg text-xs" required />
              <input type="text" value={newBank.account_number} onChange={(e) => setNewBank({ ...newBank, account_number: e.target.value })} placeholder="Nomor Rekening" className="px-3 py-2 border border-slate-300 rounded-lg text-xs" required />
              <input type="text" value={newBank.account_holder} onChange={(e) => setNewBank({ ...newBank, account_holder: e.target.value })} placeholder="Atas Nama" className="px-3 py-2 border border-slate-300 rounded-lg text-xs" required />
              <button type="submit" className="px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold inline-flex items-center justify-center space-x-1">
                <Plus className="w-3.5 h-3.5" /><span>Tambah Rekening</span>
              </button>
            </form>
          </div>

          {/* Invoices Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-base font-bold text-slate-800">Daftar Tagihan & Verifikasi Pembayaran</h2>
            </div>
            {loading ? (
              <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase border-b border-slate-200">
                      <th className="py-3.5 px-5">Invoice</th>
                      <th className="py-3.5 px-5">Penyewa</th>
                      <th className="py-3.5 px-5">Nominal</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map((inv) => {
                      const pendingTx = inv.transactions?.find((t) => t.payment_status === 'PENDING_VERIFICATION');
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-5">
                            <p className="font-mono text-xs font-bold">{inv.invoice_number}</p>
                            <p className="text-xs text-slate-500">{inv.property?.name}</p>
                          </td>
                          <td className="py-3.5 px-5">
                            <p className="font-bold text-slate-800">{inv.tenant?.full_name}</p>
                            <p className="text-xs text-slate-500">{inv.tenant?.phone}</p>
                          </td>
                          <td className="py-3.5 px-5 font-bold text-blue-600">{formatRupiah(inv.amount)}</td>
                          <td className="py-3.5 px-5">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' :
                              inv.status === 'PENDING_VERIFICATION' ? 'bg-amber-100 text-amber-700' :
                              'bg-rose-100 text-rose-700'
                            }`}>{inv.status}</span>
                          </td>
                          <td className="py-3.5 px-5 text-center">
                            {pendingTx && (
                              <button
                                onClick={() => { setVerifyTx(pendingTx); setReason(''); }}
                                className="px-3 py-1.5 bg-amber-500 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1 hover:bg-amber-600"
                              >
                                <Eye className="w-3.5 h-3.5" /><span>Verifikasi Bukti</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {invoices.length === 0 && (
                      <tr><td colSpan="5" className="py-8 text-center text-slate-400">Belum ada tagihan sewa</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      <Modal isOpen={!!verifyTx} onClose={() => setVerifyTx(null)} title="Verifikasi Pembayaran Manual">
        {verifyTx && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
              <p><strong>Referensi:</strong> {verifyTx.payment_reference}</p>
              <p><strong>Nominal:</strong> <span className="font-bold text-blue-600">{formatRupiah(verifyTx.amount)}</span></p>
              {verifyTx.proofs?.map((pr) => (
                <button key={pr.id} onClick={() => openProof(pr.id)} className="mt-2 inline-block text-blue-600 font-semibold hover:underline">
                  Buka File Bukti Transfer ({pr.original_name}) →
                </button>
              ))}
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Alasan Penolakan (wajib jika ditolak)</label>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div className="flex justify-end space-x-2">
              <button onClick={() => handleVerify('REJECTED')} className="px-3 py-2 bg-red-600 text-white rounded-lg font-semibold inline-flex items-center space-x-1">
                <XCircle className="w-3.5 h-3.5" /><span>Tolak</span>
              </button>
              <button onClick={() => handleVerify('APPROVED')} className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold inline-flex items-center space-x-1">
                <CheckCircle className="w-3.5 h-3.5" /><span>Setujui & Terbitkan Kontrak</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
