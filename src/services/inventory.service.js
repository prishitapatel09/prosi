const Product = require('../models/Product');
const InventoryLog = require('../models/InventoryLog');
const ApiError = require('../utils/apiError');
const emitter = require('../events/emitter');
const { INVENTORY_ACTION } = require('../utils/constants');
const { paginate, paginationMeta } = require('../utils/pagination');

class InventoryService {
  async getStock(productId) {
    const product = await Product.findById(productId);
    if (!product) throw ApiError.notFound('Product not found');
    return {
      productId: product._id,
      name: product.name,
      sku: product.sku,
      stock: product.stock,
      available: product.stock.quantity - product.stock.reserved,
    };
  }

  async restock(productId, quantity, performedBy) {
    const before = await Product.findById(productId);
    const product = await Product.findOneAndUpdate(
      { _id: productId },
      { $inc: { 'stock.quantity': quantity } },
      { new: true }
    );
    if (!product) throw ApiError.notFound('Product not found');

    await this._logChange(product._id, INVENTORY_ACTION.RESTOCK, quantity,
      product.stock.quantity - quantity, product.stock.quantity, performedBy);

    emitter.emitAsync('inventory.restocked', { product, quantity, performedBy });

    if (before && before.stock.quantity === 0 && product.stock.quantity > 0) {
      emitter.emitAsync('product.backInStock', { product });
    }

    return product;
  }

  async reserveStock(productId, quantity, reference) {
    const product = await Product.findOneAndUpdate(
      {
        _id: productId,
        $expr: { $gte: [{ $subtract: ['$stock.quantity', '$stock.reserved'] }, quantity] },
      },
      { $inc: { 'stock.reserved': quantity } },
      { new: true }
    );

    if (!product) throw ApiError.conflict('Insufficient stock available');

    await this._logChange(product._id, INVENTORY_ACTION.RESERVE, quantity,
      product.stock.reserved - quantity, product.stock.reserved, null, reference);

    return product;
  }

  async releaseStock(productId, quantity, reference) {
    const product = await Product.findOneAndUpdate(
      { _id: productId, 'stock.reserved': { $gte: quantity } },
      { $inc: { 'stock.reserved': -quantity } },
      { new: true }
    );

    if (!product) throw ApiError.conflict('Cannot release more stock than reserved');

    await this._logChange(product._id, INVENTORY_ACTION.RELEASE, -quantity,
      product.stock.reserved + quantity, product.stock.reserved, null, reference);

    return product;
  }

  async deductStock(productId, quantity, reference) {
    const product = await Product.findOneAndUpdate(
      { _id: productId, 'stock.quantity': { $gte: quantity }, 'stock.reserved': { $gte: quantity } },
      { $inc: { 'stock.quantity': -quantity, 'stock.reserved': -quantity } },
      { new: true }
    );

    if (!product) throw ApiError.conflict('Insufficient stock for deduction');

    await this._logChange(product._id, INVENTORY_ACTION.SALE, -quantity,
      product.stock.quantity + quantity, product.stock.quantity, null, reference);

    if (product.stock.quantity <= product.stock.lowThreshold) {
      emitter.emitAsync('inventory.lowStock', { product });
    }

    return product;
  }

  async getLowStockProducts() {
    return Product.find({
      active: true,
      $expr: { $lte: ['$stock.quantity', '$stock.lowThreshold'] },
    }).sort({ 'stock.quantity': 1 });
  }

  async getLogs(options) {
    const filter = {};
    if (options.productId) filter.product = options.productId;
    if (options.action) filter.action = options.action;

    const total = await InventoryLog.countDocuments(filter);
    const { query, page, limit } = paginate(
      InventoryLog.find(filter).populate('product', 'name sku'),
      options
    );
    const logs = await query;

    return { logs, pagination: paginationMeta(total, page, limit) };
  }

  async _logChange(productId, action, quantityChange, previousQty, newQty, performedBy, reference) {
    return InventoryLog.create({
      product: productId,
      action,
      quantityChange,
      previousQty,
      newQty,
      ...(performedBy && { performedBy }),
      ...(reference && { reference }),
    });
  }
}

module.exports = new InventoryService();
