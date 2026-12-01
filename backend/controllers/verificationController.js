const path = require('path');
const fs = require('fs');
const { AdminVerification, VerificationDocument, User, sequelize } = require('../models');
const { privateVerificationDir } = require('../middleware/uploadMiddleware');
const { logActivity, notifySuperAdmins } = require('../utils/auditLogger');

const getMyVerificationStatus = async (req, res) => {
  try {
    const verifications = await AdminVerification.findAll({
      where: { user_id: req.user.id },
      include: [
        { model: VerificationDocument, as: 'documents' },
        { model: User, as: 'reviewer', attributes: ['id', 'full_name', 'username'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    const documents = await VerificationDocument.findAll({
      where: { user_id: req.user.id },
      order: [['createdAt', 'DESC']],
    });

    return res.json({
      verification_status: req.user.verification_status,
      account_status: req.user.account_status,
      business_name: req.user.business_name,
      identity_number: req.user.identity_number,
      address: req.user.address,
      verifications,
      documents,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memuat status verifikasi', error: error.message });
  }
};

const resubmitVerification = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    if (req.user.role !== 'ADMIN') {
      await t.rollback();
      return res.status(403).json({ message: 'Hanya pemilik kos yang dapat mengajukan verifikasi.' });
    }

    const { business_name, address, identity_number, notes } = req.body;
    const updates = { verification_status: 'PENDING_VERIFICATION' };
    if (business_name) updates.business_name = business_name.trim();
    if (address) updates.address = address.trim();
    if (identity_number) updates.identity_number = identity_number.trim();

    await req.user.update(updates, { transaction: t });

    const verification = await AdminVerification.create({
      user_id: req.user.id,
      status: 'PENDING_VERIFICATION',
      notes: notes ? notes.trim() : 'Pengajuan ulang dokumen verifikasi.',
    }, { transaction: t });

    const files = req.files || {};
    const docTypes = [
      { field: 'identity_doc', type: 'KTP' },
      { field: 'supporting_doc', type: 'OWNERSHIP_PROOF' },
    ];

    for (const item of docTypes) {
      const fileArr = files[item.field];
      if (fileArr && fileArr[0]) {
        const f = fileArr[0];
        await VerificationDocument.create({
          user_id: req.user.id,
          verification_id: verification.id,
          document_type: item.type,
          file_path: f.filename,
          original_name: f.originalname,
          mime_type: f.mimetype,
          file_size: f.size,
        }, { transaction: t });
      }
    }

    await t.commit();

    await notifySuperAdmins({
      title: 'Pengajuan Ulang Verifikasi Admin',
      message: `${req.user.full_name || req.user.email} mengajukan ulang dokumen verifikasi.`,
      type: 'VERIFICATION',
      link: '/super-admin/verifikasi',
    });

    await logActivity({
      userId: req.user.id,
      action: 'RESUBMIT_ADMIN_VERIFICATION',
      entityType: 'AdminVerification',
      entityId: verification.id,
      req,
    });

    return res.json({
      message: 'Dokumen verifikasi berhasil dikirim ulang. Menunggu peninjauan Super Admin.',
      verification_status: 'PENDING_VERIFICATION',
    });
  } catch (error) {
    await t.rollback();
    return res.status(500).json({ message: 'Gagal mengirim ulang dokumen', error: error.message });
  }
};

const downloadPrivateDocument = async (req, res) => {
  try {
    const doc = await VerificationDocument.findByPk(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Dokumen tidak ditemukan.' });
    }

    // Strict access control: only owner or SUPER_ADMIN
    if (req.user.role !== 'SUPER_ADMIN' && doc.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Anda tidak memiliki izin mengakses dokumen ini.' });
    }

    const fullPath = path.join(privateVerificationDir, path.basename(doc.file_path));
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ message: 'File dokumen tidak ditemukan di penyimpanan.' });
    }

    if (doc.mime_type) res.setHeader('Content-Type', doc.mime_type);
    return res.sendFile(fullPath);
  } catch (error) {
    return res.status(500).json({ message: 'Gagal mengunduh dokumen', error: error.message });
  }
};

module.exports = {
  getMyVerificationStatus,
  resubmitVerification,
  downloadPrivateDocument,
};
