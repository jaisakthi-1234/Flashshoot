const { Jimp, loadFont, measureText, measureTextHeight } = require('jimp');
const { SANS_64_WHITE, SANS_32_WHITE, SANS_64_BLACK, SANS_32_BLACK } = require('jimp/fonts');
const path = require('path');
const fs = require('fs');

/**
 * Process a single uploaded photo
 * - Saves raw original
 * - Generates compressed preview (optionally watermarked)
 * - Generates small thumbnail for gallery grid
 */
async function processPhoto(tempFilePath, originalFilename, eventSlug, applyWatermark = true, customWatermarkText = '© EVENT PHOTOGRAPHY') {
  const uploadsDir = path.join(__dirname, '..', 'uploads', eventSlug);
  const rawDir = path.join(uploadsDir, 'raw');
  const previewDir = path.join(uploadsDir, 'previews');
  const thumbnailDir = path.join(uploadsDir, 'thumbnails');

  // Create directories if they don't exist
  fs.mkdirSync(rawDir, { recursive: true });
  fs.mkdirSync(previewDir, { recursive: true });
  fs.mkdirSync(thumbnailDir, { recursive: true });

  const safeFilename = `${Date.now()}-${originalFilename.replace(/[^a-zA-Z0-9.\-_]/g, '')}`;
  
  const rawPath = path.join(rawDir, safeFilename);
  const previewPath = path.join(previewDir, safeFilename);
  const thumbnailPath = path.join(thumbnailDir, safeFilename);

  // 1. Copy raw file to raw destination
  fs.copyFileSync(tempFilePath, rawPath);

  // 2. Process Preview Image (max width/height 1600px, quality 85, optional watermark)
  const previewImage = await Jimp.read(tempFilePath);
  
  // Resize if too large
  const maxDimension = 1600;
  if (previewImage.bitmap.width > maxDimension || previewImage.bitmap.height > maxDimension) {
    if (previewImage.bitmap.width > previewImage.bitmap.height) {
      previewImage.resize({ w: maxDimension });
    } else {
      previewImage.resize({ h: maxDimension });
    }
  }

  // Apply watermark if toggle is enabled
  if (applyWatermark) {
    try {
      // Use large font for large images, smaller font for small images
      const fontPath = previewImage.bitmap.width > 800 ? SANS_64_WHITE : SANS_32_WHITE;
      const font = await loadFont(fontPath);
      
      const watermarkText = customWatermarkText.toUpperCase();
      const textWidth = measureText(font, watermarkText);
      const textHeight = measureTextHeight(font, watermarkText, previewImage.bitmap.width);
      
      // Calculate center coordinates
      const x = (previewImage.bitmap.width - textWidth) / 2;
      const y = (previewImage.bitmap.height - textHeight) / 2;

      // Draw shadow first
      const shadowFontPath = previewImage.bitmap.width > 800 ? SANS_64_BLACK : SANS_32_BLACK;
      const shadowFont = await loadFont(shadowFontPath);
      previewImage.print({ font: shadowFont, x: x + 2, y: y + 2, text: watermarkText });
      
      // Draw white text
      previewImage.print({ font, x, y, text: watermarkText });
    } catch (fontError) {
      console.error('Failed to apply font watermark:', fontError);
    }
  }

  // Write with quality option
  await previewImage.write(previewPath, { quality: 85 });

  // 3. Process Thumbnail Image (width 350px, quality 70)
  const thumbnailImage = await Jimp.read(tempFilePath);
  thumbnailImage.resize({ w: 350 });
  await thumbnailImage.write(thumbnailPath, { quality: 70 });

  // Return relative paths for DB storage
  return {
    rawImageUrl: `/uploads/${eventSlug}/raw/${safeFilename}`,
    imageUrl: `/uploads/${eventSlug}/previews/${safeFilename}`,
    thumbnailUrl: `/uploads/${eventSlug}/thumbnails/${safeFilename}`,
    safeFilename,
    size: fs.statSync(rawPath).size
  };
}

module.exports = {
  processPhoto
};
