const express = require('express');
const router = express.Router();
const Event = require('../models/Event');

/**
 * @route   GET /api/qr/:eventId
 * @desc    Get QR code for an event
 * @access  Public
 */
router.get('/:eventId', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    res.json({ success: true, qrCode: event.qrCode });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
