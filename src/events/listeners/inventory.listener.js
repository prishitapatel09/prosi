const emitter = require('../emitter');
const User = require('../../models/User');
const notificationService = require('../../services/notification.service');
const cloudwatchService = require('../../services/cloudwatch.service');
const logger = require('../../config/logger');
const { NOTIFICATION_TYPE } = require('../../utils/constants');

async function notifyAdmins(notification) {
  const admins = await User.find({ role: 'admin' }).select('_id');
  await Promise.all(
    admins.map((u) => notificationService.create({ userId: u._id, ...notification }))
  );
}

// --- inventory.restocked ---
emitter.on('inventory.restocked', async ({ product, quantity }) => {
  try {
    await notifyAdmins({
      type: NOTIFICATION_TYPE.SYSTEM,
      title: 'Inventory Restocked',
      body: `${product.name} (${product.sku}) restocked +${quantity} units — now ${product.stock.quantity} in stock.`,
      data: { productId: product._id.toString(), quantity: String(quantity), newStock: String(product.stock.quantity) },
    });
  } catch (err) {
    logger.error('inventory.restocked listener failed', { error: err.message });
  }
});

// --- inventory.lowStock ---
emitter.on('inventory.lowStock', async ({ product }) => {
  try {
    cloudwatchService.inventoryLowStock(
      product._id.toString(),
      product.name,
      product.stock.quantity,
      product.stock.lowThreshold
    );

    await notifyAdmins({
      type: NOTIFICATION_TYPE.LOW_STOCK,
      title: 'Low Stock Alert',
      body: `${product.name} (${product.sku}) has only ${product.stock.quantity} units left (threshold: ${product.stock.lowThreshold}).`,
      data: {
        productId: product._id.toString(),
        currentStock: String(product.stock.quantity),
        threshold: String(product.stock.lowThreshold),
      },
    });
  } catch (err) {
    logger.error('inventory.lowStock listener failed', { error: err.message });
  }
});

module.exports = {};
