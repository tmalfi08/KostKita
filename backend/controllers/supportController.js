const {
  Notification,
  Review,
  PropertyReport,
  RentalContract,
  Property,
  Kamar,
  Pembayaran,
  Invoice,
  User,
} = require('../models');
const { createNotification, notifySuperAdmins, logActivity } = require('../utils/auditLogger');

// NOTIFICATIONS
const getMyNotifications = async (req, res) => {
  try {
    const list = await Notification.findAll({
      where: { user_id: req.user.id },
      order: [['createdAt', 'DESC']],
      limit: 50,
    });
    return res.json(list);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat notifikasi', error: error.message });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const notif = await Notification.findByPk(req.params.id);
    if (!notif || notif.user_id !== req.user.id) {
      return res.status(404).json({ message: 'Notifikasi tidak ditemukan.' });
    }
    await notif.update({ is_read: true });
    return res.json({ message: 'Notifikasi ditandai sudah dibaca.' });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memperbarui notifikasi', error: error.message });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.update({ is_read: true }, { where: { user_id: req.user.id, is_read: false } });
    return res.json({ message: 'Semua notifikasi ditandai sudah dibaca.' });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memperbarui notifikasi', error: error.message });
  }
};

// REVIEWS
const getPropertyReviews = async (req, res) => {
  try {
    const reviews = await Review.findAll({
      where: { property_id: req.params.propertyId, is_hidden: false },
      include: [{ model: User, as: 'user', attributes: ['id', 'full_name'] }],
      order: [['createdAt', 'DESC']],
    });
    return res.json(reviews);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat ulasan', error: error.message });
  }
};

const createReview = async (req, res) => {
  try {
    const { property_id, rating, comment } = req.body;
    const r = parseInt(rating, 10);
    if (!property_id || isNaN(r) || r < 1 || r > 5 || !comment?.trim()) {
      return res.status(400).json({ message: 'Properti, rating (1-5), dan isi ulasan wajib diisi!' });
    }

    // Verify user has a verified rental contract for this property
    const contract = await RentalContract.findOne({
      where: { user_id: req.user.id, property_id },
    });
    if (!contract) {
      return res.status(403).json({ message: 'Anda hanya dapat memberikan ulasan setelah memiliki riwayat penyewaan terverifikasi pada properti ini.' });
    }

    const review = await Review.create({
      property_id,
      user_id: req.user.id,
      contract_id: contract.id,
      rating: r,
      comment: comment.trim(),
    });
    return res.status(201).json({ message: 'Ulasan berhasil dikirim!', data: review });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal mengirim ulasan', error: error.message });
  }
};

const replyReview = async (req, res) => {
  try {
    const { admin_reply } = req.body;
    const review = await Review.findByPk(req.params.id, { include: [{ model: Property, as: 'property' }] });
    if (!review) return res.status(404).json({ message: 'Ulasan tidak ditemukan.' });
    if (req.user.role === 'ADMIN' && review.property?.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }
    await review.update({ admin_reply: admin_reply?.trim() || '' });
    return res.json({ message: 'Tanggapan berhasil disimpan.' });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal menanggapi ulasan', error: error.message });
  }
};

// REPORTS / PENGADUAN
const createReport = async (req, res) => {
  try {
    const { property_id, category, title, description } = req.body;
    if (!property_id || !title?.trim() || !description?.trim()) {
      return res.status(400).json({ message: 'Properti, judul, dan deskripsi pengaduan wajib diisi!' });
    }
    const property = await Property.findByPk(property_id);
    if (!property) return res.status(404).json({ message: 'Properti tidak ditemukan.' });

    const report = await PropertyReport.create({
      property_id,
      user_id: req.user.id,
      owner_id: property.owner_id,
      category: category || 'PROPERTY',
      title: title.trim(),
      description: description.trim(),
      status: 'OPEN',
    });

    await createNotification({
      userId: property.owner_id,
      title: 'Pengaduan Baru dari Penghuni/User',
      message: `${title.trim()} pada ${property.name}`,
      type: 'REPORT',
      link: '/admin/laporan',
    });
    await notifySuperAdmins({
      title: 'Laporan Pengaduan Baru',
      message: `${title.trim()} (${property.name})`,
      type: 'REPORT',
      link: '/super-admin/pengaduan',
    });

    return res.status(201).json({ message: 'Pengaduan berhasil dikirim.', data: report });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal mengirim pengaduan', error: error.message });
  }
};

const listMyReports = async (req, res) => {
  try {
    const reports = await PropertyReport.findAll({
      where: { user_id: req.user.id },
      include: [{ model: Property, as: 'property', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']],
    });
    return res.json(reports);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat pengaduan', error: error.message });
  }
};

const listAdminReports = async (req, res) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { owner_id: req.user.id };
    const reports = await PropertyReport.findAll({
      where,
      include: [
        { model: Property, as: 'property', attributes: ['id', 'name'] },
        { model: User, as: 'reporter', attributes: ['id', 'full_name', 'email', 'phone'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(reports);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat pengaduan', error: error.message });
  }
};

const respondReport = async (req, res) => {
  try {
    const { status, admin_response, super_admin_notes } = req.body;
    const report = await PropertyReport.findByPk(req.params.id);
    if (!report) return res.status(404).json({ message: 'Pengaduan tidak ditemukan.' });
    if (req.user.role === 'ADMIN' && report.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    await report.update({
      ...(status ? { status } : {}),
      ...(admin_response !== undefined ? { admin_response } : {}),
      ...(req.user.role === 'SUPER_ADMIN' && super_admin_notes !== undefined ? { super_admin_notes } : {}),
    });

    await createNotification({
      userId: report.user_id,
      title: `Pembaruan Pengaduan: ${report.title}`,
      message: `Status pengaduan Anda sekarang: ${status || report.status}`,
      type: 'REPORT',
      link: '/user/ulasan',
    });

    return res.json({ message: 'Tanggapan pengaduan disimpan.', data: report });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal menanggapi pengaduan', error: error.message });
  }
};

// FINANCIAL & OCCUPANCY REPORT + CSV/EXCEL EXPORT
const getAdminFinancialReport = async (req, res) => {
  try {
    const scope = req.user.role === 'SUPER_ADMIN' ? {} : { owner_id: req.user.id };
    const totalRooms = await Kamar.count({ where: scope });
    const occupiedRooms = await Kamar.count({ where: { ...scope, status: ['Terisi', 'OCCUPIED'] } });
    const paidInvoicesSum = await Invoice.sum('amount', { where: { ...scope, status: 'PAID' } });
    const unpaidInvoicesSum = await Invoice.sum('amount', { where: { ...scope, status: ['UNPAID', 'PENDING_VERIFICATION'] } });
    const manualPaymentsSum = await Pembayaran.sum('jumlah', { where: { ...scope, status: 'Lunas' } });

    const transactions = await Invoice.findAll({
      where: scope,
      include: [
        { model: Property, as: 'property', attributes: ['name'] },
        { model: User, as: 'tenant', attributes: ['full_name', 'email'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.json({
      occupancy_rate: totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0,
      total_rooms: totalRooms,
      occupied_rooms: occupiedRooms,
      paid_invoices_total: paidInvoicesSum || 0,
      unpaid_invoices_total: unpaidInvoicesSum || 0,
      uts_payments_lunas_total: manualPaymentsSum || 0,
      transactions,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat laporan keuangan', error: error.message });
  }
};

const exportAdminReportCsv = async (req, res) => {
  try {
    const scope = req.user.role === 'SUPER_ADMIN' ? {} : { owner_id: req.user.id };
    const invoices = await Invoice.findAll({
      where: scope,
      include: [
        { model: Property, as: 'property', attributes: ['name'] },
        { model: User, as: 'tenant', attributes: ['full_name', 'email'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    const header = 'No Invoice,Properti,Penyewa,Periode,Nominal,Jatuh Tempo,Status\n';
    const rows = invoices.map((i) =>
      `"${i.invoice_number}","${i.property?.name || '-'}","${i.tenant?.full_name || '-'}","${i.period_label}",${i.amount},"${i.due_date}","${i.status}"`
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="laporan-keuangan-kostkita.csv"');
    return res.send(header + rows);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal mengekspor laporan', error: error.message });
  }
};

module.exports = {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getPropertyReviews,
  createReview,
  replyReview,
  createReport,
  listMyReports,
  listAdminReports,
  respondReport,
  getAdminFinancialReport,
  exportAdminReportCsv,
};
