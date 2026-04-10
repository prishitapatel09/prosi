const cartService = require('../services/cart.service');
const orderService = require('../services/order.service');
const ApiResponse = require('../utils/apiResponse');

exports.getCart = async (req, res, next) => {
  try {
    const cart = await cartService.getOrCreateCart(req.user._id);
    ApiResponse.success(res, cart);
  } catch (error) {
    next(error);
  }
};

exports.addItem = async (req, res, next) => {
  try {
    const cart = await cartService.addItem(req.user._id, req.body.productId, req.body.quantity);
    ApiResponse.success(res, cart, 'Item added to cart');
  } catch (error) {
    next(error);
  }
};

exports.updateItem = async (req, res, next) => {
  try {
    const cart = await cartService.updateItemQuantity(req.user._id, req.params.productId, req.body.quantity);
    ApiResponse.success(res, cart, 'Cart updated');
  } catch (error) {
    next(error);
  }
};

exports.removeItem = async (req, res, next) => {
  try {
    const cart = await cartService.removeItem(req.user._id, req.params.productId);
    ApiResponse.success(res, cart, 'Item removed from cart');
  } catch (error) {
    next(error);
  }
};

exports.checkout = async (req, res, next) => {
  try {
    await cartService.checkout(req.user._id, req.body.shippingAddress);
    const order = await orderService.createFromCart(req.user._id, req.body.shippingAddress);
    ApiResponse.created(res, order, 'Order placed successfully');
  } catch (error) {
    next(error);
  }
};
