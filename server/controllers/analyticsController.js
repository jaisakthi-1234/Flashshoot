const Event = require('../models/Event');
const Photo = require('../models/Photo');

/**
 * @desc    Get dashboard analytics (Admin only)
 * @route   GET /api/analytics/dashboard
 * @access  Private
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const adminId = req.admin._id;

    // 1. Fetch all events created by this admin
    const events = await Event.find({ createdBy: adminId });
    const eventIds = events.map(e => e._id);

    const totalEvents = events.length;

    // 2. Fetch photo stats for these events
    const photoStats = await Photo.aggregate([
      { $match: { eventId: { $in: eventIds } } },
      {
        $group: {
          _id: null,
          totalPhotos: { $sum: 1 },
          totalDownloads: { $sum: '$downloadCount' },
          totalSize: { $sum: '$size' }
        }
      }
    ]);

    const totalPhotos = photoStats.length > 0 ? photoStats[0].totalPhotos : 0;
    const totalDownloads = photoStats.length > 0 ? photoStats[0].totalDownloads : 0;
    const totalSizeRaw = photoStats.length > 0 ? photoStats[0].totalSize : 0;

    // Helper to format bytes
    const formatBytes = (bytes, decimals = 2) => {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const dm = decimals < 0 ? 0 : decimals;
      const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    };

    const totalStorage = formatBytes(totalSizeRaw);

    // 3. Get recent events (limit 5)
    const recentEvents = await Event.find({ createdBy: adminId })
      .sort({ createdAt: -1 })
      .limit(5);

    // 4. Get recent photo uploads (limit 5)
    const recentPhotos = await Photo.find({ eventId: { $in: eventIds } })
      .populate('eventId', 'eventName uniqueSlug')
      .sort({ uploadedAt: -1 })
      .limit(5);

    // 5. Get detailed list of events with photo count & download count
    const eventDetailsList = [];
    for (const event of events) {
      const photosCount = await Photo.countDocuments({ eventId: event._id });
      
      const downloadsAggr = await Photo.aggregate([
        { $match: { eventId: event._id } },
        { $group: { _id: null, totalDownloads: { $sum: '$downloadCount' } } }
      ]);
      const downloadsCount = downloadsAggr.length > 0 ? downloadsAggr[0].totalDownloads : 0;

      eventDetailsList.push({
        _id: event._id,
        eventName: event.eventName,
        uniqueSlug: event.uniqueSlug,
        eventDate: event.eventDate,
        expiresAt: event.expiresAt,
        photosCount,
        downloadsCount,
        qrCode: event.qrCode
      });
    }

    // Sort event list by date descending
    eventDetailsList.sort((a, b) => new Date(b.eventDate) - new Date(a.eventDate));

    res.json({
      success: true,
      data: {
        summary: {
          totalEvents,
          totalPhotos,
          totalDownloads,
          totalStorage,
          totalStorageRaw: totalSizeRaw
        },
        recentEvents,
        recentPhotos,
        eventBreakdown: eventDetailsList
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats
};
