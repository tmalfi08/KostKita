import Link from 'next/link';
import { Building2 } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer className="bg-slate-900 text-slate-300 py-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="col-span-1 md:col-span-2">
          <div className="flex items-center space-x-2.5 mb-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-white">KostKita</span>
          </div>
          <p className="text-sm text-slate-400 max-w-md">
            Platform marketplace pencarian kos dan sistem manajemen properti terpadu yang aman, transparan, dan modern.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-bold text-white mb-3">Navigasi</h4>
          <ul className="space-y-2 text-xs text-slate-400">
            <li><Link href="/marketplace" className="hover:text-white">Cari Kos</Link></li>
            <li><Link href="/register/user" className="hover:text-white">Daftar Pencari Kos</Link></li>
            <li><Link href="/register/admin" className="hover:text-white">Daftarkan Kos Anda</Link></li>
            <li><Link href="/login" className="hover:text-white">Masuk ke Akun</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-bold text-white mb-3">Keamanan & Pembayaran</h4>
          <ul className="space-y-2 text-xs text-slate-400">
            <li>Verifikasi Pemilik Kos</li>
            <li>Kontrak Sewa Digital</li>
            <li>Transfer Manual & Payment Gateway</li>
          </ul>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-slate-800 text-xs text-slate-500 text-center">
        © {new Date().getFullYear()} KostKita — Integrated Boarding House Marketplace & Property Management System.
      </div>
    </footer>
  );
}
