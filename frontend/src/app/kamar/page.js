'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import api from '@/utils/api';
import { Plus, Edit, Trash2, AlertCircle, Bed, Search } from 'lucide-react';

export default function KamarPage() {
  const [kamarList, setKamarList] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter & Search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formError, setFormError] = useState('');

  // Form Fields
  const [propertyId, setPropertyId] = useState('');
  const [nomorKamar, setNomorKamar] = useState('');
  const [lantai, setLantai] = useState('1');
  const [luasKamar, setLuasKamar] = useState('');
  const [hargaBulanan, setHargaBulanan] = useState('');
  const [hargaTahunan, setHargaTahunan] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [status, setStatus] = useState('Tersedia');

  const router = useRouter();

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [router, statusFilter, sortBy]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [kRes, pRes] = await Promise.all([
        api.get('/kamar', {
          params: {
            ...(search ? { search } : {}),
            ...(statusFilter ? { status: statusFilter } : {}),
            ...(sortBy ? { sort: sortBy } : {}),
          },
        }),
        api.get('/properties/my').catch(() => ({ data: [] })),
      ]);
      setKamarList(kRes.data);
      setProperties(pRes.data);
    } catch (err) {
      console.error('Error fetching kamar:', err);
      setError('Gagal memuat data kamar dari server.');
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setIsEditMode(false);
    setCurrentId(null);
    setPropertyId(properties.length > 0 ? String(properties[0].id) : '');
    setNomorKamar('');
    setLantai('1');
    setLuasKamar('');
    setHargaBulanan('');
    setHargaTahunan('');
    setKeterangan('');
    setStatus('Tersedia');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setIsEditMode(true);
    setCurrentId(item.id);
    setPropertyId(item.property_id ? String(item.property_id) : '');
    setNomorKamar(item.nomor_kamar);
    setLantai(String(item.lantai));
    setLuasKamar(item.luas_kamar || '');
    setHargaBulanan(String(item.harga_bulanan));
    setHargaTahunan(item.harga_tahunan ? String(item.harga_tahunan) : '');
    setKeterangan(item.keterangan || '');
    setStatus(item.status);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!nomorKamar.trim()) return setFormError('Nomor kamar wajib diisi!');
    if (lantai === '' || isNaN(lantai)) return setFormError('Lantai harus berupa angka!');
    if (!hargaBulanan || isNaN(hargaBulanan)) return setFormError('Harga bulanan harus berupa angka!');

    const payload = {
      ...(propertyId ? { property_id: parseInt(propertyId, 10) } : {}),
      nomor_kamar: nomorKamar.trim(),
      lantai: parseInt(lantai, 10),
      luas_kamar: luasKamar.trim() || null,
      harga_bulanan: parseInt(hargaBulanan, 10),
      harga_tahunan: hargaTahunan ? parseInt(hargaTahunan, 10) : null,
      keterangan: keterangan.trim() || null,
      status,
    };

    try {
      if (isEditMode) {
        await api.put(`/kamar/${currentId}`, payload);
      } else {
        await api.post('/kamar', payload);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Gagal menyimpan data kamar.');
    }
  };

  const handleDelete = async (id, nomor) => {
    if (confirm(`Apakah Anda yakin ingin menghapus kamar ${nomor}?`)) {
      try {
        await api.delete(`/kamar/${id}`);
        fetchData();
      } catch (err) {
        alert(err.response?.data?.message || 'Gagal menghapus kamar.');
      }
    }
  };

  const formatRupiah = (number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(number || 0);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Kelola Data Kamar" />

        <main className="p-6 md:p-8 flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-800">Daftar Kamar Kost</h2>
              <p className="text-sm text-slate-500">Kelola nomor, properti, lantai, harga, luas, dan status kamar.</p>
            </div>
            <button
              onClick={openAddModal}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center space-x-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kamar</span>
            </button>
          </div>

          {/* Search, Filter & Sort Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3 items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchData()}
                  placeholder="Cari nomor kamar..."
                  className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button onClick={fetchData} className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">
                Cari
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                <option value="">Semua Status</option>
                <option value="Tersedia">Tersedia</option>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="RESERVED">RESERVED</option>
                <option value="Terisi">Terisi</option>
                <option value="OCCUPIED">OCCUPIED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                <option value="">Urutan Default</option>
                <option value="price_asc">Harga Termurah</option>
                <option value="price_desc">Harga Tertinggi</option>
                <option value="newest">Terbaru</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-3 text-red-700 text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
                      <th className="py-3.5 px-5">No</th>
                      <th className="py-3.5 px-5">Kamar</th>
                      <th className="py-3.5 px-5">Properti</th>
                      <th className="py-3.5 px-5">Lantai / Luas</th>
                      <th className="py-3.5 px-5">Harga Bulanan</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {kamarList.length > 0 ? (
                      kamarList.map((item, index) => (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-4 px-5 text-slate-500 font-medium">{index + 1}</td>
                          <td className="py-4 px-5 font-bold text-slate-800 flex items-center space-x-2">
                            <Bed className="w-4 h-4 text-blue-600" />
                            <span>{item.nomor_kamar}</span>
                          </td>
                          <td className="py-4 px-5 text-xs text-slate-600">{item.property?.name || '-'}</td>
                          <td className="py-4 px-5 text-slate-600 text-xs">
                            Lantai {item.lantai} {item.luas_kamar ? `(${item.luas_kamar})` : ''}
                          </td>
                          <td className="py-4 px-5 font-semibold text-slate-700">{formatRupiah(item.harga_bulanan)}</td>
                          <td className="py-4 px-5">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                                ['Tersedia', 'AVAILABLE'].includes(item.status)
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : item.status === 'RESERVED'
                                  ? 'bg-cyan-100 text-cyan-700'
                                  : item.status === 'MAINTENANCE'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-center">
                            <div className="flex items-center justify-center space-x-2">
                              <button onClick={() => openEditModal(item)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md" title="Edit">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDelete(item.id, item.nomor_kamar)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-md" title="Hapus">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="py-8 text-center text-slate-400 font-medium">Belum ada data kamar</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={isEditMode ? 'Edit Data Kamar' : 'Tambah Kamar Baru'}>
        {formError && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs font-medium">{formError}</div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          {properties.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Properti Kos</label>
              <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Kamar *</label>
              <input type="text" value={nomorKamar} onChange={(e) => setNomorKamar(e.target.value)} placeholder="A01" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lantai *</label>
              <input type="number" value={lantai} onChange={(e) => setLantai(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Bulanan (Rp) *</label>
              <input type="number" value={hargaBulanan} onChange={(e) => setHargaBulanan(e.target.value)} placeholder="800000" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Luas Kamar</label>
              <input type="text" value={luasKamar} onChange={(e) => setLuasKamar(e.target.value)} placeholder="3x4 m" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Status Kamar</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
              <option value="Tersedia">Tersedia</option>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="RESERVED">RESERVED</option>
              <option value="Terisi">Terisi</option>
              <option value="OCCUPIED">OCCUPIED</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Keterangan</label>
            <input type="text" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Opsional" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div className="pt-3 flex items-center justify-end space-x-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100">Batal</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow">Simpan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
