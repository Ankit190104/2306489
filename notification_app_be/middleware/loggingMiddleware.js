const LoggingMiddleware = require('../../logging_middleware/logger');

const logger = new LoggingMiddleware('backend', 'express-router');

const requestLogger = async (req, res, next) => {
  const start = Date.now();
  
  // Custom response override to log completions and errors
  res.on('finish', async () => {
    const duration = Date.now() - start;
    const logMsg = `${req.method} ${req.originalUrl} Status:${res.statusCode} - ${duration}ms`;
    
    if (res.statusCode >= 500) {
      await logger.LogError(`API Failure: ${logMsg}`);
    } else if (res.statusCode >= 400) {
      await logger.LogWarn(`Client Request Warning: ${logMsg}`);
    } else {
      await logger.LogInfo(logMsg);
    }
  });

  next();
};

module.exports = {
  requestLogger,
  logger // Export the logger instance directly for manual controller logging
};
