const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const authMiddleware = require('../middleware/authMiddleware');

// Notification endpoints (all protected by JWT authentication)
router.post('/', authMiddleware, notificationController.createNotification);
router.get('/', authMiddleware, notificationController.fetchNotifications);
router.patch('/:id/read', authMiddleware, notificationController.updateStatus);
router.delete('/:id', authMiddleware, notificationController.deleteNotification);

module.exports = router;
