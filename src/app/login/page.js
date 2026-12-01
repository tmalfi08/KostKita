'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/utils/api';
import { saveAuth, getRedirectPathByRole } from '@/utils/auth';
import { Building2, Lock, User as UserIcon, AlertCircle, Eye, EyeOff, ArrowLeft } from 'lucide-react';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password.trim()) {
      setError('Email/Username dan Password wajib diisi!');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/login', {
        identifier: identifier.trim(),
        password: password.trim(),
        remember_me: rememberMe,
      });

      const { token, user } = response.data;
      saveAuth(token, user);
      router.push(getRedirectPathByRole(user));
    } catch (err) {
      const msg = err.response?.data?.message || 'Gagal login. Pastikan server backend berjalan!';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
        <Link href="/" className="inline-flex items-center text-xs font-medium text-slate-500 hover:text-blue-600 mb-4">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Kembali ke Beranda
        </Link>

        {/* Brand Header */}
        <div className="text-center mb-7">
          <div className="inline-flex bg-blue-600 text-white p-3 rounded-xl mb-3 shadow-md">
            <Building2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Masuk ke KostKita</h1>
          <p className="text-sm text-slate-500 mt-1">Marketplace & Sistem Manajemen Kos Terpadu</p>
        </div>

        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-3 text-red-700 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email atau Username</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <UserIcon className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Masukkan email atau username"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-5 h-5" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center space-x-2 text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Ingat saya (7 hari)</span>
            </label>
            <Link href="/forgot-password" className="font-semibold text-blue-600 hover:underline">
              Lupa password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all text-sm flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <span>{loading ? 'Memproses...' : 'Login'}</span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-center">
          <p className="text-xs text-slate-500">Belum punya akun?</p>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/register/user"
              className="py-2 px-3 border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold transition-colors"
            >
              Daftar Pencari Kos
            </Link>
            <Link
              href="/register/admin"
              className="py-2 px-3 border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors"
            >
              Daftar Pemilik Kos
            </Link>
          </div>
          <p className="text-[11px] text-slate-400 pt-2">
            Demo UTS Admin: <span className="font-mono text-slate-600 font-semibold">admin</span> / <span className="font-mono text-slate-600 font-semibold">admin123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
