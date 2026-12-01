'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken, getStoredUser } from '@/utils/auth';

export default function SuperAdminLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user || user.role !== 'SUPER_ADMIN') {
      router.push('/login');
      return;
    }
    api.get('/super-admin/logs')
      .then((res) => setLogs(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Activity & Audit Logs" />
        <main className="p-6 md:p-8">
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
                      <th className="py-3 px-4">Waktu</th>
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Aksi</th>
                      <th className="py-3 px-4">Entitas</th>
                      <th className="py-3 px-4">Detail</th>
                      <th className="py-3 px-4">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {logs.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{new Date(l.createdAt).toLocaleString('id-ID')}</td>
                        <td className="py-3 px-4 font-semibold text-slate-800">{l.user ? `${l.user.full_name || l.user.username} (${l.user.role})` : 'System'}</td>
                        <td className="py-3 px-4"><span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-mono">{l.action}</span></td>
                        <td className="py-3 px-4 text-slate-600">{l.entity_type || '-'} #{l.entity_id || '-'}</td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{l.details || '-'}</td>
                        <td className="py-3 px-4 text-slate-400 font-mono">{l.ip_address || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
