const userService = require('../services/user.service');
const ApiResponse = require('../utils/apiResponse');

exports.getMe = async (req, res, next) => {
  try {
    const user = await userService.getProfile(req.user._id);
    ApiResponse.success(res, user);
  } catch (error) {
    next(error);
  }
};

exports.updateMe = async (req, res, next) => {
  try {
    const user = await userService.updateProfile(req.user._id, req.body);
    ApiResponse.success(res, user, 'Profile updated');
  } catch (error) {
    next(error);
  }
};

exports.updateFcmToken = async (req, res, next) => {
  try {
    const user = await userService.updateFcmToken(req.user._id, req.body.fcmToken);
    ApiResponse.success(res, user, 'FCM token updated');
  } catch (error) {
    next(error);
  }
};

exports.listUsers = async (req, res, next) => {
  try {
    const result = await userService.listUsers(req.query);
    ApiResponse.paginated(res, result.users, result.pagination);
  } catch (error) {
    next(error);
  }
};
