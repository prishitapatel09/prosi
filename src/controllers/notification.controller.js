const notificationService = require('../services/notification.service');
const ApiResponse = require('../utils/apiResponse');

exports.list = async (req, res, next) => {
  try {
    const result = await notificationService.getUserNotifications(req.user._id, req.query);
    ApiResponse.paginated(res, result.notifications, result.pagination);
  } catch (error) {
    next(error);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const notification = await notificationService.markAsRead(req.params.id, req.user._id);
    ApiResponse.success(res, notification, 'Marked as read');
  } catch (error) {
    next(error);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    const result = await notificationService.markAllAsRead(req.user._id);
    ApiResponse.success(res, result, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
};

exports.getUnreadCount = async (req, res, next) => {
  try {
    const count = await notificationService.getUnreadCount(req.user._id);
    ApiResponse.success(res, { count });
  } catch (error) {
    next(error);
  }
};

exports.send = async (req, res, next) => {
  try {
    const notification = await notificationService.sendToUser(req.body.userId, req.body);
    ApiResponse.created(res, notification, 'Notification sent');
  } catch (error) {
    next(error);
  }
};

exports.broadcast = async (req, res, next) => {
  try {
    const result = await notificationService.broadcast(req.body);
    ApiResponse.success(res, result, 'Broadcast sent');
  } catch (error) {
    next(error);
  }
};
