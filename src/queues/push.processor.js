const notificationService = require('../services/notification.service');
const Notification = require('../models/Notification');
const logger = require('../config/logger');

async function processPushJob(job) {
  const { notificationId } = job.data;
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    logger.warn('Push job: notification not found', { notificationId });
    return;
  }
  await notificationService._sendPush(notification);
}

module.exports = processPushJob;
