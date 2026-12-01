const express = require('express');
const router = express.Router();
const {
  getMyVerificationStatus,
  resubmitVerification,
  downloadPrivateDocument,
} = require('../controllers/verificationController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');
const { uploadVerificationDocs } = require('../middleware/uploadMiddleware');

router.get('/my-status', verifyToken, requireRole('ADMIN'), getMyVerificationStatus);
router.post(
  '/resubmit',
  verifyToken,
  requireRole('ADMIN'),
  uploadVerificationDocs.fields([
    { name: 'identity_doc', maxCount: 1 },
    { name: 'supporting_doc', maxCount: 1 },
  ]),
  resubmitVerification
);
router.get('/documents/:id', verifyToken, downloadPrivateDocument);

module.exports = router;
