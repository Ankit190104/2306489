const mongoose = require('mongoose');
const LoggingMiddleware = require('../../logging_middleware/logger');

const logger = new LoggingMiddleware('backend', 'database');

const connectDB = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://localhost:27017/campus_notifications';
    await logger.LogInfo(`Connecting to MongoDB...`);
    const conn = await mongoose.connect(connStr, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    await logger.LogInfo(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    await logger.LogError(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
