const orderService = require('../services/order.service');
const ApiResponse = require('../utils/apiResponse');

exports.list = async (req, res, next) => {
  try {
    const result = await orderService.listByUser(req.user._id, req.query);
    ApiResponse.paginated(res, result.orders, result.pagination);
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const userId = req.user.role === 'admin' ? null : req.user._id;
    const order = await orderService.getById(req.params.id, userId);
    ApiResponse.success(res, order);
  } catch (error) {
    next(error);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const order = await orderService.updateStatus(req.params.id, req.body.status, req.body.note);
    ApiResponse.success(res, order, 'Order status updated');
  } catch (error) {
    next(error);
  }
};

exports.cancel = async (req, res, next) => {
  try {
    const order = await orderService.cancel(req.params.id, req.user._id);
    ApiResponse.success(res, order, 'Order cancelled');
  } catch (error) {
    next(error);
  }
};
