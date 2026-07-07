const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  eventName: {
    type: String,
    required: [true, 'Please add an event name'],
    trim: true
  },
  eventDate: {
    type: Date,
    required: [true, 'Please add an event date']
  },
  eventLocation: {
    type: String,
    required: [true, 'Please add an event location'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  qrCode: {
    type: String // Will store QR Code as a base64 Data URI
  },
  uniqueSlug: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  expiresAt: {
    type: Date // Field for handling event expiration
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Event', eventSchema);
