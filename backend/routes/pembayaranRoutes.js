const express = require('express');
const router = express.Router();
const { getAllPembayaran, createPembayaran, updatePembayaran, deletePembayaran } = require('../controllers/pembayaranController');
const { verifyToken, requireRole, requireVerifiedAdmin } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin);

router.get('/', getAllPembayaran);
router.post('/', createPembayaran);
router.put('/:id', updatePembayaran);
router.delete('/:id', deletePembayaran);

module.exports = router;
