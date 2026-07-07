const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const { Jimp } = require('jimp');
const connectDB = require('../config/db');
const Admin = require('../models/Admin');
const Event = require('../models/Event');
const Photo = require('../models/Photo');
const { generateQRCode } = require('./qrGenerator');
const { processPhoto } = require('./imageProcessor');
require('dotenv').config();

const runTests = async () => {
  console.log('=== STARTING AUTOMATED BACKEND INTEGRATION TESTS ===');
  
  try {
    // 1. Test database connection
    console.log('Connecting to database...');
    await connectDB();
    console.log('✅ DB connection successful');

    // 2. Fetch or seed test admin
    let admin = await Admin.findOne();
    if (!admin) {
      console.log('No admin found, creating test admin...');
      admin = await Admin.create({
        name: 'Test Administrator',
        email: 'test-admin@eventphoto.com',
        password: 'TestPassword123'
      });
      console.log('✅ Created test admin account');
    } else {
      console.log(`✅ Admin account found: ${admin.email}`);
    }

    // 3. Test Event creation and QR code generation
    console.log('Testing event creation and QR code generation...');
    const testSlug = `integration-test-${Date.now()}`;
    const testEventUrl = `http://localhost:5173/event/${testSlug}`;
    
    console.log(`Generating QR code pointing to: ${testEventUrl}`);
    const qrCodeDataUrl = await generateQRCode(testEventUrl);
    
    if (!qrCodeDataUrl.startsWith('data:image/png;base64,')) {
      throw new Error('QR Code generation did not return a valid base64 PNG data URL');
    }
    console.log('✅ QR Code generation verification passed');

    const testEvent = await Event.create({
      eventName: 'Integration Test Wedding',
      eventDate: new Date(),
      eventLocation: 'Testing Laboratory, NY',
      description: 'Automated backend API self-test event.',
      qrCode: qrCodeDataUrl,
      uniqueSlug: testSlug,
      createdBy: admin._id
    });
    console.log(`✅ Event database model created with ID: ${testEvent._id}`);

    // 4. Test Jimp image processing
    console.log('Creating a dynamic 200x200 test image in-memory using Jimp...');
    
    // Create new Jimp image (white background)
    const testJimpImage = new Jimp({ width: 200, height: 200, color: 0xFFFFFFFF });
    const tempTestImgPath = path.join(__dirname, 'temp-test-image.png');
    await testJimpImage.write(tempTestImgPath);
    console.log(`Created temporary test image at: ${tempTestImgPath}`);

    console.log('Processing temporary test image (compression, watermark, thumbnail)...');
    const processedFiles = await processPhoto(
      tempTestImgPath,
      'temp-test-image.png',
      testSlug,
      true, // Apply watermark
      'TEST WATERMARK'
    );

    console.log('Processed file paths returned:', processedFiles);

    // Verify files exist on the filesystem
    const rootPath = path.join(__dirname, '..');
    const rawExists = fs.existsSync(path.join(rootPath, processedFiles.rawImageUrl));
    const previewExists = fs.existsSync(path.join(rootPath, processedFiles.imageUrl));
    const thumbExists = fs.existsSync(path.join(rootPath, processedFiles.thumbnailUrl));

    if (!rawExists || !previewExists || !thumbExists) {
      throw new Error(`Disk verification failed! Raw: ${rawExists}, Preview: ${previewExists}, Thumb: ${thumbExists}`);
    }
    console.log('✅ Files successfully generated and verified on the disk');

    // Create photo record in database
    const testPhoto = await Photo.create({
      eventId: testEvent._id,
      imageUrl: processedFiles.imageUrl,
      rawImageUrl: processedFiles.rawImageUrl,
      thumbnailUrl: processedFiles.thumbnailUrl,
      originalName: 'temp-test-image.png',
      size: processedFiles.size
    });
    console.log(`✅ Photo database model created with ID: ${testPhoto._id}`);

    // 5. Clean up testing residues
    console.log('Cleaning up test residues...');
    
    // Delete database records
    await Photo.findByIdAndDelete(testPhoto._id);
    await Event.findByIdAndDelete(testEvent._id);
    console.log('✅ Deleted database testing records');

    // Clean up temporary image files
    if (fs.existsSync(tempTestImgPath)) {
      fs.unlinkSync(tempTestImgPath);
    }
    
    const eventDir = path.join(__dirname, '..', 'uploads', testSlug);
    if (fs.existsSync(eventDir)) {
      fs.rmSync(eventDir, { recursive: true, force: true });
    }
    console.log('✅ Cleaned up temporary files on the disk');

    console.log('=== ALL INTEGRATION TESTS PASSED SUCCESSFULLY ===');
    mongoose.connection.close();
    process.exit(0);

  } catch (error) {
    console.error('❌ TEST FAILED:', error.message);
    if (mongoose.connection.readyState !== 0) {
      mongoose.connection.close();
    }
    process.exit(1);
  }
};

runTests();
