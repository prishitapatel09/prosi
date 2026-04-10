const inventoryService = require('../services/inventory.service');
const ApiResponse = require('../utils/apiResponse');

exports.getStock = async (req, res, next) => {
  try {
    const stock = await inventoryService.getStock(req.params.productId);
    ApiResponse.success(res, stock);
  } catch (error) {
    next(error);
  }
};

exports.restock = async (req, res, next) => {
  try {
    const product = await inventoryService.restock(
      req.params.productId,
      req.body.quantity,
      req.user._id
    );
    ApiResponse.success(res, product, 'Stock updated');
  } catch (error) {
    next(error);
  }
};

exports.getLowStock = async (req, res, next) => {
  try {
    const products = await inventoryService.getLowStockProducts();
    ApiResponse.success(res, products);
  } catch (error) {
    next(error);
  }
};

exports.getLogs = async (req, res, next) => {
  try {
    const result = await inventoryService.getLogs(req.query);
    ApiResponse.paginated(res, result.logs, result.pagination);
  } catch (error) {
    next(error);
  }
};
