const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const { loginAdmin } = require('../controllers/authController');

// Validation middleware helper
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate admin user
 * @access  Public
 */
router.post(
  '/login',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password is required').exists()
  ],
  validate,
  loginAdmin
);

module.exports = router;
