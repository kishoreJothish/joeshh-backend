const express = require('express');
const { body } = require('express-validator');
const {
  submitContact,
  getContacts,
  updateContactStatus,
  deleteContact,
} = require('../controllers/contactController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router();

// ── Validation ────────────────────────────────────────────────────────────
const contactValidation = [
  body('firstName')
    .trim()
    .notEmpty().withMessage('First name is required')
    .isLength({ max: 50 }).withMessage('First name too long'),
  body('lastName')
    .trim()
    .notEmpty().withMessage('Last name is required')
    .isLength({ max: 50 }).withMessage('Last name too long'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email')
    .normalizeEmail(),
  body('phone')
    .optional()
    .isMobilePhone().withMessage('Please enter a valid phone number'),
  body('message')
    .optional()
    .isLength({ max: 1000 }).withMessage('Message cannot exceed 1000 characters'),
  body('interestedIn')
    .optional()
    .isIn([
      'Personal Training',
      'Weight Loss Program',
      'Strength Training',
      'Group Classes',
      'Membership Plans',
      'Free Trial Session',
    ]).withMessage('Invalid interest option'),
];

// ── Public ────────────────────────────────────────────────────────────────
// Optionally attach user if logged in (non-blocking)
router.post('/', contactValidation, (req, res, next) => {
  // Soft auth: attach user if token present, don't block if not
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const jwt = require('jsonwebtoken');
    try {
      const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
      req.user = { _id: decoded.id };
    } catch (_) {
      // Token invalid — proceed as guest
    }
  }
  next();
}, submitContact);

// ── Admin only ────────────────────────────────────────────────────────────
router.get('/',           protect, restrictTo('admin'), getContacts);
router.patch('/:id/status', protect, restrictTo('admin'), updateContactStatus);
router.delete('/:id',     protect, restrictTo('admin'), deleteContact);

module.exports = router;
