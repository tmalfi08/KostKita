# KostKita — Integrated Boarding House Marketplace & Property Management System

Aplikasi web full-stack yang mengintegrasikan **Marketplace Pencarian Kos**, **Sistem Manajemen Properti Pemilik Kos (Admin)**, dan **Portal Administrasi & Pengawasan Platform (Super Admin)**.

## Arsitektur & Teknologi
- **Backend**: Node.js, Express (`^4.19.2`), Sequelize ORM (`^6.37.3`), SQLite (lokal) / PostgreSQL (produksi/Docker), JWT, `bcryptjs`, `multer`, `express-rate-limit`.
- **Frontend**: Next.js 14 App Router (`^14.2.4`), React 18, Tailwind CSS, Axios, Lucide React.
- **Keamanan**: RBAC (`SUPER_ADMIN`, `ADMIN`, `USER`), Ownership Isolation (`owner_id`), Rate Limiting Login, Private Storage untuk dokumen KTP & bukti transfer, DB Transactions, dan verifikasi SHA-512 Webhook Payment Gateway.

---

## Cara Menjalankan Secara Lokal

1. **Install dependencies** (jika belum):
   ```bash
   npm install
   npm --prefix backend install
   npm --prefix frontend install
   ```
2. **Jalankan Backend & Frontend bersamaan**:
   ```bash
   npm run dev
   ```
   - **Frontend**: http://localhost:3000
   - **Backend API**: http://localhost:5001

---

## Akun Pengujian (Seeded Default)

| Role | Identifier / Email | Password | Status |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin@kostkita.id` (`superadmin`) | `superadmin123` | `ACTIVE` / `APPROVED` |
| **Admin (Pemilik Kos UTS)** | `admin@kostkita.id` (`admin`) | `admin123` | `ACTIVE` / `APPROVED` |
| **User (Pencari Kos)** | `user@kostkita.id` (`user`) | `user123` | `ACTIVE` / `APPROVED` |

> **Catatan**: Registrasi publik hanya tersedia untuk **User** (`/register/user`, langsung `ACTIVE`) dan **Admin** (`/register/admin`, status `PENDING_VERIFICATION` hingga disetujui Super Admin). Super Admin hanya dibuat melalui seeder.

---

## Struktur Database Inti

- **Auth & RBAC**: `users`, `roles`, `permissions`, `role_permissions`
- **Verifikasi**: `admin_verifications`, `verification_documents`
- **Properti & Kamar**: `properties`, `property_images`, `property_rules`, `facilities`, `property_facilities`, `room_facilities`, `kamar`
- **Penyewaan & Kontrak**: `rental_requests`, `room_reservations`, `rental_contracts`, `penghuni`
- **Pembayaran & Tagihan**: `invoices`, `payment_transactions`, `payment_proofs`, `payment_gateway_transactions`, `bank_accounts`, `pembayaran`
- **Marketplace & Sistem**: `favorites`, `reviews`, `property_reports`, `notifications`, `activity_logs`, `settings`

---

## Pengujian Otomatis (E2E & Security)

Jalankan suite pengujian backend (24 skenario E2E & keamanan di SQLite terisolasi):
```bash
node backend/tests/e2e_test.js
```
