const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const {
  BankAccount,
  Invoice,
  PaymentTransaction,
  PaymentProof,
  PaymentGatewayTransaction,
  RentalRequest,
  RoomReservation,
  RentalContract,
  Property,
  Kamar,
  Penghuni,
  Pembayaran,
  User,
  sequelize,
} = require('../models');
const { privatePaymentDir } = require('../middleware/uploadMiddleware');
const { logActivity, createNotification } = require('../utils/auditLogger');

const addMonths = (dateStr, months) => {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
};

// Shared atomic settlement helper (used by manual approval & verified gateway webhook)
const settleInvoicePayment = async ({ invoice, tx, verifierId = null, transaction }) => {
  await tx.update(
    {
      payment_status: 'PAID',
      paid_at: new Date(),
      ...(verifierId ? { verified_by: verifierId } : {}),
    },
    { transaction }
  );

  await invoice.update({ status: 'PAID' }, { transaction });

  if (invoice.rental_request_id) {
    const reqObj = await RentalRequest.findByPk(invoice.rental_request_id, {
      include: [
        { model: Property, as: 'property' },
        { model: Kamar, as: 'room' },
        { model: User, as: 'tenant' },
      ],
      transaction,
    });

    if (reqObj) {
      await RoomReservation.update(
        { status: 'CONFIRMED' },
        { where: { rental_request_id: reqObj.id }, transaction }
      );

      // Create Contract if not already created
      let contract = await RentalContract.findOne({
        where: { rental_request_id: reqObj.id },
        transaction,
      });

      if (!contract) {
        const endDate = addMonths(reqObj.check_in_date, reqObj.duration_months);
        contract = await RentalContract.create({
          contract_number: `KTR-${Date.now().toString().slice(-6)}-${reqObj.id}`,
          rental_request_id: reqObj.id,
          property_id: reqObj.property_id,
          room_id: reqObj.room_id,
          user_id: reqObj.user_id,
          owner_id: reqObj.owner_id,
          start_date: reqObj.check_in_date,
          end_date: endDate,
          duration_months: reqObj.duration_months,
          monthly_price: reqObj.monthly_price,
          total_amount: reqObj.total_amount,
          payment_terms: 'Pembayaran sewa lunas sesuai invoice.',
          rules_snapshot: reqObj.property?.rules || null,
          status: 'ACTIVE',
        }, { transaction });

        await invoice.update({ contract_id: contract.id }, { transaction });
      }

      // Sync with UTS Penghuni & Pembayaran tables
      let penghuni = await Penghuni.findOne({
        where: { user_id: reqObj.user_id, kamar_id: reqObj.room_id },
        transaction,
      });
      if (!penghuni) {
        penghuni = await Penghuni.create({
          property_id: reqObj.property_id,
          owner_id: reqObj.owner_id,
          user_id: reqObj.user_id,
          nama: reqObj.tenant?.full_name || 'Penghuni',
          no_hp: reqObj.tenant?.phone || '-',
          alamat: reqObj.tenant?.address || '-',
          kamar_id: reqObj.room_id,
          tanggal_masuk: reqObj.check_in_date,
        }, { transaction });
      }

      await Pembayaran.create({
        property_id: reqObj.property_id,
        owner_id: reqObj.owner_id,
        user_id: reqObj.user_id,
        penghuni_id: penghuni.id,
        bulan: invoice.period_label,
        tanggal_bayar: new Date().toISOString().split('T')[0],
        jumlah: invoice.amount,
        status: 'Lunas',
      }, { transaction });

      // Update room to OCCUPIED if check-in date <= today
      const today = new Date().toISOString().split('T')[0];
      if (reqObj.check_in_date <= today) {
        await Kamar.update({ status: 'OCCUPIED' }, { where: { id: reqObj.room_id }, transaction });
      }
    }
  }
};

// Bank Accounts (Admin)
const listMyBankAccounts = async (req, res) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { owner_id: req.user.id };
    const banks = await BankAccount.findAll({ where, order: [['id', 'ASC']] });
    return res.json(banks);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat rekening', error: error.message });
  }
};

const listOwnerBankAccounts = async (req, res) => {
  try {
    const banks = await BankAccount.findAll({
      where: { owner_id: req.params.ownerId, is_active: true },
    });
    return res.json(banks);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat rekening pemilik', error: error.message });
  }
};

const createBankAccount = async (req, res) => {
  try {
    const { bank_name, account_number, account_holder } = req.body;
    if (!bank_name || !account_number || !account_holder) {
      return res.status(400).json({ message: 'Nama bank, nomor rekening, dan atas nama wajib diisi!' });
    }
    const bank = await BankAccount.create({
      owner_id: req.user.id,
      bank_name: bank_name.trim(),
      account_number: account_number.trim(),
      account_holder: account_holder.trim(),
    });
    return res.status(201).json({ message: 'Rekening berhasil ditambahkan', data: bank });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal menambah rekening', error: error.message });
  }
};

const deleteBankAccount = async (req, res) => {
  try {
    const bank = await BankAccount.findByPk(req.params.id);
    if (!bank) return res.status(404).json({ message: 'Rekening tidak ditemukan' });
    if (req.user.role === 'ADMIN' && bank.owner_id !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }
    await bank.destroy();
    return res.json({ message: 'Rekening dihapus' });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal menghapus rekening', error: error.message });
  }
};

// Invoices
const listMyInvoices = async (req, res) => {
  try {
    const invoices = await Invoice.findAll({
      where: { user_id: req.user.id },
      include: [
        { model: Property, as: 'property', attributes: ['id', 'name', 'owner_id'] },
        {
          model: PaymentTransaction,
          as: 'transactions',
          include: [
            { model: PaymentProof, as: 'proofs' },
            { model: PaymentGatewayTransaction, as: 'gatewayTransaction' },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(invoices);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat tagihan', error: error.message });
  }
};

const listAdminInvoices = async (req, res) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { owner_id: req.user.id };
    const invoices = await Invoice.findAll({
      where,
      include: [
        { model: Property, as: 'property', attributes: ['id', 'name'] },
        { model: User, as: 'tenant', attributes: ['id', 'full_name', 'email', 'phone'] },
        {
          model: PaymentTransaction,
          as: 'transactions',
          include: [
            { model: PaymentProof, as: 'proofs' },
            { model: PaymentGatewayTransaction, as: 'gatewayTransaction' },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.json(invoices);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat tagihan admin', error: error.message });
  }
};

// USER: Submit Manual Payment Proof
const submitManualPayment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { invoice_id } = req.body;
    if (!invoice_id) {
      await t.rollback();
      return res.status(400).json({ message: 'ID Invoice wajib diisi!' });
    }
    if (!req.file) {
      await t.rollback();
      return res.status(400).json({ message: 'Bukti transfer wajib diunggah!' });
    }

    const invoice = await Invoice.findByPk(invoice_id, { transaction: t });
    if (!invoice) {
      await t.rollback();
      return res.status(404).json({ message: 'Invoice tidak ditemukan.' });
    }
    if (invoice.user_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke tagihan ini.' });
    }
    if (invoice.status === 'PAID') {
      await t.rollback();
      return res.status(400).json({ message: 'Tagihan ini sudah lunas!' });
    }
    if (invoice.status === 'PENDING_VERIFICATION') {
      await t.rollback();
      return res.status(400).json({ message: 'Pembayaran manual Anda sedang menunggu verifikasi Admin.' });
    }

    const paymentRef = `MAN-${Date.now()}-${invoice.id}`;
    const tx = await PaymentTransaction.create({
      invoice_id: invoice.id,
      user_id: req.user.id,
      property_id: invoice.property_id,
      owner_id: invoice.owner_id,
      payment_method: 'MANUAL_TRANSFER',
      payment_reference: paymentRef,
      amount: invoice.amount,
      payment_status: 'PENDING_VERIFICATION',
      idempotency_key: `manual-${invoice.id}-${Date.now()}`,
    }, { transaction: t });

    await PaymentProof.create({
      payment_transaction_id: tx.id,
      file_path: req.file.filename,
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      file_size: req.file.size,
    }, { transaction: t });

    await invoice.update({ status: 'PENDING_VERIFICATION' }, { transaction: t });
    await t.commit();

    await createNotification({
      userId: invoice.owner_id,
      title: 'Pembayaran Manual Baru',
      message: `${req.user.full_name || req.user.email} mengunggah bukti transfer untuk ${invoice.invoice_number}.`,
      type: 'PAYMENT',
      link: '/admin/tagihan',
    });

    await logActivity({
      userId: req.user.id,
      action: 'SUBMIT_MANUAL_PAYMENT',
      entityType: 'PaymentTransaction',
      entityId: tx.id,
      req,
    });

    return res.status(201).json({ message: 'Bukti pembayaran berhasil diunggah. Menunggu verifikasi pemilik kos.', data: tx });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal mengirim bukti pembayaran', error: error.message });
  }
};

// ADMIN: Verify Manual Payment
const verifyManualPayment = async (req, res) => {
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

    const tx = await PaymentTransaction.findByPk(req.params.txId, { transaction: t });
    if (!tx) {
      await t.rollback();
      return res.status(404).json({ message: 'Transaksi pembayaran tidak ditemukan.' });
    }
    if (req.user.role === 'ADMIN' && tx.owner_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Akses ditolak.' });
    }
    if (tx.payment_status !== 'PENDING_VERIFICATION') {
      await t.rollback();
      return res.status(400).json({ message: 'Transaksi ini sudah diverifikasi sebelumnya.' });
    }

    const invoice = await Invoice.findByPk(tx.invoice_id, { transaction: t });

    if (decision === 'APPROVED') {
      await settleInvoicePayment({ invoice, tx, verifierId: req.user.id, transaction: t });
      await t.commit();

      await createNotification({
        userId: tx.user_id,
        title: 'Pembayaran Diverifikasi!',
        message: `Pembayaran untuk ${invoice.invoice_number} telah disetujui. Kontrak sewa Anda sudah diterbitkan.`,
        type: 'PAYMENT',
        link: '/user/kontrak',
      });
      await logActivity({
        userId: req.user.id,
        action: 'VERIFY_MANUAL_PAYMENT_APPROVED',
        entityType: 'PaymentTransaction',
        entityId: tx.id,
        req,
      });
      return res.json({ message: 'Pembayaran disetujui! Kontrak sewa berhasil diterbitkan.' });
    }

    // REJECTED
    await tx.update({
      payment_status: 'REJECTED',
      verified_by: req.user.id,
      rejection_reason: rejection_reason.trim(),
    }, { transaction: t });
    await invoice.update({ status: 'UNPAID' }, { transaction: t });
    await t.commit();

    await createNotification({
      userId: tx.user_id,
      title: 'Pembayaran Ditolak',
      message: `Pembayaran untuk ${invoice.invoice_number} ditolak. Alasan: ${rejection_reason.trim()}. Silakan unggah ulang bukti transfer yang valid.`,
      type: 'PAYMENT',
      link: '/user/tagihan',
    });
    await logActivity({
      userId: req.user.id,
      action: 'VERIFY_MANUAL_PAYMENT_REJECTED',
      entityType: 'PaymentTransaction',
      entityId: tx.id,
      details: rejection_reason,
      req,
    });

    return res.json({ message: 'Pembayaran ditolak. User dapat mengunggah ulang bukti transfer.' });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal memverifikasi pembayaran', error: error.message });
  }
};

// Download private payment proof
const downloadPaymentProof = async (req, res) => {
  try {
    const proof = await PaymentProof.findByPk(req.params.id, {
      include: [{ model: PaymentTransaction, as: 'transaction' }],
    });
    if (!proof) return res.status(404).json({ message: 'Bukti tidak ditemukan.' });

    const tx = proof.transaction;
    if (req.user.role !== 'SUPER_ADMIN' && req.user.id !== tx.user_id && req.user.id !== tx.owner_id) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    const fullPath = path.join(privatePaymentDir, path.basename(proof.file_path));
    if (!fs.existsSync(fullPath)) return res.status(404).json({ message: 'File tidak ditemukan.' });
    if (proof.mime_type) res.setHeader('Content-Type', proof.mime_type);
    return res.sendFile(fullPath);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat bukti pembayaran', error: error.message });
  }
};

// GATEWAY: Initiate Payment (Midtrans Sandbox / Local Sandbox)
const initiateGatewayPayment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { invoice_id, channel } = req.body; // channel: 'QRIS' | 'VA'
    const invoice = await Invoice.findByPk(invoice_id, { transaction: t });
    if (!invoice) {
      await t.rollback();
      return res.status(404).json({ message: 'Invoice tidak ditemukan.' });
    }
    if (invoice.user_id !== req.user.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Akses ditolak.' });
    }
    if (invoice.status === 'PAID') {
      await t.rollback();
      return res.status(400).json({ message: 'Tagihan ini sudah lunas!' });
    }

    const orderId = `KK-${invoice.id}-${Date.now()}`;
    const method = channel === 'QRIS' ? 'GATEWAY_QRIS' : 'GATEWAY_VA';

    const tx = await PaymentTransaction.create({
      invoice_id: invoice.id,
      user_id: req.user.id,
      property_id: invoice.property_id,
      owner_id: invoice.owner_id,
      payment_method: method,
      payment_reference: orderId,
      amount: invoice.amount,
      payment_status: 'PENDING',
      gateway_reference: orderId,
      idempotency_key: `gw-${invoice.id}-${Date.now()}`,
    }, { transaction: t });

    const vaNumber = channel === 'VA' ? `8808${String(invoice.id).padStart(4, '0')}${Math.floor(1000 + Math.random() * 9000)}` : null;
    const qrisUrl = channel === 'QRIS' ? `SANDBOX-QRIS://${orderId}?amount=${invoice.amount}` : null;

    const gwTx = await PaymentGatewayTransaction.create({
      payment_transaction_id: tx.id,
      provider: 'MIDTRANS_SANDBOX',
      order_id: orderId,
      gross_amount: invoice.amount,
      payment_type: channel || 'VA',
      transaction_status: 'pending',
      va_number: vaNumber,
      qris_url: qrisUrl,
    }, { transaction: t });

    await t.commit();
    return res.status(201).json({
      message: 'Transaksi payment gateway sandbox berhasil dibuat.',
      transaction: tx,
      gateway: gwTx,
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal membuat transaksi gateway', error: error.message });
  }
};

// GATEWAY WEBHOOK (with SHA-512 signature verification & idempotency)
const handleGatewayWebhook = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { order_id, status_code, gross_amount, transaction_status, signature_key } = req.body;
    if (!order_id || !status_code || !gross_amount || !transaction_status) {
      await t.rollback();
      return res.status(400).json({ message: 'Payload webhook tidak lengkap.' });
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY || 'kostkita_sandbox_key';
    const expectedSig = crypto
      .createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest('hex');

    if (signature_key !== expectedSig) {
      await t.rollback();
      await logActivity({
        action: 'INVALID_WEBHOOK_SIGNATURE',
        entityType: 'PaymentGatewayTransaction',
        details: { order_id },
        req,
      });
      return res.status(403).json({ message: 'Signature webhook tidak valid!' });
    }

    const gwTx = await PaymentGatewayTransaction.findOne({ where: { order_id }, transaction: t });
    if (!gwTx) {
      await t.rollback();
      return res.status(404).json({ message: 'Transaksi gateway tidak ditemukan.' });
    }

    if (parseInt(gross_amount, 10) !== gwTx.gross_amount) {
      await t.rollback();
      return res.status(400).json({ message: 'Nominal webhook tidak sesuai dengan tagihan!' });
    }

    const tx = await PaymentTransaction.findByPk(gwTx.payment_transaction_id, { transaction: t });
    const invoice = await Invoice.findByPk(tx.invoice_id, { transaction: t });

    // Idempotency guard: if already PAID, ignore duplicate settlement
    if (tx.payment_status === 'PAID' && ['settlement', 'capture'].includes(transaction_status)) {
      await t.commit();
      return res.json({ message: 'Webhook sudah diproses sebelumnya (idempotent).' });
    }

    await gwTx.update({
      transaction_status,
      signature_key,
      raw_payload: JSON.stringify(req.body),
    }, { transaction: t });

    if (['settlement', 'capture'].includes(transaction_status)) {
      await settleInvoicePayment({ invoice, tx, transaction: t });
      await t.commit();
      await createNotification({
        userId: tx.user_id,
        title: 'Pembayaran Gateway Berhasil!',
        message: `Pembayaran ${invoice.invoice_number} melalui ${tx.payment_method} berhasil. Kontrak Anda aktif.`,
        type: 'PAYMENT',
        link: '/user/kontrak',
      });
      await createNotification({
        userId: tx.owner_id,
        title: 'Pembayaran Gateway Diterima',
        message: `Pembayaran ${invoice.invoice_number} sebesar Rp ${invoice.amount.toLocaleString('id-ID')} telah lunas via gateway.`,
        type: 'PAYMENT',
        link: '/admin/tagihan',
      });
    } else if (['expire', 'cancel', 'deny'].includes(transaction_status)) {
      const mapped = transaction_status === 'expire' ? 'EXPIRED' : 'FAILED';
      await tx.update({ payment_status: mapped }, { transaction: t });
      await t.commit();
    } else {
      await t.commit();
    }

    return res.json({ message: 'Webhook diproses.', status: transaction_status });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal memproses webhook', error: error.message });
  }
};

// Sandbox Simulator helper for local testing (computes valid SHA-512 signature & calls webhook logic)
const simulateSandboxPayment = async (req, res) => {
  if (process.env.MIDTRANS_IS_PRODUCTION === 'true') {
    return res.status(403).json({ message: 'Simulasi hanya tersedia di mode Sandbox.' });
  }
  const gwTx = await PaymentGatewayTransaction.findOne({ where: { order_id: req.params.orderId } });
  if (!gwTx) return res.status(404).json({ message: 'Order tidak ditemukan.' });

  const serverKey = process.env.MIDTRANS_SERVER_KEY || 'kostkita_sandbox_key';
  const statusCode = '200';
  const grossAmount = String(gwTx.gross_amount);
  const sig = crypto.createHash('sha512').update(`${gwTx.order_id}${statusCode}${grossAmount}${serverKey}`).digest('hex');

  req.body = {
    order_id: gwTx.order_id,
    status_code: statusCode,
    gross_amount: grossAmount,
    transaction_status: req.body?.transaction_status || 'settlement',
    signature_key: sig,
  };
  return handleGatewayWebhook(req, res);
};

module.exports = {
  listMyBankAccounts,
  listOwnerBankAccounts,
  createBankAccount,
  deleteBankAccount,
  listMyInvoices,
  listAdminInvoices,
  submitManualPayment,
  verifyManualPayment,
  downloadPaymentProof,
  initiateGatewayPayment,
  handleGatewayWebhook,
  simulateSandboxPayment,
};
