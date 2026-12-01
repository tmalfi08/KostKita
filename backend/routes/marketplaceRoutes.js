const express = require('express');
const router = express.Router();
const {
  getFavorites,
  toggleFavorite,
  getUserDashboardSummary,
} = require('../controllers/marketplaceController');
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);

router.get('/favorites', getFavorites);
router.post('/favorites/:propertyId', toggleFavorite);
router.get('/user-dashboard', getUserDashboardSummary);

module.exports = router;
