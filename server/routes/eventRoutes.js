const express = require('express');
const router = express.Router();
const { check, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const {
  getEvents,
  getEventBySlug,
  createEvent,
  updateEvent,
  deleteEvent
} = require('../controllers/eventController');

// Input validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

// Public route to get event details by unique slug
router.get('/:slug', getEventBySlug);

// Protected routes (Admin only)
router.use(protect);

router.route('/')
  .get(getEvents)
  .post(
    [
      check('eventName', 'Event name is required').notEmpty().trim(),
      check('eventDate', 'Event date is required').notEmpty(),
      check('eventLocation', 'Event location is required').notEmpty().trim()
    ],
    validate,
    createEvent
  );

router.route('/:id')
  .put(
    [
      check('eventName', 'Event name cannot be empty').optional().notEmpty().trim(),
      check('eventDate', 'Event date cannot be empty').optional().notEmpty(),
      check('eventLocation', 'Event location cannot be empty').optional().notEmpty().trim()
    ],
    validate,
    updateEvent
  )
  .delete(deleteEvent);

module.exports = router;
