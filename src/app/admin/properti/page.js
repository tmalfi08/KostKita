'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Modal from '@/components/Modal';
import api, { getAssetUrl } from '@/utils/api';
import { getToken, getStoredUser, formatRupiah } from '@/utils/auth';
import { Plus, Edit, Trash2, Archive, Send, Eye, Building, MapPin } from 'lucide-react';

export default function AdminPropertiPage() {
  const [properties, setProperties] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState('');
  const [mainImageFile, setMainImageFile] = useState(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    address: '',
    province: '',
    city: '',
    district: '',
    property_type: 'Kos Eksklusif',
    gender_type: 'CAMPUR',
    starting_price: '',
    rules: '',
    contact_phone: '',
    latitude: '',
    longitude: '',
    facility_ids: [],
    submit_for_review: true,
  });

  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getStoredUser();
    if (!token || !user) {
      router.push('/login');
      return;
    }
    if (user.role === 'ADMIN' && user.verification_status !== 'APPROVED') {
      router.push('/admin/verification');
      return;
    }
    fetchData();
  }, [router]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [propRes, facRes] = await Promise.all([
        api.get('/properties/my'),
        api.get('/properties/facilities'),
      ]);
      setProperties(propRes.data);
      setFacilities(facRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditId(null);
    setMainImageFile(null);
    setFormError('');
    setForm({
      name: '',
      description: '',
      address: '',
      province: '',
      city: '',
      district: '',
      property_type: 'Kos Eksklusif',
      gender_type: 'CAMPUR',
      starting_price: '',
      rules: '',
      contact_phone: '',
      latitude: '',
      longitude: '',
      facility_ids: [],
      submit_for_review: true,
    });
    setIsModalOpen(true);
  };

  const openEdit = (p) => {
    setEditId(p.id);
    setMainImageFile(null);
    setFormError('');
    setForm({
      name: p.name || '',
      description: p.description || '',
      address: p.address || '',
      province: p.province || '',
      city: p.city || '',
      district: p.district || '',
      property_type: p.property_type || 'Kos Eksklusif',
      gender_type: p.gender_type || 'CAMPUR',
      starting_price: String(p.starting_price || ''),
      rules: p.rules || '',
      contact_phone: p.contact_phone || '',
      latitude: p.latitude ? String(p.latitude) : '',
      longitude: p.longitude ? String(p.longitude) : '',
      facility_ids: (p.facilities || []).map((f) => f.id),
      submit_for_review: false,
    });
    setIsModalOpen(true);
  };

  const toggleFacility = (id) => {
    setForm((prev) => ({
      ...prev,
      facility_ids: prev.facility_ids.includes(id)
        ? prev.facility_ids.filter((x) => x !== id)
        : [...prev.facility_ids, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'facility_ids') fd.append('facility_ids', v.join(','));
        else fd.append(k, String(v));
      });
      if (mainImageFile) fd.append('main_image', mainImageFile);

      if (editId) {
        await api.put(`/properties/${editId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        await api.post('/properties', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Gagal menyimpan properti.');
    }
  };

  const handleSubmitReview = async (id) => {
    try {
      await api.patch(`/properties/${id}/submit`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal mengajukan moderasi.');
    }
  };

  const handleArchive = async (id) => {
    try {
      await api.patch(`/properties/${id}/archive`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal mengarsipkan properti.');
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Hapus properti "${name}" secara aman?`)) return;
    try {
      await api.delete(`/properties/${id}`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus properti.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar title="Properti Kos Saya" />
        <main className="p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-800">Daftar Properti Kos</h2>
              <p className="text-sm text-slate-500">Kelola properti kos, fasilitas, peraturan, dan ajukan publikasi ke marketplace.</p>
            </div>
            <button
              onClick={openAdd}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-semibold text-sm flex items-center space-x-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Properti</span>
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties.map((p) => (
                <div key={p.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="h-40 bg-slate-200 relative flex items-center justify-center overflow-hidden">
                      {p.main_image ? (
                        <img
                          src={getAssetUrl(p.main_image)}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Building className="w-12 h-12 text-slate-400" />
                      )}
                      <span
                        className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow ${
                          p.status === 'PUBLISHED'
                            ? 'bg-emerald-600 text-white'
                            : p.status === 'PENDING_REVIEW'
                            ? 'bg-amber-500 text-white'
                            : p.status === 'REJECTED' || p.status === 'SUSPENDED'
                            ? 'bg-red-600 text-white'
                            : 'bg-slate-700 text-white'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold px-2 py-0.5 bg-blue-50 text-blue-700 rounded">
                          {p.gender_type}
                        </span>
                        {p.is_archived && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 bg-slate-200 text-slate-600 rounded">
                            Diarsipkan
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-slate-800 text-base">{p.name}</h3>
                      <p className="text-xs text-slate-500 flex items-center space-x-1">
                        <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{p.address}, {p.city}</span>
                      </p>
                      <p className="text-sm font-bold text-blue-600">
                        Mulai {formatRupiah(p.starting_price)} / bulan
                      </p>
                      <p className="text-xs text-slate-500">{p.rooms?.length || 0} kamar terdaftar</p>
                      {p.rejection_reason && (
                        <div className="p-2 bg-red-50 border border-red-200 rounded text-[11px] text-red-700">
                          Catatan: {p.rejection_reason}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap gap-2 justify-between items-center">
                    <div className="flex space-x-1">
                      <button onClick={() => openEdit(p)} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded" title="Edit">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleArchive(p.id)} className="p-1.5 text-slate-600 hover:bg-slate-200 rounded" title="Arsipkan">
                        <Archive className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(p.id, p.name)} className="p-1.5 text-red-600 hover:bg-red-100 rounded" title="Hapus">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex space-x-2">
                      <Link
                        href={`/marketplace/${p.slug || p.id}`}
                        className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 rounded text-xs font-medium inline-flex items-center space-x-1 hover:bg-slate-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </Link>
                      {(p.status === 'DRAFT' || p.status === 'REJECTED') && (
                        <button
                          onClick={() => handleSubmitReview(p.id)}
                          className="px-2.5 py-1 bg-blue-600 text-white rounded text-xs font-semibold inline-flex items-center space-x-1 hover:bg-blue-700"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Ajukan Publikasi</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editId ? 'Edit Properti Kos' : 'Tambah Properti Kos'}>
        <div className="max-h-[75vh] overflow-y-auto pr-1">
          {formError && (
            <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700">{formError}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kos *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kota/Kabupaten *</label>
                <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kecamatan</label>
                <input type="text" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap *</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Kos</label>
                <select value={form.property_type} onChange={(e) => setForm({ ...form, property_type: e.target.value })} className="w-full px-2 py-2 border border-slate-300 rounded-lg text-xs bg-white">
                  <option value="Kos Eksklusif">Kos Eksklusif</option>
                  <option value="Kos Reguler">Kos Reguler</option>
                  <option value="Kontrakan">Kontrakan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                <select value={form.gender_type} onChange={(e) => setForm({ ...form, gender_type: e.target.value })} className="w-full px-2 py-2 border border-slate-300 rounded-lg text-xs bg-white">
                  <option value="CAMPUR">Campur</option>
                  <option value="PUTRA">Putra</option>
                  <option value="PUTRI">Putri</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Mulai (Rp)</label>
                <input type="number" value={form.starting_price} onChange={(e) => setForm({ ...form, starting_price: e.target.value })} className="w-full px-2 py-2 border border-slate-300 rounded-lg text-xs" required />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Peraturan Kos</label>
              <textarea value={form.rules} onChange={(e) => setForm({ ...form, rules: e.target.value })} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fasilitas</label>
              <div className="flex flex-wrap gap-1.5">
                {facilities.map((f) => (
                  <button
                    type="button"
                    key={f.id}
                    onClick={() => toggleFacility(f.id)}
                    className={`px-2.5 py-1 rounded-full text-xs border ${
                      form.facility_ids.includes(f.id)
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-600 border-slate-300'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Foto Utama</label>
              <input type="file" accept="image/*" onChange={(e) => setMainImageFile(e.target.files?.[0] || null)} className="text-xs w-full" />
            </div>
            {!editId && (
              <label className="flex items-center space-x-2 text-xs text-slate-700">
                <input type="checkbox" checked={form.submit_for_review} onChange={(e) => setForm({ ...form, submit_for_review: e.target.checked })} />
                <span>Langsung ajukan untuk moderasi publikasi Super Admin</span>
              </label>
            )}
            <div className="pt-3 flex justify-end space-x-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-medium">Batal</button>
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold">Simpan Properti</button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
