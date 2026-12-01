const express = require('express');
const router = express.Router();
const { getAllPenghuni, createPenghuni, updatePenghuni, deletePenghuni } = require('../controllers/penghuniController');
const { verifyToken, requireRole, requireVerifiedAdmin } = require('../middleware/authMiddleware');

router.use(verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin);

router.get('/', getAllPenghuni);
router.post('/', createPenghuni);
router.put('/:id', updatePenghuni);
router.delete('/:id', deletePenghuni);

module.exports = router;
