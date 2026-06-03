const Notification = require('../models/Notification');
const { logger } = require('../middleware/loggingMiddleware');

// POST /api/notifications
exports.createNotification = async (req, res) => {
  const { receiver, type, notification_type, message } = req.body;

  if (!receiver || !type || !notification_type || !message) {
    return res.status(400).json({ success: false, message: 'All notification fields are required.' });
  }

  try {
    const notification = new Notification({
      receiver,
      type,
      notification_type,
      message,
      deliveryStatus: 'Pending'
    });

    await notification.save();
    await logger.LogInfo(`Saved notification ${notification._id} in local database.`);

    // Decoupled mock sending operation
    setTimeout(async () => {
      try {
        notification.deliveryStatus = 'Sent';
        await notification.save();
        await logger.LogInfo(`Asynchronously delivered notification ${notification._id} via ${type}`);
      } catch (err) {
        await logger.LogError(`Failed async delivery of notification ${notification._id}: ${err.message}`);
      }
    }, 1000);

    return res.status(201).json({
      success: true,
      message: 'Notification queued successfully.',
      data: notification
    });

  } catch (error) {
    await logger.LogError(`CreateNotification Exception: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Server error creating notification.' });
  }
};

// GET /api/notifications
exports.fetchNotifications = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const notificationType = req.query.notification_type;

  // Receiver email is bound to the authenticated user's email
  const query = { receiver: req.user.email };

  // Filter by placement/result/event if specified (and not 'All')
  if (notificationType && notificationType !== 'All' && notificationType !== '') {
    query.notification_type = notificationType;
  }

  try {
    const totalItems = await Notification.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);

    // Apply pagination and sort by creation timestamp descending
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    await logger.LogInfo(`User ${req.user.email} fetched page ${page} of notifications. Found ${notifications.length} items.`);

    return res.status(200).json({
      success: true,
      data: notifications,
      pagination: {
        totalItems,
        totalPages,
        currentPage: page,
        limit
      }
    });

  } catch (error) {
    await logger.LogError(`FetchNotifications Exception: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Server error fetching notifications.' });
  }
};

// PATCH /api/notifications/:id/read
exports.updateStatus = async (req, res) => {
  const { id } = req.params;

  try {
    const notification = await Notification.findOne({ _id: id, receiver: req.user.email });
    if (!notification) {
      await logger.LogWarn(`UpdateStatus failed: Notification ${id} not found for user ${req.user.email}`);
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    notification.isRead = true;
    await notification.save();

    await logger.LogInfo(`Notification ${id} marked as read by ${req.user.email}`);

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      data: notification
    });

  } catch (error) {
    await logger.LogError(`UpdateStatus Exception: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Server error updating status.' });
  }
};

// DELETE /api/notifications/:id
exports.deleteNotification = async (req, res) => {
  const { id } = req.params;

  try {
    const notification = await Notification.findOneAndDelete({ _id: id, receiver: req.user.email });
    if (!notification) {
      await logger.LogWarn(`DeleteNotification failed: Notification ${id} not found for user ${req.user.email}`);
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    await logger.LogInfo(`Notification ${id} deleted by ${req.user.email}`);

    return res.status(200).json({
      success: true,
      message: 'Notification deleted successfully.'
    });

  } catch (error) {
    await logger.LogError(`DeleteNotification Exception: ${error.message}`);
    return res.status(500).json({ success: false, message: 'Server error deleting notification.' });
  }
};
