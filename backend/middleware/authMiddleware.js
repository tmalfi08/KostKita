const jwt = require('jsonwebtoken');
const { User } = require('../models');

const getJwtSecret = () => process.env.JWT_SECRET || 'kostkita_uts_secret_key_2026';

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Akses ditolak. Token tidak ditemukan.' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password', 'reset_token', 'reset_token_expires'] },
    });

    if (!user) {
      return res.status(401).json({ message: 'Akun tidak ditemukan.' });
    }

    if (user.account_status === 'SUSPENDED') {
      return res.status(403).json({ message: 'Akun Anda sedang ditangguhkan (SUSPENDED). Hubungi Super Admin.' });
    }

    if (user.account_status === 'BANNED') {
      return res.status(403).json({ message: 'Akun Anda telah diblokir (BANNED) karena melanggar kebijakan.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Token tidak valid atau telah kedaluwarsa.' });
  }
};

const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password', 'reset_token', 'reset_token_expires'] },
    });
    if (user && user.account_status === 'ACTIVE') {
      req.user = user;
    }
  } catch (err) {
    // Ignore invalid optional token
  }
  next();
};

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Autentikasi diperlukan.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Anda tidak memiliki izin akses untuk fitur ini.' });
    }
    next();
  };
};

const requireVerifiedAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Autentikasi diperlukan.' });
  }
  if (req.user.role === 'SUPER_ADMIN') {
    return next();
  }
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Akses khusus Pemilik Kos (Admin).' });
  }
  if (req.user.verification_status !== 'APPROVED') {
    return res.status(403).json({
      message: 'Akun Admin Anda belum diverifikasi oleh Super Admin.',
      verification_status: req.user.verification_status,
    });
  }
  next();
};

module.exports = verifyToken;
module.exports.verifyToken = verifyToken;
module.exports.optionalAuth = optionalAuth;
module.exports.requireRole = requireRole;
module.exports.requireVerifiedAdmin = requireVerifiedAdmin;
module.exports.getJwtSecret = getJwtSecret;
