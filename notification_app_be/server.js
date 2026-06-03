const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const { requestLogger, logger } = require('./middleware/loggingMiddleware');

// Load environment variables
dotenv.config();

const app = express();

// Connect to database
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/notifications', notificationRoutes);

// Base route
app.get('/', (req, res) => {
  res.json({ message: 'Campus Notification Platform API is running.' });
});

// Fallback Route handler
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: 'Resource not found' });
});

// Global Error Handler Middleware
app.use(async (err, req, res, next) => {
  await logger.LogError(`Uncaught Express Error: ${err.message}\nStack: ${err.stack}`);
  res.status(500).json({
    success: false,
    message: 'Internal server error occurred.',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Handle unhandled promise rejections
process.on('unhandledRejection', async (err, promise) => {
  await logger.LogFatal(`Unhandled Promise Rejection: ${err.message}`);
  // Shut down server gracefully
  process.exit(1);
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  await logger.LogInfo(`Server listening on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});
