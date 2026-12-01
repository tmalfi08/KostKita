const { Op } = require('sequelize');
const {
  User,
  AdminVerification,
  VerificationDocument,
  Property,
  Kamar,
  Pembayaran,
  ActivityLog,
  Setting,
  PropertyReport,
  sequelize,
} = require('../models');
const { logActivity, createNotification } = require('../utils/auditLogger');

const getGlobalStats = async (req, res) => {
  try {
    const totalUsers = await User.count();
    const totalAdmins = await User.count({ where: { role: 'ADMIN' } });
    const totalSeekers = await User.count({ where: { role: 'USER' } });
    const pendingAdmins = await User.count({
      where: { role: 'ADMIN', verification_status: 'PENDING_VERIFICATION' },
    });
    const totalProperties = await Property.count();
    const pendingProperties = await Property.count({ where: { status: 'PENDING_REVIEW' } });
    const totalRooms = await Kamar.count();
    const totalTransactions = await Pembayaran.count();
    const totalPaymentsSum = await Pembayaran.sum('jumlah', {
      where: { status: ['Lunas', 'PAID'] },
    });
    const totalReports = await PropertyReport.count();

    const recentLogs = await ActivityLog.findAll({
      limit: 10,
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'username', 'role'] }],
    });

    return res.json({
      total_pengguna: totalUsers,
      total_admin: totalAdmins,
      total_user: totalSeekers,
      admin_menunggu_verifikasi: pendingAdmins,
      total_properti: totalProperties,
      properti_menunggu_moderasi: pendingProperties,
      total_kamar: totalRooms,
      total_transaksi: totalTransactions,
      total_pembayaran: totalPaymentsSum || 0,
      total_pengaduan: totalReports,
      recent_logs: recentLogs,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat statistik platform', error: error.message });
  }
};

const listAdminVerifications = async (req, res) => {
  try {
    const { status } = req.query;
    const whereUser = { role: 'ADMIN' };
    if (status) whereUser.verification_status = status;

    const admins = await User.findAll({
      where: whereUser,
      attributes: { exclude: ['password', 'reset_token', 'reset_token_expires'] },
      include: [
        {
          model: AdminVerification,
          as: 'verifications',
          include: [{ model: User, as: 'reviewer', attributes: ['id', 'full_name', 'username'] }],
          order: [['createdAt', 'DESC']],
        },
        { model: VerificationDocument, as: 'documents' },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.json(admins);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat daftar verifikasi admin', error: error.message });
  }
};

const decideAdminVerification = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { userId } = req.params;
    const { decision, rejection_reason, notes } = req.body;

    if (!['APPROVED', 'REJECTED', 'REVISION_REQUESTED'].includes(decision)) {
      await t.rollback();
      return res.status(400).json({ message: 'Keputusan tidak valid! Gunakan APPROVED, REJECTED, atau REVISION_REQUESTED.' });
    }

    if ((decision === 'REJECTED' || decision === 'REVISION_REQUESTED') && (!rejection_reason || !rejection_reason.trim())) {
      await t.rollback();
      return res.status(400).json({ message: 'Alasan penolakan / catatan perbaikan wajib diisi!' });
    }

    const adminUser = await User.findByPk(userId, { transaction: t });
    if (!adminUser || adminUser.role !== 'ADMIN') {
      await t.rollback();
      return res.status(404).json({ message: 'Pendaftar Admin tidak ditemukan.' });
    }

    const mappedUserStatus = decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';
    await adminUser.update({ verification_status: mappedUserStatus }, { transaction: t });

    const verificationRecord = await AdminVerification.create({
      user_id: adminUser.id,
      status: decision,
      reviewer_id: req.user.id,
      rejection_reason: rejection_reason ? rejection_reason.trim() : null,
      notes: notes ? notes.trim() : null,
      reviewed_at: new Date(),
    }, { transaction: t });

    await t.commit();

    const notifTitle =
      decision === 'APPROVED'
        ? 'Akun Pemilik Kos Disetujui'
        : decision === 'REVISION_REQUESTED'
        ? 'Perbaikan Dokumen Diperlukan'
        : 'Permohonan Pemilik Kos Ditolak';

    const notifMsg =
      decision === 'APPROVED'
        ? 'Selamat! Akun Admin Anda telah disetujui. Anda sekarang dapat mengelola dan memublikasikan properti kos.'
        : `Catatan Super Admin: ${rejection_reason.trim()}`;

    await createNotification({
      userId: adminUser.id,
      title: notifTitle,
      message: notifMsg,
      type: 'VERIFICATION',
      link: decision === 'APPROVED' ? '/dashboard' : '/admin/verification',
    });

    await logActivity({
      userId: req.user.id,
      action: `ADMIN_VERIFICATION_${decision}`,
      entityType: 'User',
      entityId: adminUser.id,
      details: { verification_id: verificationRecord.id, rejection_reason },
      req,
    });

    return res.json({
      message: `Verifikasi Admin berhasil diproses (${decision}).`,
      verification_status: mappedUserStatus,
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal memproses keputusan verifikasi', error: error.message });
  }
};

const listUsers = async (req, res) => {
  try {
    const { role, account_status, verification_status, search } = req.query;
    const where = {};
    if (role) where.role = role;
    if (account_status) where.account_status = account_status;
    if (verification_status) where.verification_status = verification_status;
    if (search) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${search.trim()}%` } },
        { email: { [Op.like]: `%${search.trim()}%` } },
        { username: { [Op.like]: `%${search.trim()}%` } },
      ];
    }

    const users = await User.findAll({
      where,
      attributes: { exclude: ['password', 'reset_token', 'reset_token_expires'] },
      order: [['createdAt', 'DESC']],
    });

    return res.json(users);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat daftar pengguna', error: error.message });
  }
};

const updateUserAccountStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { account_status, reason } = req.body;

    if (!['ACTIVE', 'SUSPENDED', 'BANNED'].includes(account_status)) {
      return res.status(400).json({ message: 'Status akun tidak valid!' });
    }

    const target = await User.findByPk(id);
    if (!target) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }
    if (target.role === 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'Tidak dapat mengubah status akun Super Admin.' });
    }

    await target.update({ account_status });

    await logActivity({
      userId: req.user.id,
      action: `USER_STATUS_${account_status}`,
      entityType: 'User',
      entityId: target.id,
      details: reason || `Updated account status to ${account_status}`,
      req,
    });

    return res.json({
      message: `Status akun ${target.full_name || target.username} diubah menjadi ${account_status}.`,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal mengubah status akun', error: error.message });
  }
};

const listAllProperties = async (req, res) => {
  try {
    const { status } = req.query;
    const where = {};
    if (status) where.status = status;

    const properties = await Property.findAll({
      where,
      include: [
        { model: User, as: 'owner', attributes: ['id', 'full_name', 'email', 'business_name', 'phone'] },
        { model: Kamar, as: 'rooms', attributes: ['id', 'nomor_kamar', 'status', 'harga_bulanan'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.json(properties);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat daftar properti', error: error.message });
  }
};

const moderateProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejection_reason } = req.body;

    if (!['PUBLISHED', 'REJECTED', 'SUSPENDED'].includes(status)) {
      return res.status(400).json({ message: 'Status moderasi tidak valid!' });
    }
    if ((status === 'REJECTED' || status === 'SUSPENDED') && (!rejection_reason || !rejection_reason.trim())) {
      return res.status(400).json({ message: 'Alasan penolakan/penangguhan wajib diisi!' });
    }

    const property = await Property.findByPk(id);
    if (!property) {
      return res.status(404).json({ message: 'Properti tidak ditemukan.' });
    }

    await property.update({
      status,
      rejection_reason: status === 'PUBLISHED' ? null : rejection_reason.trim(),
    });

    await createNotification({
      userId: property.owner_id,
      title: `Status Properti: ${property.name}`,
      message:
        status === 'PUBLISHED'
          ? `Properti "${property.name}" telah disetujui dan tampil di marketplace.`
          : `Properti "${property.name}" berstatus ${status}. Alasan: ${rejection_reason.trim()}`,
      type: 'MODERATION',
      link: '/admin/properti',
    });

    await logActivity({
      userId: req.user.id,
      action: `PROPERTY_MODERATE_${status}`,
      entityType: 'Property',
      entityId: property.id,
      details: { rejection_reason },
      req,
    });

    return res.json({ message: `Properti berhasil dimoderasi menjadi ${status}.`, data: property });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memoderasi properti', error: error.message });
  }
};

const listActivityLogs = async (req, res) => {
  try {
    const logs = await ActivityLog.findAll({
      limit: 100,
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'username', 'email', 'role'] }],
    });
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat activity logs', error: error.message });
  }
};

const getSettings = async (req, res) => {
  try {
    const settings = await Setting.findAll({ order: [['key', 'ASC']] });
    return res.json(settings);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat pengaturan', error: error.message });
  }
};

const updateSetting = async (req, res) => {
  try {
    const { key, value, description } = req.body;
    if (!key) return res.status(400).json({ message: 'Key pengaturan wajib diisi!' });

    const [setting] = await Setting.findOrCreate({
      where: { key },
      defaults: { key, value: String(value ?? ''), description },
    });
    await setting.update({ value: String(value ?? ''), ...(description ? { description } : {}) });

    await logActivity({
      userId: req.user.id,
      action: 'UPDATE_SETTING',
      entityType: 'Setting',
      entityId: setting.id,
      details: `${key}=${value}`,
      req,
    });

    return res.json({ message: 'Pengaturan disimpan', data: setting });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal menyimpan pengaturan', error: error.message });
  }
};

module.exports = {
  getGlobalStats,
  listAdminVerifications,
  decideAdminVerification,
  listUsers,
  updateUserAccountStatus,
  listAllProperties,
  moderateProperty,
  listActivityLogs,
  getSettings,
  updateSetting,
};
