const mongoose = require('mongoose');

// Formats timestamp as YYYY-MM-DD HH:mm:ss
const getFormattedTimestamp = () => {
  const date = new Date();
  const pad = (num) => String(num).padStart(2, '0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
};

const NotificationSchema = new mongoose.Schema({
  receiver: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  type: {
    type: String,
    enum: ['Email', 'SMS', 'Push', 'In-App'],
    required: true
  },
  notification_type: {
    type: String,
    enum: ['Placement', 'Result', 'Event'],
    default: 'Placement',
    required: true
  },
  message: {
    type: String,
    required: true
  },
  deliveryStatus: {
    type: String,
    enum: ['Pending', 'Sent', 'Failed'],
    default: 'Pending'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  timestamp: {
    type: String,
    default: getFormattedTimestamp
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Create compound index for optimizing query from Stage 3
NotificationSchema.index({ receiver: 1, isRead: 1, createdAt: 1 });

module.exports = mongoose.model('Notification', NotificationSchema);
