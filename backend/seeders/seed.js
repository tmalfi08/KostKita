const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const {
  User,
  Kamar,
  Penghuni,
  Pembayaran,
  Role,
  Permission,
  RolePermission,
  Property,
  Setting,
  Facility,
  BankAccount,
} = require('../models');

async function seedData() {
  try {
    console.log('[Seeder] Checking existing data & seeding foundation...');

    // 1. Seed Roles
    const roleDefs = [
      { name: 'SUPER_ADMIN', description: 'Pengelola utama platform KostKita' },
      { name: 'ADMIN', description: 'Pemilik / pengelola kos terverifikasi' },
      { name: 'USER', description: 'Pencari dan penyewa kos' },
    ];
    for (const r of roleDefs) {
      await Role.findOrCreate({ where: { name: r.name }, defaults: r });
    }

    // 2. Seed Permissions
    const permDefs = [
      'manage_users', 'verify_admins', 'moderate_properties', 'view_audit_logs', 'manage_settings',
      'manage_own_properties', 'manage_own_rooms', 'manage_own_rentals', 'manage_own_payments',
      'browse_marketplace', 'create_rental_request', 'make_payment', 'create_review', 'create_report',
    ];
    for (const p of permDefs) {
      await Permission.findOrCreate({ where: { name: p }, defaults: { name: p } });
    }

    // 3. Ensure Super Admin exists (NEVER created via public registration)
    let superAdmin = await User.findOne({ where: { role: 'SUPER_ADMIN' } });
    if (!superAdmin) {
      const hashedSaPassword = await bcrypt.hash('superadmin123', 10);
      superAdmin = await User.create({
        username: 'superadmin',
        email: 'superadmin@kostkita.id',
        password: hashedSaPassword,
        full_name: 'Super Admin KostKita',
        phone: '081100000001',
        role: 'SUPER_ADMIN',
        verification_status: 'APPROVED',
        account_status: 'ACTIVE',
        email_verified_at: new Date(),
      });
      console.log('[Seeder] Created Super Admin: superadmin@kostkita.id / superadmin123');
    }

    // 4. Ensure default UTS Admin exists & is upgraded cleanly
    let adminUser = await User.findOne({ where: { username: 'admin' } });
    if (!adminUser) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      adminUser = await User.create({
        username: 'admin',
        email: 'admin@kostkita.id',
        password: hashedPassword,
        full_name: 'Pemilik KostKita Utama',
        phone: '081200000002',
        role: 'ADMIN',
        verification_status: 'APPROVED',
        account_status: 'ACTIVE',
        business_name: 'KostKita Utama',
        address: 'Jl. Merdeka No. 10, Jakarta Pusat',
        identity_number: '3171000000000001',
        email_verified_at: new Date(),
      });
      console.log('[Seeder] Created default Admin: admin / admin123');
    } else {
      // Upgrade existing UTS admin safely if missing new fields
      const updates = {};
      if (!adminUser.email) updates.email = 'admin@kostkita.id';
      if (!adminUser.full_name) updates.full_name = 'Pemilik KostKita Utama';
      if (!adminUser.phone) updates.phone = '081200000002';
      if (adminUser.role !== 'ADMIN') updates.role = 'ADMIN';
      if (!adminUser.verification_status) updates.verification_status = 'APPROVED';
      if (!adminUser.account_status) updates.account_status = 'ACTIVE';
      if (!adminUser.business_name) updates.business_name = 'KostKita Utama';
      if (Object.keys(updates).length > 0) {
        await adminUser.update(updates);
        console.log('[Seeder] Upgraded existing UTS admin account to role ADMIN (APPROVED)');
      }
    }

    // 5. Ensure Sample User exists
    let sampleUser = await User.findOne({ where: { email: 'user@kostkita.id' } });
    if (!sampleUser) {
      const hashedUserPassword = await bcrypt.hash('user123', 10);
      sampleUser = await User.create({
        username: 'user',
        email: 'user@kostkita.id',
        password: hashedUserPassword,
        full_name: 'Pencari Kos Demo',
        phone: '081300000003',
        role: 'USER',
        verification_status: 'APPROVED',
        account_status: 'ACTIVE',
        email_verified_at: new Date(),
      });
      console.log('[Seeder] Created sample User: user@kostkita.id / user123');
    }

    // 6. Ensure default Property exists for UTS Admin
    let defaultProperty = await Property.findOne({ where: { owner_id: adminUser.id } });
    if (!defaultProperty) {
      defaultProperty = await Property.create({
        owner_id: adminUser.id,
        name: 'KostKita Utama Jakarta',
        slug: 'kostkita-utama-jakarta',
        description: 'Kos nyaman, bersih, dan strategis di pusat kota dengan fasilitas lengkap dan keamanan 24 jam.',
        address: 'Jl. Merdeka No. 10, Gambir',
        province: 'DKI Jakarta',
        city: 'Jakarta Pusat',
        district: 'Gambir',
        subdistrict: 'Gambir',
        postal_code: '10110',
        latitude: -6.1753924,
        longitude: 106.8271528,
        property_type: 'Kos Eksklusif',
        gender_type: 'CAMPUR',
        starting_price: 800000,
        rules: 'Dilarang merokok di dalam kamar. Tamu maksimal pukul 22.00 WIB. Menjaga kebersihan bersama.',
        contact_phone: adminUser.phone || '081200000002',
        contact_name: adminUser.full_name || 'Pemilik KostKita',
        status: 'PUBLISHED',
      });
      console.log('[Seeder] Created default Property: KostKita Utama Jakarta');
    }

    // 7. Seed UTS sample rooms/residents/payments if empty, or backfill owner_id/property_id
    const kamarCount = await Kamar.count();
    if (kamarCount === 0) {
      const kamarData = [
        { property_id: defaultProperty.id, owner_id: adminUser.id, nomor_kamar: 'A01', lantai: 1, luas_kamar: '3x4 m', harga_bulanan: 800000, status: 'Terisi' },
        { property_id: defaultProperty.id, owner_id: adminUser.id, nomor_kamar: 'A02', lantai: 1, luas_kamar: '3x4 m', harga_bulanan: 800000, status: 'Terisi' },
        { property_id: defaultProperty.id, owner_id: adminUser.id, nomor_kamar: 'A03', lantai: 1, luas_kamar: '3.5x4 m', harga_bulanan: 850000, status: 'Tersedia' },
        { property_id: defaultProperty.id, owner_id: adminUser.id, nomor_kamar: 'B01', lantai: 2, luas_kamar: '4x4 m', harga_bulanan: 900000, status: 'Tersedia' },
        { property_id: defaultProperty.id, owner_id: adminUser.id, nomor_kamar: 'B02', lantai: 2, luas_kamar: '4x4 m', harga_bulanan: 900000, status: 'Tersedia' },
      ];
      const createdKamar = await Kamar.bulkCreate(kamarData);

      const penghuni1 = await Penghuni.create({
        property_id: defaultProperty.id,
        owner_id: adminUser.id,
        nama: 'Alfi',
        no_hp: '081234567890',
        alamat: 'Jl. Merdeka No. 10, Jakarta',
        kamar_id: createdKamar[0].id,
        tanggal_masuk: '2026-01-10',
      });

      const penghuni2 = await Penghuni.create({
        property_id: defaultProperty.id,
        owner_id: adminUser.id,
        nama: 'Budi',
        no_hp: '089876543210',
        alamat: 'Jl. Sudirman No. 45, Bandung',
        kamar_id: createdKamar[1].id,
        tanggal_masuk: '2026-02-01',
      });

      await Pembayaran.bulkCreate([
        {
          property_id: defaultProperty.id,
          owner_id: adminUser.id,
          penghuni_id: penghuni1.id,
          bulan: 'Oktober',
          tanggal_bayar: '2026-10-01',
          jumlah: 800000,
          status: 'Lunas',
        },
        {
          property_id: defaultProperty.id,
          owner_id: adminUser.id,
          penghuni_id: penghuni2.id,
          bulan: 'Oktober',
          tanggal_bayar: '2026-10-05',
          jumlah: 800000,
          status: 'Belum Lunas',
        },
      ]);
      console.log('[Seeder] Seeded initial UTS rooms, residents, and payments.');
    } else {
      // Backfill existing UTS records with property_id & owner_id
      await Kamar.update(
        { property_id: defaultProperty.id, owner_id: adminUser.id },
        { where: { owner_id: { [Op.is]: null } } }
      );
      await Penghuni.update(
        { property_id: defaultProperty.id, owner_id: adminUser.id },
        { where: { owner_id: { [Op.is]: null } } }
      );
      await Pembayaran.update(
        { property_id: defaultProperty.id, owner_id: adminUser.id },
        { where: { owner_id: { [Op.is]: null } } }
      );
    }

    // 8. Default Platform Settings
    const defaultSettings = [
      { key: 'platform_name', value: 'KostKita', description: 'Nama aplikasi platform' },
      { key: 'booking_expiry_hours', value: '24', description: 'Batas waktu pembayaran reservasi (jam)' },
      { key: 'allow_manual_payment', value: 'true', description: 'Aktifkan pembayaran transfer manual' },
      { key: 'allow_gateway_payment', value: 'true', description: 'Aktifkan payment gateway sandbox' },
    ];
    for (const s of defaultSettings) {
      await Setting.findOrCreate({ where: { key: s.key }, defaults: s });
    }

    // 9. Seed Master Facilities
    const defaultFacilities = [
      { name: 'WiFi Cepat', category: 'PROPERTY', icon: 'Wifi' },
      { name: 'Parkir Motor', category: 'PROPERTY', icon: 'Bike' },
      { name: 'Parkir Mobil', category: 'PROPERTY', icon: 'Car' },
      { name: 'CCTV 24 Jam', category: 'PROPERTY', icon: 'Shield' },
      { name: 'Dapur Bersama', category: 'PROPERTY', icon: 'Utensils' },
      { name: 'Laundry / Mesin Cuci', category: 'PROPERTY', icon: 'Shirt' },
      { name: 'Ruang Tamu', category: 'PROPERTY', icon: 'Sofa' },
      { name: 'AC', category: 'ROOM', icon: 'Wind' },
      { name: 'Kamar Mandi Dalam', category: 'ROOM', icon: 'Bath' },
      { name: 'Kasur & Bantal', category: 'ROOM', icon: 'Bed' },
      { name: 'Lemari Pakaian', category: 'ROOM', icon: 'Archive' },
      { name: 'Meja & Kursi Belajar', category: 'ROOM', icon: 'Laptop' },
      { name: 'Water Heater', category: 'ROOM', icon: 'Flame' },
    ];
    for (const f of defaultFacilities) {
      await Facility.findOrCreate({ where: { name: f.name }, defaults: f });
    }

    // 10. Seed default Bank Account for UTS Admin
    const bankCount = await BankAccount.count({ where: { owner_id: adminUser.id } });
    if (bankCount === 0) {
      await BankAccount.create({
        owner_id: adminUser.id,
        bank_name: 'BCA',
        account_number: '1234567890',
        account_holder: 'Pemilik KostKita Utama',
        is_active: true,
      });
    }
  } catch (error) {
    console.error('[Seeder] Error seeding initial data:', error);
  }
}

module.exports = seedData;
