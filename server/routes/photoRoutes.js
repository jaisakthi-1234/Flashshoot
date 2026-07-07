const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { protect } = require('../middleware/auth');
const {
  uploadPhotos,
  getPhotosByEvent,
  deletePhoto,
  downloadPhoto,
  downloadAllPhotosAsZip
} = require('../controllers/photoController');

// Public routes for fetching and downloading photos
router.get('/:eventId', getPhotosByEvent);
router.get('/download/:id', downloadPhoto);
router.get('/download-all/:eventId', downloadAllPhotosAsZip);

// Protected routes (Admin only)
router.post('/upload', protect, upload.array('photos', 50), uploadPhotos);
router.delete('/:id', protect, deletePhoto);

module.exports = router;
