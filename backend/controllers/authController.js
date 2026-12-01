const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { User, AdminVerification, VerificationDocument, sequelize } = require('../models');
const { getJwtSecret } = require('../middleware/authMiddleware');
const { logActivity, notifySuperAdmins } = require('../utils/auditLogger');

const sanitizeUser = (user) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  full_name: user.full_name,
  phone: user.phone,
  role: user.role,
  verification_status: user.verification_status,
  account_status: user.account_status,
  business_name: user.business_name,
  address: user.address,
  identity_number: user.identity_number,
  avatar_url: user.avatar_url,
  last_login_at: user.last_login_at,
});

const login = async (req, res) => {
  try {
    const { identifier, username, email, password, remember_me } = req.body;
    const loginKey = (identifier || username || email || '').trim();

    if (!loginKey || !password) {
      return res.status(400).json({ message: 'Email/Username dan Password wajib diisi!' });
    }

    const user = await User.findOne({
      where: {
        [Op.or]: [{ username: loginKey }, { email: loginKey.toLowerCase() }],
      },
    });

    if (!user) {
      return res.status(401).json({ message: 'Email/Username atau Password salah!' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await logActivity({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entityType: 'User',
        entityId: user.id,
        details: 'Invalid password attempt',
        req,
      });
      return res.status(401).json({ message: 'Email/Username atau Password salah!' });
    }

    if (user.account_status === 'SUSPENDED') {
      return res.status(403).json({ message: 'Akun Anda sedang ditangguhkan (SUSPENDED). Hubungi Super Admin.' });
    }
    if (user.account_status === 'BANNED') {
      return res.status(403).json({ message: 'Akun Anda telah diblokir (BANNED) karena melanggar kebijakan.' });
    }

    await user.update({ last_login_at: new Date() });

    const expiresIn = remember_me ? '7d' : '1d';
    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, role: user.role },
      getJwtSecret(),
      { expiresIn }
    );

    await logActivity({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'User',
      entityId: user.id,
      details: `Role: ${user.role}`,
      req,
    });

    return res.json({
      message: 'Login berhasil',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan pada server', error: error.message });
  }
};

const registerUser = async (req, res) => {
  try {
    const { full_name, email, phone, password, confirm_password } = req.body;

    if (!full_name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Nama lengkap, email, nomor telepon, dan password wajib diisi!' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password minimal 6 karakter!' });
    }
    if (confirm_password !== undefined && password !== confirm_password) {
      return res.status(400).json({ message: 'Konfirmasi password tidak cocok!' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({ message: 'Email sudah terdaftar!' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const username = normalizedEmail.split('@')[0] + '_' + Math.floor(1000 + Math.random() * 9000);

    const newUser = await User.create({
      username,
      email: normalizedEmail,
      password: hashedPassword,
      full_name: full_name.trim(),
      phone: phone.trim(),
      role: 'USER',
      verification_status: 'APPROVED',
      account_status: 'ACTIVE',
    });

    const token = jwt.sign(
      { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role },
      getJwtSecret(),
      { expiresIn: '1d' }
    );

    await logActivity({
      userId: newUser.id,
      action: 'REGISTER_USER',
      entityType: 'User',
      entityId: newUser.id,
      details: `User registered: ${normalizedEmail}`,
      req,
    });

    return res.status(201).json({
      message: 'Registrasi pencari kos berhasil! Akun Anda langsung aktif.',
      token,
      user: sanitizeUser(newUser),
    });
  } catch (error) {
    console.error('Register user error:', error);
    return res.status(500).json({ message: 'Gagal mendaftar', error: error.message });
  }
};

const registerAdmin = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      full_name,
      email,
      phone,
      password,
      confirm_password,
      business_name,
      address,
      identity_number,
    } = req.body;

    if (!full_name || !email || !phone || !password || !business_name || !address || !identity_number) {
      await t.rollback();
      return res.status(400).json({ message: 'Semua data profil dan usaha pemilik kos wajib diisi!' });
    }
    if (password.length < 6) {
      await t.rollback();
      return res.status(400).json({ message: 'Password minimal 6 karakter!' });
    }
    if (confirm_password !== undefined && password !== confirm_password) {
      await t.rollback();
      return res.status(400).json({ message: 'Konfirmasi password tidak cocok!' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ where: { email: normalizedEmail }, transaction: t });
    if (existing) {
      await t.rollback();
      return res.status(409).json({ message: 'Email sudah terdaftar!' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const username = 'owner_' + normalizedEmail.split('@')[0] + '_' + Math.floor(1000 + Math.random() * 9000);

    const newAdmin = await User.create({
      username,
      email: normalizedEmail,
      password: hashedPassword,
      full_name: full_name.trim(),
      phone: phone.trim(),
      role: 'ADMIN',
      verification_status: 'PENDING_VERIFICATION',
      account_status: 'ACTIVE',
      business_name: business_name.trim(),
      address: address.trim(),
      identity_number: identity_number.trim(),
    }, { transaction: t });

    const verification = await AdminVerification.create({
      user_id: newAdmin.id,
      status: 'PENDING_VERIFICATION',
      notes: 'Pendaftaran pemilik kos baru melalui form registrasi.',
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
          user_id: newAdmin.id,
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
      title: 'Pendaftaran Pemilik Kos Baru',
      message: `${full_name.trim()} (${business_name.trim()}) mendaftar sebagai Admin dan menunggu verifikasi.`,
      type: 'VERIFICATION',
      link: '/super-admin/verifikasi',
    });

    await logActivity({
      userId: newAdmin.id,
      action: 'REGISTER_ADMIN',
      entityType: 'AdminVerification',
      entityId: verification.id,
      details: `Admin registration pending verification: ${normalizedEmail}`,
      req,
    });

    const token = jwt.sign(
      { id: newAdmin.id, username: newAdmin.username, email: newAdmin.email, role: newAdmin.role },
      getJwtSecret(),
      { expiresIn: '1d' }
    );

    return res.status(201).json({
      message: 'Registrasi pemilik kos berhasil! Menunggu verifikasi Super Admin.',
      token,
      user: sanitizeUser(newAdmin),
    });
  } catch (error) {
    await t.rollback();
    console.error('Register admin error:', error);
    return res.status(500).json({ message: 'Gagal mendaftar sebagai pemilik kos', error: error.message });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email wajib diisi!' });
    }
    const user = await User.findOne({ where: { email: email.trim().toLowerCase() } });
    if (!user) {
      // Generic message to prevent email enumeration
      return res.json({ message: 'Jika email terdaftar, instruksi reset password telah dibuat.' });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000);
    await user.update({ reset_token: rawToken, reset_token_expires: expires });

    await logActivity({
      userId: user.id,
      action: 'FORGOT_PASSWORD_REQUEST',
      entityType: 'User',
      entityId: user.id,
      req,
    });

    return res.json({
      message: 'Token reset password berhasil dibuat (simulasi email lokal).',
      reset_token_preview: process.env.NODE_ENV !== 'production' ? rawToken : undefined,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memproses lupa password', error: error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, new_password } = req.body;
    if (!token || !new_password || new_password.length < 6) {
      return res.status(400).json({ message: 'Token dan password baru (min 6 karakter) wajib diisi!' });
    }

    const user = await User.findOne({
      where: {
        reset_token: token,
        reset_token_expires: { [Op.gt]: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({ message: 'Token reset tidak valid atau sudah kedaluwarsa.' });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);
    await user.update({
      password: hashedPassword,
      reset_token: null,
      reset_token_expires: null,
    });

    await logActivity({
      userId: user.id,
      action: 'RESET_PASSWORD',
      entityType: 'User',
      entityId: user.id,
      req,
    });

    return res.json({ message: 'Password berhasil diperbarui. Silakan login kembali.' });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal mereset password', error: error.message });
  }
};

const getMe = async (req, res) => {
  try {
    return res.json(sanitizeUser(req.user));
  } catch (error) {
    return res.status(500).json({ message: 'Terjadi kesalahan pada server', error: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { full_name, phone, address, business_name, identity_number } = req.body;
    const updates = {};
    if (full_name !== undefined) updates.full_name = full_name.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (address !== undefined) updates.address = address.trim();
    if (req.user.role === 'ADMIN' && business_name !== undefined) updates.business_name = business_name.trim();
    if (identity_number !== undefined) updates.identity_number = identity_number.trim();

    await req.user.update(updates);
    await logActivity({
      userId: req.user.id,
      action: 'UPDATE_PROFILE',
      entityType: 'User',
      entityId: req.user.id,
      req,
    });

    return res.json({ message: 'Profil berhasil diperbarui', user: sanitizeUser(req.user) });
  } catch (error) {
    return res.status(500).json({ message: 'Gagal memperbarui profil', error: error.message });
  }
};

module.exports = {
  login,
  registerUser,
  registerAdmin,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
};
