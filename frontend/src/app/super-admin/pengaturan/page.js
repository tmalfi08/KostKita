'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken, getStoredUser } from '@/utils/auth';
import { Save } from 'lucide-react';

export default function SuperAdminSettingsPage() {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user || user.role !== 'SUPER_ADMIN') {
      router.push('/login');
      return;
    }
    fetchSettings();
  }, [router]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/super-admin/settings');
      setSettings(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (item) => {
    try {
      await api.put('/super-admin/settings', { key: item.key, value: item.value });
      alert(`Pengaturan "${item.key}" berhasil disimpan!`);
    } catch (err) {
      alert('Gagal menyimpan pengaturan.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Pengaturan Platform" />
        <main className="p-6 md:p-8 max-w-3xl">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              </div>
            ) : (
              settings.map((s, idx) => (
                <div key={s.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="text-sm font-bold text-slate-800">{s.key}</p>
                    <p className="text-xs text-slate-500">{s.description}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={s.value || ''}
                      onChange={(e) => {
                        const copy = [...settings];
                        copy[idx] = { ...s, value: e.target.value };
                        setSettings(copy);
                      }}
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm w-44"
                    />
                    <button
                      onClick={() => handleSave(s)}
                      className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1 hover:bg-blue-700"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
