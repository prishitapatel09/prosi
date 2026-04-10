const mongoose = require('mongoose');
const { NOTIFICATION_TYPE, NOTIFICATION_CHANNEL, PUSH_STATUS } = require('../utils/constants');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPE),
      required: true,
    },
    title: { type: String, required: true, maxlength: 200 },
    body: { type: String, required: true, maxlength: 1000 },
    data: { type: mongoose.Schema.Types.Mixed },
    channel: {
      type: String,
      enum: Object.values(NOTIFICATION_CHANNEL),
      default: NOTIFICATION_CHANNEL.BOTH,
    },
    pushStatus: {
      type: String,
      enum: Object.values(PUSH_STATUS),
      default: PUSH_STATUS.PENDING,
    },
    readAt: { type: Date },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, readAt: 1 });
notificationSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
