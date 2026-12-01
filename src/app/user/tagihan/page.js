'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import api from '@/utils/api';
import { getToken, formatRupiah } from '@/utils/auth';
import { CreditCard, Upload, QrCode, Landmark, CheckCircle } from 'lucide-react';

export default function UserTagihanPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingInv, setPayingInv] = useState(null);
  const [method, setMethod] = useState('MANUAL'); // MANUAL | GATEWAY_VA | GATEWAY_QRIS
  const [ownerBanks, setOwnerBanks] = useState([]);
  const [proofFile, setProofFile] = useState(null);
  const [gatewayInfo, setGatewayInfo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    fetchInvoices();
  }, [router]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const res = await api.get('/payments/my-invoices');
      setInvoices(res.data);
    } finally {
      setLoading(false);
    }
  };

  const openPayModal = async (inv) => {
    setPayingInv(inv);
    setMethod('MANUAL');
    setProofFile(null);
    setGatewayInfo(null);
    try {
      const bRes = await api.get(`/payments/owner-banks/${inv.owner_id}`);
      setOwnerBanks(bRes.data);
    } catch {
      setOwnerBanks([]);
    }
  };

  const handleManualPay = async (e) => {
    e.preventDefault();
    if (!proofFile) {
      alert('Silakan pilih file bukti transfer terlebih dahulu!');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('invoice_id', payingInv.id);
      fd.append('proof', proofFile);
      await api.post('/payments/manual', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      alert('Bukti transfer berhasil diunggah! Menunggu verifikasi pemilik kos.');
      setPayingInv(null);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal mengunggah bukti transfer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitiateGateway = async (channel) => {
    setSubmitting(true);
    try {
      const res = await api.post('/payments/gateway/initiate', {
        invoice_id: payingInv.id,
        channel,
      });
      setGatewayInfo(res.data.gateway);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal membuat transaksi gateway.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateSandbox = async (orderId) => {
    setSubmitting(true);
    try {
      await api.post(`/payments/gateway/sandbox-simulate/${orderId}`, { transaction_status: 'settlement' });
      alert('Pembayaran Sandbox berhasil dikonfirmasi! Kontrak Anda sekarang aktif.');
      setPayingInv(null);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal simulasi pembayaran.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Tagihan & Pembayaran" />
        <main className="p-6 md:p-8">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase border-b border-slate-200">
                      <th className="py-3.5 px-5">No. Invoice</th>
                      <th className="py-3.5 px-5">Properti & Periode</th>
                      <th className="py-3.5 px-5">Jatuh Tempo</th>
                      <th className="py-3.5 px-5">Nominal</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map((inv) => {
                      const lastRejected = inv.transactions?.find((t) => t.payment_status === 'REJECTED');
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-5 font-mono text-xs font-bold">{inv.invoice_number}</td>
                          <td className="py-3.5 px-5">
                            <p className="font-bold text-slate-800">{inv.property?.name}</p>
                            <p className="text-xs text-slate-500">{inv.period_label}</p>
                          </td>
                          <td className="py-3.5 px-5 text-xs text-slate-600">{inv.due_date}</td>
                          <td className="py-3.5 px-5 font-bold text-blue-600">{formatRupiah(inv.amount)}</td>
                          <td className="py-3.5 px-5">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' :
                              inv.status === 'PENDING_VERIFICATION' ? 'bg-amber-100 text-amber-700' :
                              'bg-rose-100 text-rose-700'
                            }`}>{inv.status}</span>
                            {lastRejected && inv.status === 'UNPAID' && (
                              <p className="text-[11px] text-red-600 mt-1">Ditolak: {lastRejected.rejection_reason}</p>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-center">
                            {inv.status === 'UNPAID' && (
                              <button
                                onClick={() => openPayModal(inv)}
                                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1 hover:bg-blue-700"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>Bayar</span>
                              </button>
                            )}
                            {inv.status === 'PAID' && (
                              <span className="text-xs text-emerald-600 font-semibold inline-flex items-center space-x-1">
                                <CheckCircle className="w-4 h-4" /><span>Lunas</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {invoices.length === 0 && (
                      <tr><td colSpan="6" className="py-8 text-center text-slate-400">Belum ada tagihan</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      <Modal isOpen={!!payingInv} onClose={() => setPayingInv(null)} title={`Pembayaran ${payingInv?.invoice_number || ''}`}>
        {payingInv && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex justify-between items-center">
              <span className="text-slate-700 font-medium">Total Tagihan:</span>
              <span className="text-lg font-extrabold text-blue-700">{formatRupiah(payingInv.amount)}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => { setMethod('MANUAL'); setGatewayInfo(null); }}
                className={`p-2.5 rounded-lg border text-center font-semibold ${method === 'MANUAL' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200'}`}
              >
                <Landmark className="w-4 h-4 mx-auto mb-1" />Transfer Manual
              </button>
              <button
                onClick={() => { setMethod('GATEWAY_VA'); handleInitiateGateway('VA'); }}
                className={`p-2.5 rounded-lg border text-center font-semibold ${method === 'GATEWAY_VA' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200'}`}
              >
                <CreditCard className="w-4 h-4 mx-auto mb-1" />Virtual Account
              </button>
              <button
                onClick={() => { setMethod('GATEWAY_QRIS'); handleInitiateGateway('QRIS'); }}
                className={`p-2.5 rounded-lg border text-center font-semibold ${method === 'GATEWAY_QRIS' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200'}`}
              >
                <QrCode className="w-4 h-4 mx-auto mb-1" />QRIS Sandbox
              </button>
            </div>

            {method === 'MANUAL' && (
              <form onSubmit={handleManualPay} className="space-y-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                  <p className="font-bold text-slate-700">Rekening Tujuan Pemilik Kos:</p>
                  {ownerBanks.map((b) => (
                    <p key={b.id} className="font-mono text-slate-800">
                      {b.bank_name}: <strong>{b.account_number}</strong> (a.n. {b.account_holder})
                    </p>
                  ))}
                  {ownerBanks.length === 0 && <p className="text-slate-400">Hubungi pemilik kos untuk nomor rekening.</p>}
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center space-x-1">
                    <Upload className="w-3.5 h-3.5" /><span>Upload Bukti Transfer (JPG/PNG/PDF) *</span>
                  </label>
                  <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setProofFile(e.target.files?.[0] || null)} required className="w-full" />
                </div>
                <button type="submit" disabled={submitting} className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700">
                  {submitting ? 'Mengunggah...' : 'Kirim Bukti Pembayaran'}
                </button>
              </form>
            )}

            {gatewayInfo && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <p className="font-bold text-slate-800">Midtrans Sandbox ({gatewayInfo.payment_type})</p>
                <p>Order ID: <span className="font-mono font-bold">{gatewayInfo.order_id}</span></p>
                {gatewayInfo.va_number && (
                  <p>Nomor Virtual Account: <span className="font-mono text-base font-bold text-blue-700">{gatewayInfo.va_number}</span></p>
                )}
                {gatewayInfo.qris_url && (
                  <p className="p-2 bg-white border rounded font-mono text-[11px] break-all">{gatewayInfo.qris_url}</p>
                )}
                <button
                  onClick={() => handleSimulateSandbox(gatewayInfo.order_id)}
                  disabled={submitting}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold"
                >
                  {submitting ? 'Memproses...' : 'Simulasikan Pembayaran Berhasil (Sandbox)'}
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
