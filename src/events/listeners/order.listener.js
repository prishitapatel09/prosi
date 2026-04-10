const emitter = require('../emitter');
const ABAssignment = require('../../models/ABAssignment');
const notificationService = require('../../services/notification.service');
const abTestService = require('../../services/abtest.service');
const logger = require('../../config/logger');
const { NOTIFICATION_TYPE } = require('../../utils/constants');

async function sendWithAB(userId, eventName, defaultNotif, templateData = {}) {
  const variant = await abTestService.assign(userId, eventName);
  const title = variant?.config?.title
    ? applyTemplate(variant.config.title, templateData)
    : defaultNotif.title;
  const body = variant?.config?.body
    ? applyTemplate(variant.config.body, templateData)
    : defaultNotif.body;

  const notif = await notificationService.create({
    userId,
    type: defaultNotif.type,
    title,
    body,
    data: { ...defaultNotif.data, variant: variant?.id || 'default' },
    channel: variant?.config?.channel || undefined,
  });

  if (variant?.testId) {
    await ABAssignment.updateOne(
      { user: userId, test: variant.testId },
      { notificationId: notif._id }
    );
  }

  return notif;
}

function applyTemplate(template, data) {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    data[key] !== undefined ? String(data[key]) : `{${key}}`
  );
}

emitter.on('order.placed', async ({ order, userId }) => {
  try {
    await sendWithAB(userId, 'order.placed', {
      type: NOTIFICATION_TYPE.ORDER_UPDATE,
      title: 'Order Placed',
      body: `Your order ${order.orderNumber} has been placed successfully.`,
      data: { orderId: order._id.toString(), orderNumber: order.orderNumber },
    }, { orderNumber: order.orderNumber });
  } catch (err) {
    logger.error('order.placed listener failed', { error: err.message });
  }
});

emitter.on('order.statusChanged', async ({ order, status }) => {
  try {
    await sendWithAB(order.user, 'order.statusChanged', {
      type: NOTIFICATION_TYPE.ORDER_UPDATE,
      title: 'Order Update',
      body: `Your order ${order.orderNumber} is now ${status}.`,
      data: { orderId: order._id.toString(), status },
    }, { orderNumber: order.orderNumber, status });
  } catch (err) {
    logger.error('order.statusChanged listener failed', { error: err.message });
  }
});

emitter.on('order.cancelled', async ({ order }) => {
  try {
    await sendWithAB(order.user, 'order.cancelled', {
      type: NOTIFICATION_TYPE.ORDER_UPDATE,
      title: 'Order Cancelled',
      body: `Your order ${order.orderNumber} has been cancelled.`,
      data: { orderId: order._id.toString() },
    }, { orderNumber: order.orderNumber });
  } catch (err) {
    logger.error('order.cancelled listener failed', { error: err.message });
  }
});

module.exports = {};
