const emitter = require('../emitter');
const User = require('../../models/User');
const ABAssignment = require('../../models/ABAssignment');
const notificationService = require('../../services/notification.service');
const abTestService = require('../../services/abtest.service');
const logger = require('../../config/logger');
const { NOTIFICATION_TYPE } = require('../../utils/constants');

async function notifyAllUsersWithAB(eventName, defaultNotif, extraData = {}) {
  const users = await User.find({ 'preferences.push': true }).select('_id');
  for (const u of users) {
    const variant = await abTestService.assign(u._id, eventName);
    const title = variant?.config?.title
      ? applyTemplate(variant.config.title, extraData)
      : defaultNotif.title;
    const body = variant?.config?.body
      ? applyTemplate(variant.config.body, extraData)
      : defaultNotif.body;

    const notif = await notificationService.create({
      userId: u._id,
      type: defaultNotif.type,
      title,
      body,
      data: { ...defaultNotif.data, variant: variant?.id || 'default' },
      channel: variant?.config?.channel || undefined,
    });

    if (variant?.testId) {
      await ABAssignment.updateOne(
        { user: u._id, test: variant.testId },
        { notificationId: notif._id }
      );
    }
  }
}

function applyTemplate(template, data) {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    data[key] !== undefined ? String(data[key]) : `{${key}}`
  );
}

emitter.on('product.created', async ({ product }) => {
  try {
    await notifyAllUsersWithAB('product.created', {
      type: NOTIFICATION_TYPE.PROMOTIONAL,
      title: 'New Product Available',
      body: `${product.name} just landed — $${product.price.toFixed(2)}. Check it out!`,
      data: { productId: product._id.toString() },
    }, { product: product.name, price: product.price.toFixed(2) });
  } catch (err) {
    logger.error('product.created listener failed', { error: err.message });
  }
});

emitter.on('product.priceChanged', async ({ product, oldPrice, newPrice }) => {
  try {
    const dropped = newPrice < oldPrice;
    const discount = Math.round((1 - newPrice / oldPrice) * 100);
    await notifyAllUsersWithAB('product.priceChanged', {
      type: NOTIFICATION_TYPE.PROMOTIONAL,
      title: dropped ? 'Price Drop!' : 'Price Updated',
      body: dropped
        ? `${product.name} dropped from $${oldPrice.toFixed(2)} to $${newPrice.toFixed(2)} — save ${discount}%!`
        : `${product.name} price updated to $${newPrice.toFixed(2)}.`,
      data: { productId: product._id.toString(), oldPrice: String(oldPrice), newPrice: String(newPrice) },
    }, { product: product.name, oldPrice: oldPrice.toFixed(2), newPrice: newPrice.toFixed(2), discount });
  } catch (err) {
    logger.error('product.priceChanged listener failed', { error: err.message });
  }
});

emitter.on('product.renamed', async ({ product, oldName }) => {
  try {
    await notifyAllUsersWithAB('product.renamed', {
      type: NOTIFICATION_TYPE.SYSTEM,
      title: 'Product Updated',
      body: `"${oldName}" has been renamed to "${product.name}".`,
      data: { productId: product._id.toString() },
    }, { product: product.name, oldName });
  } catch (err) {
    logger.error('product.renamed listener failed', { error: err.message });
  }
});

emitter.on('product.backInStock', async ({ product }) => {
  try {
    await notifyAllUsersWithAB('product.backInStock', {
      type: NOTIFICATION_TYPE.PROMOTIONAL,
      title: 'Back in Stock!',
      body: `${product.name} is back in stock — grab it before it sells out!`,
      data: { productId: product._id.toString() },
    }, { product: product.name });
  } catch (err) {
    logger.error('product.backInStock listener failed', { error: err.message });
  }
});

emitter.on('product.flashSale.started', async ({ product, salePrice, discount }) => {
  try {
    await notifyAllUsersWithAB('product.flashSale.started', {
      type: NOTIFICATION_TYPE.FLASH_SALE,
      title: 'Flash Sale Activated!',
      body: `${product.name} is ${discount}% off — now $${salePrice.toFixed(2)} (was $${product.price.toFixed(2)}).`,
      data: { productId: product._id.toString() },
    }, { product: product.name, discount, salePrice: salePrice.toFixed(2), originalPrice: product.price.toFixed(2) });
  } catch (err) {
    logger.error('product.flashSale.started listener failed', { error: err.message });
  }
});

module.exports = {};
