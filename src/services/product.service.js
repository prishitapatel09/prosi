const Product = require('../models/Product');
const ApiError = require('../utils/apiError');
const emitter = require('../events/emitter');
const { paginate, paginationMeta } = require('../utils/pagination');

class ProductService {
  async create(data) {
    const product = await Product.create(data);
    emitter.emitAsync('product.created', { product });
    return product;
  }

  async getById(id) {
    const product = await Product.findById(id);
    if (!product) throw ApiError.notFound('Product not found');
    return product;
  }

  async list(options) {
    const filter = { active: true };
    if (options.category) filter.category = options.category;
    if (options.search) {
      filter.name = { $regex: options.search, $options: 'i' };
    }

    const total = await Product.countDocuments(filter);
    const { query, page, limit } = paginate(Product.find(filter), options);
    const products = await query;

    return { products, pagination: paginationMeta(total, page, limit) };
  }

  async update(id, data) {
    const before = await Product.findById(id);
    if (!before) throw ApiError.notFound('Product not found');

    const update = { ...data };
    if (update.stock) {
      if (update.stock.quantity != null) update['stock.quantity'] = update.stock.quantity;
      if (update.stock.lowThreshold != null) update['stock.lowThreshold'] = update.stock.lowThreshold;
      delete update.stock;
    }
    const product = await Product.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });

    if (data.price != null && data.price !== before.price) {
      emitter.emitAsync('product.priceChanged', {
        product,
        oldPrice: before.price,
        newPrice: data.price,
      });
    }

    if (data.name && data.name !== before.name) {
      emitter.emitAsync('product.renamed', { product, oldName: before.name });
    }

    const newQty = update['stock.quantity'];
    if (newQty != null && newQty !== before.stock.quantity) {
      if (newQty <= (product.stock.lowThreshold || 10)) {
        emitter.emitAsync('inventory.lowStock', { product });
      }
      if (before.stock.quantity === 0 && newQty > 0) {
        emitter.emitAsync('product.backInStock', { product });
      }
    }

    return product;
  }

  async setFlashSale(id, saleData) {
    const product = await Product.findById(id);
    if (!product) throw ApiError.notFound('Product not found');

    if (saleData.salePrice >= product.price) {
      throw ApiError.badRequest('Sale price must be less than regular price');
    }

    product.flashSale = {
      active: true,
      salePrice: saleData.salePrice,
      startsAt: saleData.startsAt,
      endsAt: saleData.endsAt,
    };
    await product.save();

    const disc = Math.round((1 - saleData.salePrice / product.price) * 100);
    emitter.emitAsync('product.flashSale.started', {
      product,
      salePrice: saleData.salePrice,
      discount: disc,
    });

    return product;
  }

  async endFlashSale(id) {
    const product = await Product.findByIdAndUpdate(
      id,
      { 'flashSale.active': false },
      { new: true }
    );
    if (!product) throw ApiError.notFound('Product not found');
    emitter.emitAsync('product.flashSale.ended', { product });
    return product;
  }
}

module.exports = new ProductService();
