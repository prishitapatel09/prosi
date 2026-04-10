const Notification = require('../models/Notification');
const User = require('../models/User');
const { getMessaging } = require('../config/firebase');
const logger = require('../config/logger');
const retry = require('../utils/retry');
const ApiError = require('../utils/apiError');
const { PUSH_STATUS, NOTIFICATION_CHANNEL, FLASH_SALE } = require('../utils/constants');
const { paginate, paginationMeta } = require('../utils/pagination');

let _queue = null;

class NotificationService {
  setQueue(queue) {
    _queue = queue;
  }

  async create({ userId, type, title, body, data, channel }) {
    const notification = await Notification.create({
      user: userId,
      type,
      title,
      body,
      data,
      channel: channel || NOTIFICATION_CHANNEL.BOTH,
    });

    if (channel !== NOTIFICATION_CHANNEL.IN_APP) {
      if (_queue) {
        await _queue.add('send-push', { notificationId: notification._id.toString() }, {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
        });
      } else {
        await this._sendPush(notification);
      }
    }

    return notification;
  }

  async getUserNotifications(userId, options) {
    const filter = { user: userId };
    if (options.unreadOnly) filter.readAt = null;

    const total = await Notification.countDocuments(filter);
    const { query, page, limit } = paginate(Notification.find(filter), options);
    const notifications = await query;

    return { notifications, pagination: paginationMeta(total, page, limit) };
  }

  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, user: userId, readAt: null },
      { readAt: new Date() },
      { new: true }
    );
    if (!notification) throw ApiError.notFound('Notification not found');

    const abTestService = require('./abtest.service');
    abTestService.trackOpen(notificationId).catch((err) =>
      logger.error('A/B trackOpen failed', { error: err.message })
    );

    return notification;
  }

  async markAllAsRead(userId) {
    const result = await Notification.updateMany(
      { user: userId, readAt: null },
      { readAt: new Date() }
    );
    return { modifiedCount: result.modifiedCount };
  }

  async getUnreadCount(userId) {
    return Notification.countDocuments({ user: userId, readAt: null });
  }

  async sendToUser(userId, { type, title, body, data, channel }) {
    return this.create({ userId, type, title, body, data, channel });
  }

  async broadcast({ type, title, body, data, channel, role }) {
    const filter = { 'preferences.push': true };
    if (role) filter.role = role;

    const users = await User.find(filter).select('_id');
    const notifications = await Promise.all(
      users.map((u) =>
        this.create({ userId: u._id, type, title, body, data, channel })
      )
    );
    return { sent: notifications.length };
  }

  async sendMulticast(tokens, { title, body, data }) {
    const messaging = getMessaging();
    if (!messaging || tokens.length === 0) return;

    const batches = [];
    for (let i = 0; i < tokens.length; i += FLASH_SALE.FCM_BATCH_SIZE) {
      batches.push(tokens.slice(i, i + FLASH_SALE.FCM_BATCH_SIZE));
    }

    for (const batch of batches) {
      try {
        await retry(
          () =>
            messaging.sendEachForMulticast({
              tokens: batch,
              notification: { title, body },
              data: data ? Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])) : undefined,
            }),
          { retries: 2, baseDelay: 1000, label: 'FCM multicast' }
        );
      } catch (error) {
        logger.error('FCM multicast failed', { error: error.message, batchSize: batch.length });
      }
    }
  }

  async _sendPush(notification) {
    const messaging = getMessaging();
    if (!messaging) {
      notification.pushStatus = PUSH_STATUS.SKIPPED;
      await notification.save();
      return;
    }

    const user = await User.findById(notification.user);
    if (!user?.fcmTokens?.length) {
      notification.pushStatus = PUSH_STATUS.SKIPPED;
      await notification.save();
      return;
    }

    try {
      const result = await retry(
        () =>
          messaging.sendEachForMulticast({
            tokens: user.fcmTokens,
            notification: { title: notification.title, body: notification.body },
            data: notification.data
              ? Object.fromEntries(Object.entries(notification.data).map(([k, v]) => [k, String(v)]))
              : undefined,
          }),
        { retries: 2, baseDelay: 500, label: 'FCM push' }
      );

      const staleTokens = [];
      if (result?.responses) {
        result.responses.forEach((resp, idx) => {
          if (!resp.success) {
            const code = resp.error?.code;
            if (code === 'messaging/invalid-registration-token' ||
                code === 'messaging/registration-token-not-registered') {
              staleTokens.push(user.fcmTokens[idx]);
            }
          }
        });
      }

      if (staleTokens.length > 0) {
        await User.updateOne(
          { _id: user._id },
          { $pull: { fcmTokens: { $in: staleTokens } } }
        );
        logger.info('Removed stale FCM tokens', { userId: user._id, count: staleTokens.length });
      }

      if (result?.failureCount === 0) {
        notification.pushStatus = PUSH_STATUS.SENT;
      } else if (result?.successCount > 0) {
        notification.pushStatus = PUSH_STATUS.PARTIAL;
      } else {
        notification.pushStatus = PUSH_STATUS.FAILED;
      }
    } catch (error) {
      logger.error('Push notification failed', { error: error.message, notificationId: notification._id });
      notification.pushStatus = PUSH_STATUS.FAILED;
    }

    await notification.save();
  }
}

module.exports = new NotificationService();
