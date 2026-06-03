const jwt = require('jsonwebtoken');
const LoggingMiddleware = require('../../logging_middleware/logger');

const logger = new LoggingMiddleware('backend', 'auth-middleware');

module.exports = async (req, res, next) => {
  const authHeader = req.header('Authorization');

  if (!authHeader) {
    await logger.LogWarn('Access Denied: Missing Authorization Header');
    return res.status(401).json({ success: false, message: 'Authorization header is required.' });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    await logger.LogWarn('Access Denied: Invalid Authorization Header Format');
    return res.status(401).json({ success: false, message: 'Invalid token format. Expected: Bearer <token>' });
  }

  const token = parts[1];

  try {
    const secret = process.env.JWT_SECRET || 'supersecretjwtsecretkey12345';
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    next();
  } catch (error) {
    await logger.LogError(`Authentication Failure: ${error.message}`);
    return res.status(401).json({ success: false, message: 'Token is invalid or has expired.' });
  }
};
