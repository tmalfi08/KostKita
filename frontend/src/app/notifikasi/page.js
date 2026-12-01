'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken } from '@/utils/auth';
import { Bell, CheckCheck } from 'lucide-react';

export default function NotifikasiPage() {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    fetchNotifs();
  }, [router]);

  const fetchNotifs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/support/notifications');
      setNotifs(res.data);
    } finally {
      setLoading(false);
    }
  };

  const markRead = async (id) => {
    await api.patch(`/support/notifications/${id}/read`);
    fetchNotifs();
  };

  const markAll = async () => {
    await api.patch('/support/notifications/read-all');
    fetchNotifs();
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Pusat Notifikasi" />
        <main className="p-6 md:p-8 max-w-4xl space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-slate-600">{notifs.filter((n) => !n.is_read).length} belum dibaca</p>
            <button onClick={markAll} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold inline-flex items-center space-x-1 hover:bg-blue-100">
              <CheckCheck className="w-4 h-4" /><span>Tandai Semua Dibaca</span>
            </button>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
            ) : notifs.length === 0 ? (
              <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-sm">Belum ada notifikasi.</div>
            ) : (
              notifs.map((n) => (
                <div key={n.id} className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${n.is_read ? 'bg-white border-slate-200' : 'bg-blue-50 border-blue-200'}`}>
                  <div className="flex items-start space-x-3">
                    <Bell className={`w-5 h-5 mt-0.5 ${n.is_read ? 'text-slate-400' : 'text-blue-600'}`} />
                    <div>
                      <h3 className="font-bold text-sm text-slate-800">{n.title}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString('id-ID')}</p>
                      {n.link && <Link href={n.link} className="text-xs font-semibold text-blue-600 hover:underline mt-1 inline-block">Buka Halaman →</Link>}
                    </div>
                  </div>
                  {!n.is_read && (
                    <button onClick={() => markRead(n.id)} className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap">
                      Tandai Dibaca
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
