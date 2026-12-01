const express = require('express');
const router = express.Router();
const { getAllKamar, createKamar, updateKamar, deleteKamar } = require('../controllers/kamarController');
const { verifyToken, requireRole, requireVerifiedAdmin } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin);

router.get('/', getAllKamar);
router.post('/', createKamar);
router.put('/:id', updateKamar);
router.delete('/:id', deleteKamar);

module.exports = router;
