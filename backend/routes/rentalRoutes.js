const express = require('express');
const router = express.Router();
const {
  createRentalRequest,
  listMyRequests,
  cancelRentalRequest,
  listAdminRequests,
  decideRentalRequest,
  listMyContracts,
  listAdminContracts,
  terminateContract,
} = require('../controllers/rentalController');
const { verifyToken, requireRole, requireVerifiedAdmin } = require('../middleware/authMiddleware');

router.use(verifyToken);

// User endpoints
router.post('/requests', createRentalRequest);
router.get('/my-requests', listMyRequests);
router.patch('/requests/:id/cancel', cancelRentalRequest);
router.get('/my-contracts', listMyContracts);

// Admin endpoints
router.get('/admin-requests', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, listAdminRequests);
router.post('/requests/:id/decide', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, decideRentalRequest);
router.get('/admin-contracts', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, listAdminContracts);
router.post('/contracts/:id/terminate', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, terminateContract);

module.exports = router;
