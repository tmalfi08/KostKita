const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/supportController');
const { verifyToken, requireRole, requireVerifiedAdmin } = require('../middleware/authMiddleware');

// Public reviews read
router.get('/reviews/property/:propertyId', getPropertyReviews);

router.use(verifyToken);

// Notifications
router.get('/notifications', getMyNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

// Reviews
router.post('/reviews', createReview);
router.post('/reviews/:id/reply', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, replyReview);

// Reports / Pengaduan
router.post('/reports', createReport);
router.get('/reports/my', listMyReports);
router.get('/reports/admin', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, listAdminReports);
router.get('/reports/all', requireRole('SUPER_ADMIN'), listAdminReports);
router.patch('/reports/:id/respond', requireRole('ADMIN', 'SUPER_ADMIN'), respondReport);

// Financial & Occupancy Report + Export
router.get('/admin-report', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, getAdminFinancialReport);
router.get('/admin-report/export', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, exportAdminReportCsv);

module.exports = router;
