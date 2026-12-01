const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/paymentController');
const { verifyToken, requireRole, requireVerifiedAdmin } = require('../middleware/authMiddleware');
const { uploadPaymentProof } = require('../middleware/uploadMiddleware');

// Public webhook endpoint (verified by SHA-512 signature, NEVER trust browser redirect)
router.post('/gateway/webhook', handleGatewayWebhook);

router.use(verifyToken);

// User & shared
router.get('/owner-banks/:ownerId', listOwnerBankAccounts);
router.get('/my-invoices', listMyInvoices);
router.post('/manual', uploadPaymentProof.single('proof'), submitManualPayment);
router.post('/gateway/initiate', initiateGatewayPayment);
router.post('/gateway/sandbox-simulate/:orderId', simulateSandboxPayment);
router.get('/proofs/:id', downloadPaymentProof);

// Admin
router.get('/bank-accounts', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, listMyBankAccounts);
router.post('/bank-accounts', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, createBankAccount);
router.delete('/bank-accounts/:id', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, deleteBankAccount);
router.get('/admin-invoices', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, listAdminInvoices);
router.post('/manual/:txId/verify', requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin, verifyManualPayment);

module.exports = router;
