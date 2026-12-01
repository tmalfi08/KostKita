const { Op } = require('sequelize');
const {
  RentalRequest,
  RoomReservation,
  RentalContract,
  Invoice,
  Property,
  Kamar,
  User,
  Setting,
  sequelize,
} = require('../models');
const { logActivity, createNotification } = require('../utils/auditLogger');

const addMonths = (dateStr, months) => {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
};

// Expire overdue reservations & restore room availability
const expireOverdueReservations = async () => {
  const t = await sequelize.transaction();
  try {
    const now = new Date();
    const overdue = await RoomReservation.findAll({
      where: { status: 'ACTIVE', expires_at: { [Op.lt]: now } },
      transaction: t,
    });

    for (const resv of overdue) {
      await resv.update({ status: 'EXPIRED' }, { transaction: t });
      await RentalRequest.update(
        { status: 'EXPIRED' },
        { where: { id: resv.rental_request_id, status: 'APPROVED' }, transaction: t }
      );
      await Invoice.update(
        { status: 'EXPIRED' },
        { where: { rental_request_id: resv.rental_request_id, status: 'UNPAID' }, transaction: t }
      );
      await Kamar.update(
        { status: 'Tersedia' },
        { where: { id: resv.room_id, status: 'RESERVED' }, transaction: t }
      );
    }

    await t.commit();
    return overdue.length;
  } catch (err) {
    await t.rollback();
    console.error('[ExpireReservations]', err.message);
    return 0;
  }
};

// USER: submit rental request
const createRentalRequest = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { property_id, room_id, check_in_date, duration_months, identity_number, notes } = req.body;

    if (!property_id || !room_id || !check_in_date || !duration_months) {
      await t.rollback();
      return res.status(400).json({ message: 'Properti, kamar, tanggal masuk, dan durasi wajib diisi!' });
    }

    const dur = parseInt(duration_months, 10);
    if (isNaN(dur) || dur < 1 || dur > 24) {
      await t.rollback();
      return res.status(400).json({ message: 'Durasi sewa harus antara 1 hingga 24 bulan.' });
    }

    const idNum = (identity_number || req.user.identity_number || '').trim();
    if (!idNum) {
      await t.rollback();
      return res.status(400).json({ message: 'Nomor identitas (NIK/KTP) wajib dilengkapi untuk pengajuan sewa!' });
    }
    if (!req.user.identity_number) {
      await req.user.update({ identity_number: idNum }, { transaction: t });
    }

    const property = await Property.findByPk(property_id, { transaction: t });
    if (!property || property.status !== 'PUBLISHED') {
      await t.rollback();
      return res.status(404).json({ message: 'Properti tidak ditemukan atau belum dipublikasikan.' });
    }

    const room = await Kamar.findByPk(room_id, { transaction: t });
    if (!room || room.property_id !== property.id) {
      await t.rollback();
      return res.status(404).json({ message: 'Kamar tidak ditemukan pada properti ini.' });
    }
    if (!['Tersedia', 'AVAILABLE'].includes(room.status)) {
      await t.rollback();
      return res.status(400).json({ message: 'Kamar sedang tidak tersedia (sudah dipesan atau terisi).' });
    }

    // Check overlapping active reservations
    const endDate = addMonths(check_in_date, dur);
    const conflict = await RoomReservation.findOne({
      where: {
        room_id: room.id,
        status: ['ACTIVE', 'CONFIRMED'],
        start_date: { [Op.lt]: endDate },
        end_date: { [Op.gt]: check_in_date },
      },
      transaction: t,
    });
    if (conflict) {
      await t.rollback();
      return res.status(409).json({ message: 'Kamar sudah memiliki reservasi aktif pada periode tanggal tersebut.' });
    }

    const monthlyPrice = room.harga_bulanan;
    const totalAmount = monthlyPrice * dur;

    const request = await RentalRequest.create({
      property_id: property.id,
      room_id: room.id,
      user_id: req.user.id,
      owner_id: property.owner_id,
      check_in_date,
      duration_months: dur,
      monthly_price: monthlyPrice,
      total_amount: totalAmount,
      identity_number: idNum,
      notes: notes ? notes.trim() : null,
      status: 'PENDING',
    }, { transaction: t });

    await t.commit();

    await createNotification({
      userId: property.owner_id,
      title: 'Permintaan Sewa Baru',
      message: `${req.user.full_name || req.user.email} mengajukan sewa Kamar ${room.nomor_kamar} di ${property.name} (${dur} bulan).`,
      type: 'RENTAL',
      link: '/admin/permintaan',
    });

    await logActivity({
      userId: req.user.id,
      action: 'CREATE_RENTAL_REQUEST',
      entityType: 'RentalRequest',
      entityId: request.id,
      req,
    });

    return res.status(201).json({ message: 'Pengajuan sewa berhasil dikirim!', data: request });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal mengirim pengajuan sewa', error: error.message });
  }
};

// USER: list own requests
const listMyRequests = async (req, res) => {
  try {
    await expireOverdueReservations();
    const list = await RentalRequest.findAll({
      where: { user_id: req.user.id },
      include: [
        { model: Property, as: 'property', attributes: ['id', 'name', 'city', 'slug'] },
        { model: Kamar, as: 'room', attributes: ['id', 'nomor_kamar', 'lantai', 'harga_bulanan'] },
        { model: Invoice, as: 'invoices' },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(list);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat pengajuan sewa', error: error.message });
  }
};

// USER: cancel request before payment
const cancelRentalRequest = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const request = await RentalRequest.findByPk(req.params.id, { transaction: t });
    if (!request) {
      await t.rollback();
      return res.status(404).json({ message: 'Pengajuan sewa tidak ditemukan.' });
    }
    if (request.user_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Akses ditolak.' });
    }
    if (!['PENDING', 'APPROVED'].includes(request.status)) {
      await t.rollback();
      return res.status(400).json({ message: 'Pengajuan dengan status ini tidak dapat dibatalkan.' });
    }

    const paidInv = await Invoice.findOne({
      where: { rental_request_id: request.id, status: 'PAID' },
      transaction: t,
    });
    if (paidInv) {
      await t.rollback();
      return res.status(400).json({ message: 'Tidak dapat membatalkan pengajuan yang sudah dibayar lunas.' });
    }

    await request.update({ status: 'CANCELLED' }, { transaction: t });
    await RoomReservation.update(
      { status: 'CANCELLED' },
      { where: { rental_request_id: request.id, status: 'ACTIVE' }, transaction: t }
    );
    await Invoice.update(
      { status: 'CANCELLED' },
      { where: { rental_request_id: request.id, status: ['UNPAID', 'PENDING_VERIFICATION'] }, transaction: t }
    );
    await Kamar.update(
      { status: 'Tersedia' },
      { where: { id: request.room_id, status: 'RESERVED' }, transaction: t }
    );

    await t.commit();
    await logActivity({
      userId: req.user.id,
      action: 'CANCEL_RENTAL_REQUEST',
      entityType: 'RentalRequest',
      entityId: request.id,
      req,
    });

    return res.json({ message: 'Pengajuan sewa berhasil dibatalkan.' });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal membatalkan pengajuan', error: error.message });
  }
};

// ADMIN: list incoming rental requests
const listAdminRequests = async (req, res) => {
  try {
    await expireOverdueReservations();
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { owner_id: req.user.id };
    const list = await RentalRequest.findAll({
      where,
      include: [
        { model: Property, as: 'property', attributes: ['id', 'name', 'city'] },
        { model: Kamar, as: 'room', attributes: ['id', 'nomor_kamar', 'lantai', 'status'] },
        { model: User, as: 'tenant', attributes: ['id', 'full_name', 'email', 'phone', 'identity_number', 'address'] },
        { model: Invoice, as: 'invoices' },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(list);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat permintaan sewa', error: error.message });
  }
};

// ADMIN: approve or reject rental request
const decideRentalRequest = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { decision, rejection_reason } = req.body;
    if (!['APPROVED', 'REJECTED'].includes(decision)) {
      await t.rollback();
      return res.status(400).json({ message: 'Keputusan harus APPROVED atau REJECTED!' });
    }
    if (decision === 'REJECTED' && (!rejection_reason || !rejection_reason.trim())) {
      await t.rollback();
      return res.status(400).json({ message: 'Alasan penolakan wajib diisi!' });
    }

    const request = await RentalRequest.findByPk(req.params.id, {
      include: [
        { model: Property, as: 'property' },
        { model: Kamar, as: 'room' },
      ],
      transaction: t,
    });
    if (!request) {
      await t.rollback();
      return res.status(404).json({ message: 'Permintaan sewa tidak ditemukan.' });
    }
    if (req.user.role === 'ADMIN' && request.owner_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke permintaan ini.' });
    }
    if (request.status !== 'PENDING') {
      await t.rollback();
      return res.status(400).json({ message: 'Permintaan sewa sudah diproses sebelumnya.' });
    }

    if (decision === 'REJECTED') {
      await request.update({
        status: 'REJECTED',
        rejection_reason: rejection_reason.trim(),
      }, { transaction: t });

      await t.commit();
      await createNotification({
        userId: request.user_id,
        title: 'Pengajuan Sewa Ditolak',
        message: `Pengajuan Anda untuk Kamar ${request.room?.nomor_kamar} di ${request.property?.name} ditolak. Alasan: ${rejection_reason.trim()}`,
        type: 'RENTAL',
        link: '/user/pengajuan',
      });
      return res.json({ message: 'Permintaan sewa ditolak.' });
    }

    // APPROVED: lock room as RESERVED, create reservation + invoice
    if (!['Tersedia', 'AVAILABLE'].includes(request.room.status)) {
      await t.rollback();
      return res.status(400).json({ message: 'Kamar sudah tidak tersedia!' });
    }

    const endDate = addMonths(request.check_in_date, request.duration_months);
    const conflict = await RoomReservation.findOne({
      where: {
        room_id: request.room_id,
        status: ['ACTIVE', 'CONFIRMED'],
        start_date: { [Op.lt]: endDate },
        end_date: { [Op.gt]: request.check_in_date },
      },
      transaction: t,
    });
    if (conflict) {
      await t.rollback();
      return res.status(409).json({ message: 'Terjadi bentrok reservasi aktif pada kamar ini!' });
    }

    const expirySetting = await Setting.findOne({ where: { key: 'booking_expiry_hours' }, transaction: t });
    const expiryHours = parseInt(expirySetting?.value || '24', 10) || 24;
    const expiresAt = new Date(Date.now() + expiryHours * 60 * 60 * 1000);

    await request.update({
      status: 'APPROVED',
      approved_at: new Date(),
      expires_at: expiresAt,
    }, { transaction: t });

    await request.room.update({ status: 'RESERVED' }, { transaction: t });

    await RoomReservation.create({
      rental_request_id: request.id,
      room_id: request.room_id,
      user_id: request.user_id,
      start_date: request.check_in_date,
      end_date: endDate,
      status: 'ACTIVE',
      expires_at: expiresAt,
    }, { transaction: t });

    const invoiceNum = `INV-${Date.now().toString().slice(-6)}-${request.id}`;
    const invoice = await Invoice.create({
      invoice_number: invoiceNum,
      rental_request_id: request.id,
      property_id: request.property_id,
      owner_id: request.owner_id,
      user_id: request.user_id,
      period_label: `Sewa ${request.duration_months} Bulan (${request.check_in_date})`,
      amount: request.total_amount,
      due_date: expiresAt.toISOString().split('T')[0],
      status: 'UNPAID',
    }, { transaction: t });

    await t.commit();

    await createNotification({
      userId: request.user_id,
      title: 'Pengajuan Sewa Disetujui!',
      message: `Kamar ${request.room.nomor_kamar} di ${request.property.name} telah direservasi untuk Anda. Segera selesaikan pembayaran tagihan ${invoiceNum} sebelum batas waktu.`,
      type: 'RENTAL',
      link: '/user/tagihan',
    });

    await logActivity({
      userId: req.user.id,
      action: 'APPROVE_RENTAL_REQUEST',
      entityType: 'RentalRequest',
      entityId: request.id,
      details: { invoice_id: invoice.id, expires_at: expiresAt },
      req,
    });

    return res.json({
      message: `Permintaan sewa disetujui! Kamar berstatus RESERVED dan tagihan ${invoiceNum} telah diterbitkan.`,
      invoice,
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal memproses permintaan sewa', error: error.message });
  }
};

// Contracts
const listMyContracts = async (req, res) => {
  try {
    const contracts = await RentalContract.findAll({
      where: { user_id: req.user.id },
      include: [
        { model: Property, as: 'property', attributes: ['id', 'name', 'address', 'city'] },
        { model: Kamar, as: 'room', attributes: ['id', 'nomor_kamar', 'lantai'] },
        { model: User, as: 'owner', attributes: ['id', 'full_name', 'business_name', 'phone'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(contracts);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat kontrak', error: error.message });
  }
};

const listAdminContracts = async (req, res) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { owner_id: req.user.id };
    const contracts = await RentalContract.findAll({
      where,
      include: [
        { model: Property, as: 'property', attributes: ['id', 'name', 'address', 'city'] },
        { model: Kamar, as: 'room', attributes: ['id', 'nomor_kamar', 'lantai'] },
        { model: User, as: 'tenant', attributes: ['id', 'full_name', 'email', 'phone', 'identity_number'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(contracts);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat kontrak', error: error.message });
  }
};

const terminateContract = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const contract = await RentalContract.findByPk(req.params.id, { transaction: t });
    if (!contract) {
      await t.rollback();
      return res.status(404).json({ message: 'Kontrak tidak ditemukan.' });
    }
    if (req.user.role === 'ADMIN' && contract.owner_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    await contract.update({ status: 'TERMINATED' }, { transaction: t });
    await Kamar.update({ status: 'Tersedia' }, { where: { id: contract.room_id }, transaction: t });
    await RoomReservation.update(
      { status: 'CANCELLED' },
      { where: { rental_request_id: contract.rental_request_id }, transaction: t }
    );

    await t.commit();
    await logActivity({
      userId: req.user.id,
      action: 'TERMINATE_CONTRACT',
      entityType: 'RentalContract',
      entityId: contract.id,
      req,
    });
    return res.json({ message: 'Kontrak diakhiri dan kamar kembali tersedia.' });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal mengakhiri kontrak', error: error.message });
  }
};

module.exports = {
  expireOverdueReservations,
  createRentalRequest,
  listMyRequests,
  cancelRentalRequest,
  listAdminRequests,
  decideRentalRequest,
  listMyContracts,
  listAdminContracts,
  terminateContract,
};
