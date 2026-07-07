const QRCode = require('qrcode');

/**
 * Generate QR code as a base64 Data URL for a given text (event URL)
 */
async function generateQRCode(text) {
  try {
    const options = {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      quality: 0.95,
      margin: 1,
      color: {
        dark: '#1e1b4b',  // Dark Indigo color
        light: '#ffffff'  // White background
      }
    };
    
    // Returns a base64 data URI representing the QR Code PNG image
    const dataUrl = await QRCode.toDataURL(text, options);
    return dataUrl;
  } catch (error) {
    console.error('Error generating QR Code:', error);
    throw error;
  }
}

module.exports = {
  generateQRCode
};
