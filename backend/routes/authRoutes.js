const express = require('express');
const router = express.Router();
const {
  login,
  registerUser,
  registerAdmin,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiter');
const { uploadVerificationDocs } = require('../middleware/uploadMiddleware');

router.post('/login', loginLimiter, login);
router.post('/register/user', registerLimiter, registerUser);
router.post(
  '/register/admin',
  registerLimiter,
  uploadVerificationDocs.fields([
    { name: 'identity_doc', maxCount: 1 },
    { name: 'supporting_doc', maxCount: 1 },
  ]),
  registerAdmin
);
router.post('/forgot-password', loginLimiter, forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', verifyToken, getMe);
router.put('/profile', verifyToken, updateProfile);

module.exports = router;
