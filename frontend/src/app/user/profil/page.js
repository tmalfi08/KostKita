'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken, saveAuth } from '@/utils/auth';

export default function UserProfilPage() {
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', address: '', identity_number: '' });
  const [message, setMessage] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    api.get('/auth/me').then((res) => {
      setForm({
        full_name: res.data.full_name || '',
        email: res.data.email || '',
        phone: res.data.phone || '',
        address: res.data.address || '',
        identity_number: res.data.identity_number || '',
      });
    });
  }, [router]);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    const res = await api.put('/auth/profile', form);
    saveAuth(getToken(), res.data.user);
    setMessage('Profil berhasil diperbarui!');
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Profil Saya" />
        <main className="p-6 md:p-8 max-w-2xl">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            {message && <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-700">{message}</div>}
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                <input type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input type="email" value={form.email} disabled className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-sm text-slate-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor HP / WhatsApp</label>
                <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Identitas (NIK/KTP)</label>
                <input type="text" value={form.identity_number} onChange={(e) => setForm({ ...form, identity_number: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat</label>
                <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
              <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">Simpan Perubahan</button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
