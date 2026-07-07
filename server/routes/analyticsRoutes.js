const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getDashboardStats } = require('../controllers/analyticsController');

/**
 * @route   GET /api/analytics/dashboard
 * @desc    Get dashboard analytics metrics
 * @access  Private (Admin only)
 */
router.get('/dashboard', protect, getDashboardStats);

module.exports = router;
