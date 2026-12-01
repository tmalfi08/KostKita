const express = require('express');
const router = express.Router();
const {
  listFacilities,
  listPublicProperties,
  getPublicPropertyDetail,
  listMyProperties,
  createProperty,
  updateProperty,
  submitPropertyForReview,
  toggleArchiveProperty,
  deleteProperty,
} = require('../controllers/propertyController');
const { verifyToken, optionalAuth, requireRole, requireVerifiedAdmin } = require('../middleware/authMiddleware');
const { uploadPropertyImages } = require('../middleware/uploadMiddleware');

// Public Marketplace endpoints
router.get('/facilities', listFacilities);
router.get('/public', listPublicProperties);
router.get('/public/:idOrSlug', optionalAuth, getPublicPropertyDetail);

// Admin Property Management endpoints
router.use(verifyToken, requireRole('ADMIN', 'SUPER_ADMIN'), requireVerifiedAdmin);
router.get('/my', listMyProperties);
router.post(
  '/',
  uploadPropertyImages.fields([
    { name: 'main_image', maxCount: 1 },
    { name: 'gallery', maxCount: 5 },
  ]),
  createProperty
);
router.put(
  '/:id',
  uploadPropertyImages.fields([
    { name: 'main_image', maxCount: 1 },
    { name: 'gallery', maxCount: 5 },
  ]),
  updateProperty
);
router.patch('/:id/submit', submitPropertyForReview);
router.patch('/:id/archive', toggleArchiveProperty);
router.delete('/:id', deleteProperty);

module.exports = router;
