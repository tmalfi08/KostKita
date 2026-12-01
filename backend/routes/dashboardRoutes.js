const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/dashboardController');
const { verifyToken, requireRole, requireVerifiedAdmin } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin);
router.get('/', getDashboardStats);

module.exports = router;
