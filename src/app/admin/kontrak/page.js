'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import api from '@/utils/api';
import { getToken, formatRupiah } from '@/utils/auth';
import { FileCheck2, Printer, XOctagon } from 'lucide-react';

export default function AdminKontrakPage() {
  const [contracts, setContracts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    fetchContracts();
  }, [router]);

  const fetchContracts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/rentals/admin-contracts');
      setContracts(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleTerminate = async (id) => {
    if (!confirm('Akhiri kontrak ini? Status kamar akan kembali Tersedia.')) return;
    await api.post(`/rentals/contracts/${id}/terminate`);
    fetchContracts();
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Kontrak Sewa Penghuni" />
        <main className="p-6 md:p-8">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase border-b border-slate-200">
                      <th className="py-3.5 px-5">No. Kontrak</th>
                      <th className="py-3.5 px-5">Penyewa</th>
                      <th className="py-3.5 px-5">Properti & Kamar</th>
                      <th className="py-3.5 px-5">Periode</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {contracts.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-5 font-mono text-xs font-bold">{c.contract_number}</td>
                        <td className="py-3.5 px-5">
                          <p className="font-bold text-slate-800">{c.tenant?.full_name}</p>
                          <p className="text-xs text-slate-500">{c.tenant?.phone}</p>
                        </td>
                        <td className="py-3.5 px-5 text-xs">
                          <p className="font-semibold">{c.property?.name}</p>
                          <p className="text-slate-500">Kamar {c.room?.nomor_kamar}</p>
                        </td>
                        <td className="py-3.5 px-5 text-xs">{c.start_date} s/d {c.end_date}</td>
                        <td className="py-3.5 px-5">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${c.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-center space-x-2">
                          <button onClick={() => setSelected(c)} className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded text-xs font-semibold inline-flex items-center space-x-1">
                            <FileCheck2 className="w-3.5 h-3.5" /><span>Preview</span>
                          </button>
                          {c.status === 'ACTIVE' && (
                            <button onClick={() => handleTerminate(c.id)} className="px-2.5 py-1 bg-red-50 text-red-600 rounded text-xs font-semibold inline-flex items-center space-x-1">
                              <XOctagon className="w-3.5 h-3.5" /><span>Akhiri</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {contracts.length === 0 && (
                      <tr><td colSpan="6" className="py-8 text-center text-slate-400">Belum ada kontrak sewa</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title={`Detail Kontrak ${selected?.contract_number || ''}`}>
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="p-4 border border-slate-300 rounded-lg space-y-2 bg-slate-50">
              <p><strong>Penyewa:</strong> {selected.tenant?.full_name} (NIK: {selected.tenant?.identity_number || '-'})</p>
              <p><strong>Properti & Kamar:</strong> {selected.property?.name} — Kamar {selected.room?.nomor_kamar}</p>
              <p><strong>Periode:</strong> {selected.start_date} s/d {selected.end_date} ({selected.duration_months} Bulan)</p>
              <p><strong>Total Nilai:</strong> {formatRupiah(selected.total_amount)}</p>
              <p><strong>Peraturan:</strong> {selected.rules_snapshot || '-'}</p>
            </div>
            <div className="flex justify-end">
              <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1">
                <Printer className="w-3.5 h-3.5" /><span>Cetak PDF</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
