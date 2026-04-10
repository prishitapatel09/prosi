const productService = require('../services/product.service');
const ApiResponse = require('../utils/apiResponse');

exports.create = async (req, res, next) => {
  try {
    const product = await productService.create(req.body);
    ApiResponse.created(res, product);
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const product = await productService.getById(req.params.id);
    ApiResponse.success(res, product);
  } catch (error) {
    next(error);
  }
};

exports.list = async (req, res, next) => {
  try {
    const result = await productService.list(req.query);
    ApiResponse.paginated(res, result.products, result.pagination);
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const product = await productService.update(req.params.id, req.body);
    ApiResponse.success(res, product, 'Product updated');
  } catch (error) {
    next(error);
  }
};

exports.setFlashSale = async (req, res, next) => {
  try {
    const product = await productService.setFlashSale(req.params.id, req.body);
    ApiResponse.success(res, product, 'Flash sale activated');
  } catch (error) {
    next(error);
  }
};

exports.endFlashSale = async (req, res, next) => {
  try {
    const product = await productService.endFlashSale(req.params.id);
    ApiResponse.success(res, product, 'Sale ended');
  } catch (error) {
    next(error);
  }
};
