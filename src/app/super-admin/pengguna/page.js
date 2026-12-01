'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import api from '@/utils/api';
import { getToken, getStoredUser } from '@/utils/auth';
import { Search, ShieldOff, ShieldCheck, Ban } from 'lucide-react';

export default function SuperAdminPenggunaPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user || user.role !== 'SUPER_ADMIN') {
      router.push('/login');
      return;
    }
    fetchUsers();
  }, [roleFilter, statusFilter, router]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/super-admin/users', {
        params: {
          ...(roleFilter ? { role: roleFilter } : {}),
          ...(statusFilter ? { account_status: statusFilter } : {}),
          ...(search ? { search } : {}),
        },
      });
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const changeStatus = async (userId, newStatus) => {
    if (!confirm(`Ubah status akun ini menjadi ${newStatus}?`)) return;
    try {
      await api.patch(`/super-admin/users/${userId}/status`, { account_status: newStatus });
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal mengubah status akun.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Manajemen Pengguna" />
        <main className="p-6 md:p-8 space-y-6">
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-2 items-center">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchUsers()}
                  placeholder="Cari nama atau email..."
                  className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button onClick={fetchUsers} className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">
                Cari
              </button>
            </div>

            <div className="flex gap-2">
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="">Semua Role</option>
                <option value="ADMIN">Admin (Pemilik)</option>
                <option value="USER">User (Pencari)</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="">Semua Status</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
                <option value="BANNED">BANNED</option>
              </select>
            </div>
          </div>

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
                      <th className="py-3.5 px-5">Pengguna</th>
                      <th className="py-3.5 px-5">Role</th>
                      <th className="py-3.5 px-5">Verifikasi</th>
                      <th className="py-3.5 px-5">Status Akun</th>
                      <th className="py-3.5 px-5 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-5">
                          <p className="font-bold text-slate-800">{u.full_name || u.username}</p>
                          <p className="text-xs text-slate-500">{u.email || u.username}</p>
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs font-semibold">{u.role}</span>
                        </td>
                        <td className="py-3.5 px-5 text-xs font-medium text-slate-600">{u.verification_status}</td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              u.account_status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-700'
                                : u.account_status === 'SUSPENDED'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {u.account_status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          {u.role !== 'SUPER_ADMIN' && (
                            <div className="flex items-center justify-center space-x-1.5">
                              {u.account_status !== 'ACTIVE' && (
                                <button
                                  onClick={() => changeStatus(u.id, 'ACTIVE')}
                                  className="p-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded text-xs"
                                  title="Aktifkan"
                                >
                                  <ShieldCheck className="w-4 h-4" />
                                </button>
                              )}
                              {u.account_status === 'ACTIVE' && (
                                <button
                                  onClick={() => changeStatus(u.id, 'SUSPENDED')}
                                  className="p-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded text-xs"
                                  title="Suspend"
                                >
                                  <ShieldOff className="w-4 h-4" />
                                </button>
                              )}
                              {u.account_status !== 'BANNED' && (
                                <button
                                  onClick={() => changeStatus(u.id, 'BANNED')}
                                  className="p-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded text-xs"
                                  title="Blokir (Ban)"
                                >
                                  <Ban className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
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
