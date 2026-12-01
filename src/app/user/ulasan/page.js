'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken } from '@/utils/auth';
import { Star, AlertTriangle } from 'lucide-react';

export default function UserUlasanPage() {
  const [contracts, setContracts] = useState([]);
  const [reports, setReports] = useState([]);
  const [revForm, setRevForm] = useState({ property_id: '', rating: '5', comment: '' });
  const [repForm, setRepForm] = useState({ property_id: '', category: 'PROPERTY', title: '', description: '' });
  const [msg, setMsg] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [router]);

  const fetchData = async () => {
    const [cRes, rRes] = await Promise.all([
      api.get('/rentals/my-contracts').catch(() => ({ data: [] })),
      api.get('/support/reports/my').catch(() => ({ data: [] })),
    ]);
    setContracts(cRes.data);
    setReports(rRes.data);
    if (cRes.data.length > 0) {
      setRevForm((p) => ({ ...p, property_id: String(cRes.data[0].property_id) }));
      setRepForm((p) => ({ ...p, property_id: String(cRes.data[0].property_id) }));
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/support/reviews', revForm);
      setRevForm((p) => ({ ...p, comment: '' }));
      setMsg('Ulasan berhasil dikirim!');
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal mengirim ulasan.');
    }
  };

  const submitReport = async (e) => {
    e.preventDefault();
    try {
      await api.post('/support/reports', repForm);
      setRepForm((p) => ({ ...p, title: '', description: '' }));
      fetchData();
      alert('Pengaduan berhasil dikirim!');
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal mengirim pengaduan.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Ulasan & Pengaduan" />
        <main className="p-6 md:p-8 space-y-6">
          {msg && <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700">{msg}</div>}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-800 flex items-center space-x-2">
                <Star className="w-5 h-5 text-amber-500" /><span>Beri Ulasan Kos</span>
              </h2>
              <form onSubmit={submitReview} className="space-y-3 text-xs">
                <select value={revForm.property_id} onChange={(e) => setRevForm({ ...revForm, property_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" required>
                  <option value="">-- Pilih Properti yang Pernah Disewa --</option>
                  {contracts.map((c) => <option key={c.id} value={c.property_id}>{c.property?.name}</option>)}
                </select>
                <select value={revForm.rating} onChange={(e) => setRevForm({ ...revForm, rating: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>Rating {n} Bintang</option>)}
                </select>
                <textarea value={revForm.comment} onChange={(e) => setRevForm({ ...revForm, comment: e.target.value })} rows={3} placeholder="Tulis pengalaman Anda..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" required />
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">Kirim Ulasan</button>
              </form>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-800 flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-rose-500" /><span>Buat Pengaduan</span>
              </h2>
              <form onSubmit={submitReport} className="space-y-3 text-xs">
                <select value={repForm.property_id} onChange={(e) => setRepForm({ ...repForm, property_id: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" required>
                  <option value="">-- Pilih Properti --</option>
                  {contracts.map((c) => <option key={c.id} value={c.property_id}>{c.property?.name}</option>)}
                </select>
                <select value={repForm.category} onChange={(e) => setRepForm({ ...repForm, category: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                  <option value="PROPERTY">Masalah Properti / Fasilitas</option>
                  <option value="TRANSACTION">Masalah Transaksi / Pembayaran</option>
                </select>
                <input type="text" value={repForm.title} onChange={(e) => setRepForm({ ...repForm, title: e.target.value })} placeholder="Judul Pengaduan" className="w-full px-3 py-2 border border-slate-300 rounded-lg" required />
                <textarea value={repForm.description} onChange={(e) => setRepForm({ ...repForm, description: e.target.value })} rows={3} placeholder="Jelaskan detail masalah..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" required />
                <button type="submit" className="px-4 py-2 bg-rose-600 text-white rounded-lg font-semibold">Kirim Pengaduan</button>
              </form>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            <h3 className="text-base font-bold text-slate-800">Riwayat Pengaduan Saya</h3>
            {reports.map((r) => (
              <div key={r.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                <div className="flex justify-between">
                  <strong className="text-slate-800">{r.title} ({r.property?.name})</strong>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded font-semibold">{r.status}</span>
                </div>
                <p className="text-slate-600">{r.description}</p>
                {r.admin_response && <p className="text-emerald-700"><strong>Tanggapan Pemilik:</strong> {r.admin_response}</p>}
              </div>
            ))}
            {reports.length === 0 && <p className="text-xs text-slate-400">Belum ada pengaduan.</p>}
          </div>
        </main>
      </div>
    </div>
  );
}
