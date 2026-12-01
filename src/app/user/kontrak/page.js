'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import api from '@/utils/api';
import { getToken, formatRupiah } from '@/utils/auth';
import { FileCheck2, Printer } from 'lucide-react';

export default function UserKontrakPage() {
  const [contracts, setContracts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    api.get('/rentals/my-contracts')
      .then((res) => setContracts(res.data))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Kontrak Sewa Saya" />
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
                      <th className="py-3.5 px-5">Properti & Kamar</th>
                      <th className="py-3.5 px-5">Periode</th>
                      <th className="py-3.5 px-5">Nilai Sewa</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {contracts.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-5 font-mono text-xs font-bold text-slate-800">{c.contract_number}</td>
                        <td className="py-3.5 px-5">
                          <p className="font-bold text-slate-800">{c.property?.name}</p>
                          <p className="text-xs text-slate-500">Kamar {c.room?.nomor_kamar}</p>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-600">{c.start_date} s/d {c.end_date} ({c.duration_months} bln)</td>
                        <td className="py-3.5 px-5 font-bold text-blue-600">{formatRupiah(c.total_amount)}</td>
                        <td className="py-3.5 px-5">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${c.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <button onClick={() => setSelected(c)} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold inline-flex items-center space-x-1 hover:bg-blue-100">
                            <FileCheck2 className="w-3.5 h-3.5" />
                            <span>Lihat / Cetak PDF</span>
                          </button>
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

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title={`Kontrak Digital ${selected?.contract_number || ''}`}>
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="p-4 border border-slate-300 rounded-lg space-y-2 bg-slate-50">
              <h3 className="text-center font-bold text-sm text-slate-900">SURAT PERJANJIAN SEWA KAMAR KOS</h3>
              <p className="text-center font-mono text-slate-500">{selected.contract_number}</p>
              <hr className="border-slate-200" />
              <p><strong>Properti:</strong> {selected.property?.name} ({selected.property?.address}, {selected.property?.city})</p>
              <p><strong>Nomor Kamar:</strong> {selected.room?.nomor_kamar}</p>
              <p><strong>Pemilik Kos:</strong> {selected.owner?.full_name || selected.owner?.business_name} ({selected.owner?.phone || '-'})</p>
              <p><strong>Periode Sewa:</strong> {selected.start_date} s/d {selected.end_date} ({selected.duration_months} Bulan)</p>
              <p><strong>Biaya Bulanan:</strong> {formatRupiah(selected.monthly_price)} | <strong>Total:</strong> {formatRupiah(selected.total_amount)}</p>
              <p><strong>Peraturan Kos:</strong> {selected.rules_snapshot || 'Sesuai peraturan properti.'}</p>
            </div>
            <div className="flex justify-end space-x-2">
              <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1">
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak / Simpan PDF</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
