'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import Modal from '@/components/Modal';
import api, { getAssetUrl } from '@/utils/api';
import { formatRupiah, getToken, getStoredUser } from '@/utils/auth';
import { MapPin, Building, Heart, Bed, CheckCircle, Phone, ShieldCheck, Star } from 'lucide-react';

export default function PropertyDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [property, setProperty] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFav, setIsFav] = useState(false);

  // Booking Modal
  const [bookingRoom, setBookingRoom] = useState(null);
  const [checkInDate, setCheckInDate] = useState('');
  const [durationMonths, setDurationMonths] = useState('1');
  const [identityNumber, setIdentityNumber] = useState('');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');

  useEffect(() => {
    fetchDetail();
    const today = new Date().toISOString().split('T')[0];
    setCheckInDate(today);
    const u = getStoredUser();
    if (u?.identity_number) setIdentityNumber(u.identity_number);
  }, [id]);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/properties/public/${id}`);
      setProperty(res.data);

      api.get(`/support/reviews/property/${res.data.id}`)
        .then((r) => setReviews(r.data))
        .catch(() => {});

      if (getToken()) {
        api.get('/marketplace/favorites')
          .then((fRes) => setIsFav(fRes.data.some((f) => f.property_id === res.data.id)))
          .catch(() => {});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFav = async () => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    try {
      const res = await api.post(`/marketplace/favorites/${property.id}`);
      setIsFav(res.data.favorited);
    } catch (err) {
      console.error(err);
    }
  };

  const openBookingModal = (room) => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    setBookingRoom(room);
    setBookingError('');
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingLoading(true);
    try {
      await api.post('/rentals/requests', {
        property_id: property.id,
        room_id: bookingRoom.id,
        check_in_date: checkInDate,
        duration_months: parseInt(durationMonths, 10),
        identity_number: identityNumber,
        notes: bookingNotes,
      });
      setBookingRoom(null);
      alert('Pengajuan sewa berhasil dikirim! Pantau statusnya di Dashboard Pencari Kos.');
      router.push('/user/pengajuan');
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Gagal mengirim pengajuan sewa.');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <PublicNavbar />
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <PublicNavbar />
        <div className="flex-1 flex items-center justify-center p-8 text-slate-500">
          Properti kos tidak ditemukan atau belum dipublikasikan.
        </div>
        <PublicFooter />
      </div>
    );
  }

  const availableRooms = (property.rooms || []).filter((r) => ['Tersedia', 'AVAILABLE'].includes(r.status));
  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 space-y-8">
        {/* Header & Gallery */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="h-64 sm:h-80 bg-slate-200 relative flex items-center justify-center">
            {property.main_image ? (
              <img src={getAssetUrl(property.main_image)} alt={property.name} className="w-full h-full object-cover" />
            ) : (
              <Building className="w-16 h-16 text-slate-400" />
            )}
            <button
              onClick={handleToggleFav}
              className={`absolute top-4 right-4 px-4 py-2 rounded-full shadow flex items-center space-x-1.5 text-xs font-semibold ${
                isFav ? 'bg-rose-500 text-white' : 'bg-white text-slate-700 hover:text-rose-500'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
              <span>{isFav ? 'Tersimpan' : 'Simpan Favorit'}</span>
            </button>
          </div>

          <div className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-bold">{property.property_type}</span>
                <span className="px-2.5 py-0.5 bg-slate-900 text-white rounded text-xs font-bold">{property.gender_type}</span>
                {avgRating && (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 bg-amber-100 text-amber-800 rounded text-xs font-bold">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{avgRating} ({reviews.length} ulasan)</span>
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900">{property.name}</h1>
              <p className="text-sm text-slate-600 flex items-center space-x-1.5">
                <MapPin className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <span>{property.address}, {property.district ? `${property.district}, ` : ''}{property.city}</span>
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-left md:text-right">
              <p className="text-xs text-slate-500">Harga Mulai</p>
              <p className="text-2xl font-extrabold text-blue-600">{formatRupiah(property.starting_price)}</p>
              <p className="text-xs text-slate-500">per bulan</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
              <h2 className="text-lg font-bold text-slate-800">Deskripsi Kos</h2>
              <p className="text-sm text-slate-600 whitespace-pre-line">{property.description || 'Belum ada deskripsi.'}</p>
            </div>

            {/* Facilities */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
              <h2 className="text-lg font-bold text-slate-800">Fasilitas</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(property.facilities || []).map((f) => (
                  <div key={f.id} className="flex items-center space-x-2 text-sm text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{f.name}</span>
                  </div>
                ))}
                {(!property.facilities || property.facilities.length === 0) && (
                  <p className="text-xs text-slate-400">Fasilitas belum dicantumkan.</p>
                )}
              </div>
            </div>

            {/* Available Rooms */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-800">Pilih Kamar Tersedia ({availableRooms.length})</h2>
              <div className="space-y-3">
                {availableRooms.map((room) => (
                  <div key={room.id} className="p-4 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-300">
                    <div className="flex items-center space-x-3">
                      <div className="bg-blue-100 text-blue-600 p-3 rounded-lg">
                        <Bed className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">Kamar {room.nomor_kamar}</p>
                        <p className="text-xs text-slate-500">
                          Lantai {room.lantai} {room.luas_kamar ? `• ${room.luas_kamar}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="text-right">
                        <p className="font-bold text-blue-600">{formatRupiah(room.harga_bulanan)}</p>
                        <p className="text-[11px] text-slate-400">/ bulan</p>
                      </div>
                      <button
                        onClick={() => openBookingModal(room)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm"
                      >
                        Ajukan Sewa
                      </button>
                    </div>
                  </div>
                ))}
                {availableRooms.length === 0 && (
                  <p className="text-sm text-slate-400">Saat ini semua kamar sedang terisi atau dipesan.</p>
                )}
              </div>
            </div>

            {/* Rules */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
              <h2 className="text-lg font-bold text-slate-800">Peraturan Kos</h2>
              <p className="text-sm text-slate-600 whitespace-pre-line">{property.rules || 'Ikuti tata tertib umum penghuni kos.'}</p>
            </div>

            {/* Reviews */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-800">Ulasan Penghuni ({reviews.length})</h2>
              {reviews.map((rev) => (
                <div key={rev.id} className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-800">{rev.user?.full_name || 'Penghuni'}</span>
                    <span className="text-xs font-bold text-amber-600">★ {rev.rating}/5</span>
                  </div>
                  <p className="text-xs text-slate-600">{rev.comment}</p>
                  {rev.admin_reply && (
                    <div className="mt-2 pl-3 border-l-2 border-blue-400 text-xs text-slate-500">
                      <strong>Balasan Pemilik:</strong> {rev.admin_reply}
                    </div>
                  )}
                </div>
              ))}
              {reviews.length === 0 && <p className="text-xs text-slate-400">Belum ada ulasan untuk kos ini.</p>}
            </div>
          </div>

          {/* Sidebar Info Pemilik & Peta */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span>Informasi Pemilik</span>
              </h3>
              <p className="text-sm font-semibold text-slate-800">{property.contact_name || property.owner?.full_name || 'Pemilik Kos'}</p>
              <p className="text-xs text-slate-500">{property.owner?.business_name || property.name}</p>
              <div className="flex items-center space-x-2 text-xs text-slate-600 pt-1">
                <Phone className="w-4 h-4 text-blue-600" />
                <span>{property.contact_phone || property.owner?.phone || '-'}</span>
              </div>
            </div>

            {property.latitude && property.longitude && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                <h3 className="text-sm font-bold text-slate-800">Lokasi Peta</h3>
                <iframe
                  title="Peta Lokasi Kos"
                  width="100%"
                  height="220"
                  className="rounded-lg border border-slate-200"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(property.longitude) - 0.01}%2C${Number(property.latitude) - 0.01}%2C${Number(property.longitude) + 0.01}%2C${Number(property.latitude) + 0.01}&layer=mapnik&marker=${property.latitude}%2C${property.longitude}`}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      <PublicFooter />

      {/* Booking Modal */}
      <Modal isOpen={!!bookingRoom} onClose={() => setBookingRoom(null)} title={`Ajukan Sewa — Kamar ${bookingRoom?.nomor_kamar}`}>
        {bookingRoom && (
          <form onSubmit={handleSubmitBooking} className="space-y-4">
            {bookingError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">{bookingError}</div>
            )}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-slate-800">{property.name} — Kamar {bookingRoom.nomor_kamar}</p>
              <p className="text-blue-600 font-bold">{formatRupiah(bookingRoom.harga_bulanan)} / bulan</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Masuk *</label>
              <input type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Durasi Sewa (Bulan) *</label>
              <select value={durationMonths} onChange={(e) => setDurationMonths(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                {[1, 3, 6, 12].map((m) => (
                  <option key={m} value={m}>{m} Bulan ({formatRupiah(bookingRoom.harga_bulanan * m)})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Identitas (NIK/KTP) *</label>
              <input type="text" value={identityNumber} onChange={(e) => setIdentityNumber(e.target.value)} placeholder="16 digit NIK" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" required />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan untuk Pemilik</label>
              <textarea value={bookingNotes} onChange={(e) => setBookingNotes(e.target.value)} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="Opsional" />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button type="button" onClick={() => setBookingRoom(null)} className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-medium">Batal</button>
              <button type="submit" disabled={bookingLoading} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold">
                {bookingLoading ? 'Mengirim...' : 'Kirim Pengajuan Sewa'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
