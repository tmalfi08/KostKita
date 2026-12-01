'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/utils/api';
import { saveAuth } from '@/utils/auth';
import { Building2, AlertCircle, Upload, ArrowLeft } from 'lucide-react';

export default function RegisterAdminPage() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    business_name: '',
    address: '',
    identity_number: '',
  });
  const [identityDoc, setIdentityDoc] = useState(null);
  const [supportingDoc, setSupportingDoc] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password minimal 6 karakter!');
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('Konfirmasi password tidak cocok!');
      return;
    }

    const formData = new FormData();
    Object.entries(form).forEach(([k, v]) => formData.append(k, v));
    if (identityDoc) formData.append('identity_doc', identityDoc);
    if (supportingDoc) formData.append('supporting_doc', supportingDoc);

    setLoading(true);
    try {
      const res = await api.post('/auth/register/admin', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      saveAuth(res.data.token, res.data.user);
      router.push('/admin/verification');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mendaftar sebagai pemilik kos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
        <Link href="/login" className="inline-flex items-center text-xs font-medium text-slate-500 hover:text-blue-600 mb-4">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Kembali ke Login
        </Link>

        <div className="text-center mb-6">
          <div className="inline-flex bg-slate-900 text-white p-2.5 rounded-xl mb-2 shadow">
            <Building2 className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-800">Registrasi Pemilik Kos (Admin)</h1>
          <p className="text-xs text-slate-500 mt-1">
            Setelah mendaftar, akun Anda akan diverifikasi oleh Super Admin sebelum dapat memublikasikan kos.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2 text-red-700 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Usaha / Kos *</label>
              <input
                type="text"
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                placeholder="Contoh: Kost Melati Indah"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Telepon *</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Identitas (NIK/KTP) *</label>
              <input
                type="text"
                value={form.identity_number}
                onChange={(e) => setForm({ ...form, identity_number: e.target.value })}
                placeholder="16 digit NIK"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap *</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimal 6 karakter"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Konfirmasi Password *</label>
              <input
                type="password"
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-3 border border-dashed border-slate-300 rounded-lg bg-slate-50">
              <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 mb-1.5">
                <Upload className="w-4 h-4 text-blue-600" />
                <span>Dokumen Identitas (KTP/SIM, JPG/PNG/PDF)</span>
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setIdentityDoc(e.target.files?.[0] || null)}
                className="text-xs text-slate-600 w-full"
              />
            </div>
            <div className="p-3 border border-dashed border-slate-300 rounded-lg bg-slate-50">
              <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 mb-1.5">
                <Upload className="w-4 h-4 text-blue-600" />
                <span>Dokumen Kepemilikan / Pengelolaan Kos</span>
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setSupportingDoc(e.target.files?.[0] || null)}
                className="text-xs text-slate-600 w-full"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow transition-all text-sm disabled:opacity-50"
          >
            {loading ? 'Mengirim Permohonan...' : 'Daftar & Ajukan Verifikasi'}
          </button>
        </form>
      </div>
    </div>
  );
}
