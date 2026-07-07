const Event = require('../models/Event');
const Photo = require('../models/Photo');
const { generateQRCode } = require('../utils/qrGenerator');
const fs = require('fs');
const path = require('path');

// Helper to generate a URL-friendly slug
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
    .replace(/\-\-+/g, '-')         // Replace multiple - with single -
    .replace(/^-+/, '')             // Trim - from start
    .replace(/-+$/, '');            // Trim - from end
};

/**
 * @desc    Get all events (Admin dashboard)
 * @route   GET /api/events
 * @access  Private
 */
const getEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ createdBy: req.admin._id }).sort({ createdAt: -1 });
    
    // Check expiration dynamically and add a virtual or direct flag
    const now = new Date();
    const formattedEvents = events.map(event => {
      const isExpired = event.expiresAt ? new Date(event.expiresAt) < now : false;
      return {
        ...event.toObject(),
        isExpired
      };
    });

    res.json({ success: true, count: formattedEvents.length, data: formattedEvents });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single event by uniqueSlug (Public)
 * @route   GET /api/events/:slug
 * @access  Public
 */
const getEventBySlug = async (req, res, next) => {
  try {
    const event = await Event.findOne({ uniqueSlug: req.params.slug });

    if (!event) {
      res.status(404);
      throw new Error('Event not found');
    }

    // Check if event is expired
    if (event.expiresAt && new Date(event.expiresAt) < new Date()) {
      return res.status(410).json({
        success: false,
        message: 'This event gallery has expired and is no longer available.',
        expired: true,
        data: {
          eventName: event.eventName,
          eventDate: event.eventDate
        }
      });
    }

    res.json({ success: true, data: event });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new event
 * @route   POST /api/events
 * @access  Private
 */
const createEvent = async (req, res, next) => {
  try {
    const { eventName, eventDate, eventLocation, description, expiryDays } = req.body;

    if (!eventName || !eventDate || !eventLocation) {
      res.status(400);
      throw new Error('Event name, date, and location are required');
    }

    // Generate unique slug
    let uniqueSlug = slugify(eventName);
    let slugExists = await Event.findOne({ uniqueSlug });
    
    // If slug exists, append random characters to make it unique
    if (slugExists) {
      uniqueSlug = `${uniqueSlug}-${Math.random().toString(36).substring(2, 7)}`;
    }

    // Calculate expiration date
    let expiresAt = null;
    if (expiryDays && parseInt(expiryDays) > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + parseInt(expiryDays));
    }

    // Generate QR Code URL pointing to public frontend gallery
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const eventUrl = `${clientUrl}/event/${uniqueSlug}`;
    const qrCodeDataUrl = await generateQRCode(eventUrl);

    const event = await Event.create({
      eventName,
      eventDate,
      eventLocation,
      description,
      qrCode: qrCodeDataUrl,
      uniqueSlug,
      createdBy: req.admin._id,
      expiresAt
    });

    res.status(201).json({ success: true, data: event });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update event details
 * @route   PUT /api/events/:id
 * @access  Private
 */
const updateEvent = async (req, res, next) => {
  try {
    const { eventName, eventDate, eventLocation, description, expiryDays } = req.body;

    let event = await Event.findById(req.params.id);

    if (!event) {
      res.status(404);
      throw new Error('Event not found');
    }

    // Verify ownership
    if (event.createdBy.toString() !== req.admin._id.toString()) {
      res.status(401);
      throw new Error('Not authorized to update this event');
    }

    // Update fields
    if (eventName) event.eventName = eventName;
    if (eventDate) event.eventDate = eventDate;
    if (eventLocation) event.eventLocation = eventLocation;
    if (description !== undefined) event.description = description;

    // Recalculate or update expiresAt
    if (expiryDays !== undefined) {
      if (expiryDays === null || expiryDays === '' || parseInt(expiryDays) <= 0) {
        event.expiresAt = undefined; // clear expiry
      } else {
        const date = new Date(event.createdAt || new Date());
        date.setDate(date.getDate() + parseInt(expiryDays));
        event.expiresAt = date;
      }
    }

    // Update slug/QR code if name changes (Wait - if we change slug, the old printed QR codes break!)
    // So we KEEP the uniqueSlug the same to preserve printed QR codes, even if the name is edited.
    // That is a crucial UX decision! Let's output a warning in logs if needed.

    await event.save();
    res.json({ success: true, data: event });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete event and all its photos
 * @route   DELETE /api/events/:id
 * @access  Private
 */
const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      res.status(404);
      throw new Error('Event not found');
    }

    // Verify ownership
    if (event.createdBy.toString() !== req.admin._id.toString()) {
      res.status(401);
      throw new Error('Not authorized to delete this event');
    }

    // 1. Delete all photo records from database
    await Photo.deleteMany({ eventId: event._id });

    // 2. Delete event folder containing raw, previews, and thumbnails
    const eventDir = path.join(__dirname, '..', 'uploads', event.uniqueSlug);
    if (fs.existsSync(eventDir)) {
      fs.rmSync(eventDir, { recursive: true, force: true });
    }

    // 3. Delete event record from database
    await event.deleteOne();

    res.json({ success: true, message: 'Event and all associated photos deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEvents,
  getEventBySlug,
  createEvent,
  updateEvent,
  deleteEvent
};
