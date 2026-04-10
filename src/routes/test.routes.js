const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES, CART_STATUS, PUSH_STATUS } = require('../utils/constants');
const cartRecoveryJob = require('../jobs/cartRecovery.job');
const ApiError = require('../utils/apiError');
const emitter = require('../events/emitter');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Notification = require('../models/Notification');
const InventoryLog = require('../models/InventoryLog');
const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');

router.use(authenticate, authorize(ROLES.ADMIN));

// --- Cron trigger (only cart recovery remains) ---
router.post('/trigger/cart-recovery', async (req, res, next) => {
  try {
    await cartRecoveryJob();
    ApiResponse.success(res, { triggered: true }, 'Cart recovery job executed');
  } catch (error) {
    next(error);
  }
});

// --- Event-driven triggers (replaced old cron jobs) ---
router.post('/trigger/inventory-check', async (req, res, next) => {
  try {
    const lowStockProducts = await Product.find({
      active: true,
      $expr: { $lte: ['$stock.quantity', '$stock.lowThreshold'] },
    });

    for (const product of lowStockProducts) {
      emitter.emitAsync('inventory.lowStock', { product });
    }

    ApiResponse.success(res, { triggered: true, count: lowStockProducts.length },
      `Emitted inventory.lowStock for ${lowStockProducts.length} products`);
  } catch (error) {
    next(error);
  }
});

// --- Test scenarios ---
router.post('/scenario/abandon-cart', async (req, res, next) => {
  try {
    const { userId } = req.body;
    const targetUser = userId || req.user._id;

    const cart = await Cart.findOne({ user: targetUser, status: CART_STATUS.ACTIVE });
    if (!cart) {
      return ApiResponse.success(res, null, 'No active cart found for this user');
    }

    cart.lastActivityAt = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await cart.save();

    ApiResponse.success(res, cart, 'Cart backdated — run cart recovery to process');
  } catch (error) {
    next(error);
  }
});

router.post('/scenario/low-stock', async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const product = await Product.findById(productId);
    if (!product) throw ApiError.notFound('Product not found');

    product.stock.quantity = quantity ?? 3;
    await product.save();

    emitter.emitAsync('inventory.lowStock', { product });

    ApiResponse.success(res, product,
      `Stock set to ${product.stock.quantity} — low stock event emitted`);
  } catch (error) {
    next(error);
  }
});

// --- Stats ---
router.get('/stats', async (req, res, next) => {
  try {
    const [
      totalNotifications,
      unreadNotifications,
      pendingPush,
      sentPush,
      failedPush,
      skippedPush,
      totalCarts,
      activeCarts,
      abandonedCarts,
      totalLogs,
      totalProducts,
      lowStockCount,
      totalUsers,
    ] = await Promise.all([
      Notification.countDocuments(),
      Notification.countDocuments({ readAt: null }),
      Notification.countDocuments({ pushStatus: PUSH_STATUS.PENDING }),
      Notification.countDocuments({ pushStatus: PUSH_STATUS.SENT }),
      Notification.countDocuments({ pushStatus: PUSH_STATUS.FAILED }),
      Notification.countDocuments({ pushStatus: PUSH_STATUS.SKIPPED }),
      Cart.countDocuments(),
      Cart.countDocuments({ status: CART_STATUS.ACTIVE }),
      Cart.countDocuments({ status: CART_STATUS.ABANDONED }),
      InventoryLog.countDocuments(),
      Product.countDocuments({ active: true }),
      Product.countDocuments({
        active: true,
        $expr: { $lte: ['$stock.quantity', '$stock.lowThreshold'] },
      }),
      User.countDocuments(),
    ]);

    const recentNotifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('user', 'name email');

    const recentLogs = await InventoryLog.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('product', 'name sku');

    ApiResponse.success(res, {
      notifications: { total: totalNotifications, unread: unreadNotifications, pushStatus: { pending: pendingPush, sent: sentPush, failed: failedPush, skipped: skippedPush } },
      carts: { total: totalCarts, active: activeCarts, abandoned: abandonedCarts },
      inventory: { totalProducts, lowStock: lowStockCount, totalLogs },
      users: totalUsers,
      recentNotifications,
      recentLogs,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().select('name email role fcmTokens preferences lastActiveAt');
    ApiResponse.success(res, users);
  } catch (error) {
    next(error);
  }
});

router.get('/inventory-logs', async (req, res, next) => {
  try {
    const logs = await InventoryLog.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('product', 'name sku')
      .populate('performedBy', 'name email');
    ApiResponse.success(res, logs);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
