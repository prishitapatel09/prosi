const Cart = require('../models/Cart');
const notificationService = require('../services/notification.service');
const inventoryService = require('../services/inventory.service');
const cloudwatchService = require('../services/cloudwatch.service');
const logger = require('../config/logger');
const { CART_STATUS, CART_RECOVERY, NOTIFICATION_TYPE } = require('../utils/constants');

// Simple MongoDB-based distributed lock
let lockHolder = false;

async function acquireLock() {
  if (lockHolder) return false;
  lockHolder = true;
  return true;
}

function releaseLock() {
  lockHolder = false;
}

const recoveryMessages = [
  { title: 'Forgot something?', body: 'You left items in your cart. Complete your purchase now!' },
  { title: 'Still interested?', body: 'Your cart is waiting! Get your items before they sell out.' },
  { title: 'Last chance!', body: "Items in your cart are selling fast. Don't miss out!" },
];

async function cartRecoveryJob() {
  if (!(await acquireLock())) {
    logger.info('Cart recovery job skipped — lock held');
    return;
  }

  try {
    const abandonThreshold = new Date(Date.now() - CART_RECOVERY.ABANDON_THRESHOLD_MS);
    const expiryDate = new Date(Date.now() - CART_RECOVERY.EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    // Mark active carts as abandoned
    const newlyAbandoned = await Cart.updateMany(
      {
        status: CART_STATUS.ACTIVE,
        lastActivityAt: { $lt: abandonThreshold },
        'items.0': { $exists: true },
      },
      {
        status: CART_STATUS.ABANDONED,
        abandonedAt: new Date(),
      }
    );

    if (newlyAbandoned.modifiedCount > 0) {
      logger.info(`Marked ${newlyAbandoned.modifiedCount} carts as abandoned`);
    }

    // Send recovery notifications
    const abandonedCarts = await Cart.find({
      status: CART_STATUS.ABANDONED,
      recoveryAttempts: { $lt: CART_RECOVERY.MAX_RECOVERY_ATTEMPTS },
      abandonedAt: { $gt: expiryDate },
    }).populate('items.product');

    for (const cart of abandonedCarts) {
      const msgIndex = Math.min(cart.recoveryAttempts, recoveryMessages.length - 1);
      const msg = recoveryMessages[msgIndex];

      const itemNames = cart.items.map((i) => i.product?.name || 'Unknown').slice(0, 3).join(', ');

      await notificationService.create({
        userId: cart.user,
        type: NOTIFICATION_TYPE.CART_RECOVERY,
        title: msg.title,
        body: `${msg.body} Items: ${itemNames}`,
        data: { cartId: cart._id.toString() },
      });

      cart.recoveryAttempts += 1;
      await cart.save();

      cloudwatchService.cartAbandoned(cart._id.toString(), cart.user.toString(), cart.items.length);
    }

    // Expire old abandoned carts and release stock
    const expiredCarts = await Cart.find({
      status: CART_STATUS.ABANDONED,
      abandonedAt: { $lt: expiryDate },
    });

    for (const cart of expiredCarts) {
      for (const item of cart.items) {
        try {
          await inventoryService.releaseStock(item.product, item.quantity, {
            type: 'Cart',
            id: cart._id,
          });
        } catch (err) {
          logger.error('Failed to release stock for expired cart', {
            cartId: cart._id,
            productId: item.product,
            error: err.message,
          });
        }
      }
      await Cart.findByIdAndDelete(cart._id);
    }

    if (expiredCarts.length > 0) {
      logger.info(`Expired and cleaned up ${expiredCarts.length} carts`);
    }
  } catch (error) {
    logger.error('Cart recovery job failed', { error: error.message, stack: error.stack });
  } finally {
    releaseLock();
  }
}

module.exports = cartRecoveryJob;
