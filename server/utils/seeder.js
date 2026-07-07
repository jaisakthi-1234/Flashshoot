const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), override: true });
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const connectDB = require('../config/db');

const seedAdmin = async () => {
  try {
    console.log('Debug Environment:');
    console.log('MONGO_URI is:', process.env.MONGO_URI);
    console.log('PORT is:', process.env.PORT);
    
    // Connect to database
    await connectDB();

    // Check if an admin already exists
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      console.log('No admin users found. Seeding default admin...');
      
      const defaultAdmin = new Admin({
        name: 'Event Photo Admin',
        email: process.env.ADMIN_EMAIL || 'admin@eventphoto.com',
        password: process.env.ADMIN_PASSWORD || 'AdminPassword123'
      });

      await defaultAdmin.save();
      console.log('Default admin seeded successfully!');
      console.log(`Email: ${defaultAdmin.email}`);
      console.log(`Password: ${process.env.ADMIN_PASSWORD || 'AdminPassword123'}`);
    } else {
      console.log('Admin users already exist. Seeding skipped.');
    }
    
    mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Seeding failed: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();
