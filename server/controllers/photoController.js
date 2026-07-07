const Photo = require('../models/Photo');
const Event = require('../models/Event');
const { processPhoto } = require('../utils/imageProcessor');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

/**
 * @desc    Upload multiple photos for an event
 * @route   POST /api/photos/upload
 * @access  Private
 */
const uploadPhotos = async (req, res, next) => {
  try {
    const { eventId, applyWatermark, watermarkText } = req.body;

    if (!eventId) {
      res.status(400);
      throw new Error('Event ID is required');
    }

    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404);
      throw new Error('Event not found');
    }

    // Verify ownership
    if (event.createdBy.toString() !== req.admin._id.toString()) {
      res.status(401);
      throw new Error('Not authorized to upload to this event');
    }

    if (!req.files || req.files.length === 0) {
      res.status(400);
      throw new Error('Please upload at least one image file');
    }

    const isWatermarkEnabled = applyWatermark === 'true' || applyWatermark === true;
    const textWatermark = watermarkText || '© EVENT PHOTOGRAPHY';

    const uploadedPhotos = [];

    // Process each file
    for (const file of req.files) {
      try {
        const processed = await processPhoto(
          file.path,
          file.originalname,
          event.uniqueSlug,
          isWatermarkEnabled,
          textWatermark
        );

        const newPhoto = await Photo.create({
          eventId: event._id,
          imageUrl: processed.imageUrl,
          rawImageUrl: processed.rawImageUrl,
          thumbnailUrl: processed.thumbnailUrl,
          originalName: file.originalname,
          size: processed.size
        });

        uploadedPhotos.push(newPhoto);

        // Delete temporary multer uploaded file
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      } catch (procErr) {
        console.error(`Error processing file ${file.originalname}:`, procErr);
        // Clean up temp file even if Jimp fails
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      }
    }

    res.status(201).json({
      success: true,
      count: uploadedPhotos.length,
      data: uploadedPhotos
    });
  } catch (error) {
    // If global error, try to clean up remaining temp files in request
    if (req.files) {
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
    }
    next(error);
  }
};

/**
 * @desc    Get all photos for an event (Public or Admin)
 *          Supports Pagination & Search by filename
 * @route   GET /api/photos/:eventId
 * @access  Public
 */
const getPhotosByEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const { search, page = 1, limit = 20 } = req.query;

    const query = { eventId };

    // Search by original filename (case insensitive)
    if (search) {
      query.originalName = { $regex: search, $options: 'i' };
    }

    const skipIndex = (parseInt(page) - 1) * parseInt(limit);

    // Get total count
    const total = await Photo.countDocuments(query);

    const photos = await Photo.find(query)
      .sort({ uploadedAt: -1 })
      .limit(parseInt(limit))
      .skip(skipIndex);

    res.json({
      success: true,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit)
      },
      data: photos
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a single photo
 * @route   DELETE /api/photos/:id
 * @access  Private
 */
const deletePhoto = async (req, res, next) => {
  try {
    const photo = await Photo.findById(req.params.id);

    if (!photo) {
      res.status(404);
      throw new Error('Photo not found');
    }

    const event = await Event.findById(photo.eventId);
    if (!event) {
      res.status(404);
      throw new Error('Associated Event not found');
    }

    // Verify ownership of the event
    if (event.createdBy.toString() !== req.admin._id.toString()) {
      res.status(401);
      throw new Error('Not authorized to delete photos from this event');
    }

    // Paths on disk
    const rootPath = path.join(__dirname, '..');
    const rawPath = path.join(rootPath, photo.rawImageUrl);
    const imagePath = path.join(rootPath, photo.imageUrl);
    const thumbPath = path.join(rootPath, photo.thumbnailUrl);

    // Delete files from disk if they exist
    [rawPath, imagePath, thumbPath].forEach(filePath => {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });

    // Delete from database
    await photo.deleteOne();

    res.json({ success: true, message: 'Photo deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Download single high-res (original) photo and increment download count
 * @route   GET /api/photos/download/:id
 * @access  Public
 */
const downloadPhoto = async (req, res, next) => {
  try {
    const photo = await Photo.findById(req.params.id);

    if (!photo) {
      res.status(404);
      throw new Error('Photo not found');
    }

    // Check optional watermark parameter
    const useWatermarked = req.query.watermark === 'true';
    const relativePath = useWatermarked ? photo.imageUrl : photo.rawImageUrl;

    const absolutePath = path.join(__dirname, '..', relativePath);

    if (!fs.existsSync(absolutePath)) {
      res.status(404);
      throw new Error('File does not exist on disk');
    }

    // Increment download counter
    photo.downloadCount += 1;
    await photo.save();

    // Serve file as a download
    res.download(absolutePath, photo.originalName);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Download all event photos compiled into a ZIP archive
 * @route   GET /api/photos/download-all/:eventId
 * @access  Public
 */
const downloadAllPhotosAsZip = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);
    if (!event) {
      res.status(404);
      throw new Error('Event not found');
    }

    // Verify event is not expired
    if (event.expiresAt && new Date(event.expiresAt) < new Date()) {
      res.status(410);
      throw new Error('This event gallery has expired.');
    }

    const photos = await Photo.find({ eventId });
    if (!photos || photos.length === 0) {
      res.status(400);
      throw new Error('No photos available to download in this event');
    }

    // Set headers for download stream
    res.attachment(`${event.uniqueSlug}-photos.zip`);

    const archive = archiver('zip', {
      zlib: { level: 9 } // Maximum compression level
    });

    archive.on('error', (err) => {
      throw err;
    });

    // Pipe archive data to the response stream
    archive.pipe(res);

    const rootPath = path.join(__dirname, '..');

    // Add each photo's raw image file to the ZIP
    for (const photo of photos) {
      const fullPath = path.join(rootPath, photo.rawImageUrl);
      if (fs.existsSync(fullPath)) {
        // Append file with its original filename
        archive.file(fullPath, { name: photo.originalName });
        
        // Increment download count
        photo.downloadCount += 1;
        await photo.save();
      }
    }

    // Finalize the ZIP package
    await archive.finalize();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadPhotos,
  getPhotosByEvent,
  deletePhoto,
  downloadPhoto,
  downloadAllPhotosAsZip
};
