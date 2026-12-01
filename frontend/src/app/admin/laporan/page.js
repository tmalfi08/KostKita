'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken, formatRupiah } from '@/utils/auth';
import { Download, Printer } from 'lucide-react';

export default function AdminLaporanPage() {
  const [report, setReport] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [replyText, setReplyText] = useState({});
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [router]);

  const fetchData = async () => {
    const [rRes, cRes] = await Promise.all([
      api.get('/support/admin-report'),
      api.get('/support/reports/admin'),
    ]);
    setReport(rRes.data);
    setComplaints(cRes.data);
  };

  const handleExportCsv = async () => {
    const res = await api.get('/support/admin-report/export', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'laporan-keuangan-kostkita.csv';
    a.click();
  };

  const handleRespondComplaint = async (id) => {
    await api.patch(`/support/reports/${id}/respond`, {
      status: 'RESOLVED',
      admin_response: replyText[id] || 'Sudah ditindaklanjuti.',
    });
    fetchData();
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Laporan Keuangan, Okupansi & Pengaduan" />
        <main className="p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="text-lg font-bold text-slate-800">Ringkasan Keuangan & Okupansi</h2>
            <div className="flex space-x-2">
              <button onClick={handleExportCsv} className="px-3.5 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1.5 hover:bg-emerald-700">
                <Download className="w-4 h-4" /><span>Export Excel (CSV)</span>
              </button>
              <button onClick={() => window.print()} className="px-3.5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1.5 hover:bg-blue-700">
                <Printer className="w-4 h-4" /><span>Cetak PDF</span>
              </button>
            </div>
          </div>

          {report && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500 uppercase font-semibold">Tingkat Okupansi</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">{report.occupancy_rate}%</p>
                <p className="text-xs text-slate-400">{report.occupied_rooms} / {report.total_rooms} kamar terisi</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500 uppercase font-semibold">Pendapatan Invoice Lunas</p>
                <p className="text-xl font-bold text-emerald-600 mt-1">{formatRupiah(report.paid_invoices_total)}</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500 uppercase font-semibold">Tunggakan / Belum Lunas</p>
                <p className="text-xl font-bold text-rose-600 mt-1">{formatRupiah(report.unpaid_invoices_total)}</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500 uppercase font-semibold">Pembayaran Manual UTS Lunas</p>
                <p className="text-xl font-bold text-teal-600 mt-1">{formatRupiah(report.uts_payments_lunas_total)}</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-800">Pengaduan Penghuni ({complaints.length})</h3>
            {complaints.map((c) => (
              <div key={c.id} className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <strong className="text-sm text-slate-800">{c.title} — {c.property?.name}</strong>
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-semibold">{c.status}</span>
                </div>
                <p className="text-slate-600">{c.description}</p>
                <p className="text-slate-400">Pelapor: {c.reporter?.full_name} ({c.reporter?.phone})</p>
                {c.status !== 'RESOLVED' && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={replyText[c.id] || ''}
                      onChange={(e) => setReplyText({ ...replyText, [c.id]: e.target.value })}
                      placeholder="Tulis tanggapan..."
                      className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg"
                    />
                    <button onClick={() => handleRespondComplaint(c.id)} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold">
                      Selesaikan
                    </button>
                  </div>
                )}
              </div>
            ))}
            {complaints.length === 0 && <p className="text-xs text-slate-400">Tidak ada pengaduan masuk.</p>}
          </div>
        </main>
      </div>
    </div>
  );
}
