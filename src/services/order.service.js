const Order = require('../models/Order');
const Cart = require('../models/Cart');
const ApiError = require('../utils/apiError');
const inventoryService = require('./inventory.service');
const emitter = require('../events/emitter');
const logger = require('../config/logger');
const { ORDER_STATUS, CART_STATUS } = require('../utils/constants');
const { paginate, paginationMeta } = require('../utils/pagination');

class OrderService {
  async createFromCart(userId, shippingAddress) {
    const cart = await Cart.findOne({ user: userId, status: CART_STATUS.CONVERTED }).populate('items.product');
    if (!cart || cart.items.length === 0) throw ApiError.badRequest('No converted cart found');

    const orderItems = cart.items.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      quantity: item.quantity,
      price: item.priceAtAdd,
    }));

    const total = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    for (const item of cart.items) {
      await inventoryService.deductStock(item.product._id, item.quantity, {
        type: 'Order',
        id: null,
      });
    }

    const order = await Order.create({
      user: userId,
      orderNumber,
      items: orderItems,
      total,
      status: ORDER_STATUS.PENDING,
      statusHistory: [{ status: ORDER_STATUS.PENDING }],
      shippingAddress,
    });

    cart.status = CART_STATUS.CONVERTED;
    await cart.save();

    emitter.emitAsync('order.placed', { order, userId });

    const abTestService = require('./abtest.service');
    for (const item of order.items) {
      abTestService.trackConversion(userId, item.product.toString()).catch((err) =>
        logger.error('A/B trackConversion failed', { error: err.message })
      );
    }

    return order;
  }

  async getById(orderId, userId) {
    const filter = { _id: orderId };
    if (userId) filter.user = userId;

    const order = await Order.findOne(filter).populate('items.product', 'name sku');
    if (!order) throw ApiError.notFound('Order not found');
    return order;
  }

  async listByUser(userId, options) {
    const filter = { user: userId };
    if (options.status) filter.status = options.status;

    const total = await Order.countDocuments(filter);
    const { query, page, limit } = paginate(Order.find(filter), options);
    const orders = await query;

    return { orders, pagination: paginationMeta(total, page, limit) };
  }

  async updateStatus(orderId, status, note) {
    const order = await Order.findById(orderId);
    if (!order) throw ApiError.notFound('Order not found');

    const validTransitions = {
      [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
      [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.SHIPPED, ORDER_STATUS.CANCELLED],
      [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED],
    };

    const allowed = validTransitions[order.status];
    if (!allowed?.includes(status)) {
      throw ApiError.badRequest(`Cannot transition from ${order.status} to ${status}`);
    }

    order.status = status;
    order.statusHistory.push({ status, note, changedAt: new Date() });
    await order.save();

    emitter.emitAsync('order.statusChanged', { order, status });

    return order;
  }

  async cancel(orderId, userId) {
    const order = await Order.findOne({ _id: orderId, user: userId });
    if (!order) throw ApiError.notFound('Order not found');

    if (![ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED].includes(order.status)) {
      throw ApiError.badRequest('Order cannot be cancelled at this stage');
    }

    order.status = ORDER_STATUS.CANCELLED;
    order.statusHistory.push({ status: ORDER_STATUS.CANCELLED, changedAt: new Date() });
    await order.save();

    for (const item of order.items) {
      await inventoryService.restock(item.product, item.quantity, order.user);
    }

    emitter.emitAsync('order.cancelled', { order });

    return order;
  }
}

module.exports = new OrderService();
