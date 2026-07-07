const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const Admin = require('./models/Admin');

const seedDefaultAdmin = async () => {
  try {
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      const defaultAdmin = new Admin({
        name: 'Event Photo Admin',
        email: process.env.ADMIN_EMAIL || 'admin@eventphoto.com',
        password: process.env.ADMIN_PASSWORD || 'AdminPassword123'
      });
      await defaultAdmin.save();
      console.log('Default admin seeded successfully');
    } else {
      console.log('Admin account already exists; skipping seed');
    }
  } catch (error) {
    console.error(`Admin seeding failed: ${error.message}`);
  }
};

// Connect to Database
connectDB().then(() => {
  seedDefaultAdmin();
});

const app = express();

// Security Headers with Cross-Origin Resource Policy allowed for image display
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS Configuration
const allowedOrigins = [
  process.env.CLIENT_URL,
  'https://flashshoott.netlify.app',
  'http://localhost:5173',
  'http://localhost:3000'
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true
}));

// Request Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

// Serve uploads folder as static
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/photos', require('./routes/photoRoutes'));
app.use('/api/qr', require('./routes/qrRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));

// Root endpoint for API checking
app.get('/', (req, res) => {
  res.json({ message: 'Event Photography API is running...' });
});

// Fallback 404 handler for API routes
app.use((req, res, next) => {
  res.status(404);
  const error = new Error(`Not Found - ${req.originalUrl}`);
  next(error);
});

// Global Error Handler Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
