const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/superAdminController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('SUPER_ADMIN'));

router.get('/stats', getGlobalStats);
router.get('/verifications', listAdminVerifications);
router.post('/verifications/:userId/decision', decideAdminVerification);
router.get('/users', listUsers);
router.patch('/users/:id/status', updateUserAccountStatus);
router.get('/properties', listAllProperties);
router.patch('/properties/:id/moderate', moderateProperty);
router.get('/logs', listActivityLogs);
router.get('/settings', getSettings);
router.put('/settings', updateSetting);

module.exports = router;
