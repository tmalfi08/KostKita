'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken, getStoredUser } from '@/utils/auth';

export default function SuperAdminPengaduanPage() {
  const [reports, setReports] = useState([]);
  const [notes, setNotes] = useState({});
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user || user.role !== 'SUPER_ADMIN') {
      router.push('/login');
      return;
    }
    fetchReports();
  }, [router]);

  const fetchReports = async () => {
    const res = await api.get('/support/reports/all');
    setReports(res.data);
  };

  const handleModerate = async (id, status) => {
    await api.patch(`/support/reports/${id}/respond`, {
      status,
      super_admin_notes: notes[id] || '',
    });
    fetchReports();
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Pengawasan & Eskalasi Pengaduan" />
        <main className="p-6 md:p-8 space-y-4">
          {reports.map((r) => (
            <div key={r.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm text-slate-800">{r.title} ({r.category})</h3>
                <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full font-semibold">{r.status}</span>
              </div>
              <p className="text-slate-600">{r.description}</p>
              <p className="text-slate-400">Properti: {r.property?.name} | Pelapor: {r.reporter?.full_name}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <input
                  type="text"
                  value={notes[r.id] || ''}
                  onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                  placeholder="Catatan Super Admin..."
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg"
                />
                <button onClick={() => handleModerate(r.id, 'ESCALATED')} className="px-3 py-1.5 bg-amber-500 text-white rounded-lg font-semibold">Eskalasi</button>
                <button onClick={() => handleModerate(r.id, 'RESOLVED')} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold">Selesaikan</button>
              </div>
            </div>
          ))}
          {reports.length === 0 && (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-sm">Belum ada laporan pengaduan.</div>
          )}
        </main>
      </div>
    </div>
  );
}
