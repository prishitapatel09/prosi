const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/apiError');
const inventoryService = require('./inventory.service');
const { CART_STATUS } = require('../utils/constants');

class CartService {
  async getOrCreateCart(userId) {
    let cart = await Cart.findOne({ user: userId, status: CART_STATUS.ACTIVE }).populate('items.product');
    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
    }
    return cart;
  }

  async addItem(userId, productId, quantity) {
    const product = await Product.findById(productId);
    if (!product) throw ApiError.notFound('Product not found');
    if (!product.active) throw ApiError.badRequest('Product is not available');

    const available = product.stock.quantity - product.stock.reserved;
    if (available < quantity) throw ApiError.conflict('Insufficient stock');

    let cart = await this.getOrCreateCart(userId);
    const existingItem = cart.items.find((i) => i.product._id?.toString() === productId || i.product.toString() === productId);

    if (existingItem) {
      const totalQty = existingItem.quantity + quantity;
      if (available < totalQty) throw ApiError.conflict('Insufficient stock for requested quantity');
      existingItem.quantity = totalQty;
      existingItem.priceAtAdd = product.effectivePrice || product.price;
    } else {
      cart.items.push({
        product: productId,
        quantity,
        priceAtAdd: product.effectivePrice || product.price,
      });
    }

    // Reserve stock
    await inventoryService.reserveStock(productId, quantity, { type: 'Cart', id: cart._id });

    cart.lastActivityAt = new Date();
    cart.status = CART_STATUS.ACTIVE;
    cart.abandonedAt = null;
    await cart.save();

    return cart.populate('items.product');
  }

  async updateItemQuantity(userId, productId, quantity) {
    const cart = await Cart.findOne({ user: userId, status: CART_STATUS.ACTIVE });
    if (!cart) throw ApiError.notFound('Cart not found');

    const item = cart.items.find((i) => i.product.toString() === productId);
    if (!item) throw ApiError.notFound('Item not in cart');

    const diff = quantity - item.quantity;
    if (diff > 0) {
      await inventoryService.reserveStock(productId, diff, { type: 'Cart', id: cart._id });
    } else if (diff < 0) {
      await inventoryService.releaseStock(productId, Math.abs(diff), { type: 'Cart', id: cart._id });
    }

    item.quantity = quantity;
    cart.lastActivityAt = new Date();
    await cart.save();

    return cart.populate('items.product');
  }

  async removeItem(userId, productId) {
    const cart = await Cart.findOne({ user: userId, status: CART_STATUS.ACTIVE });
    if (!cart) throw ApiError.notFound('Cart not found');

    const item = cart.items.find((i) => i.product.toString() === productId);
    if (!item) throw ApiError.notFound('Item not in cart');

    // Release reserved stock
    await inventoryService.releaseStock(productId, item.quantity, { type: 'Cart', id: cart._id });

    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    cart.lastActivityAt = new Date();
    await cart.save();

    return cart.populate('items.product');
  }

  async checkout(userId, shippingAddress) {
    const cart = await Cart.findOne({ user: userId, status: CART_STATUS.ACTIVE }).populate('items.product');
    if (!cart || cart.items.length === 0) throw ApiError.badRequest('Cart is empty');

    cart.status = CART_STATUS.CONVERTED;
    await cart.save();

    return { cart, shippingAddress };
  }
}

module.exports = new CartService();
