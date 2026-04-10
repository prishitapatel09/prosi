const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { paginate, paginationMeta } = require('../utils/pagination');

class UserService {
  async getProfile(userId) {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound('User not found');
    return user;
  }

  async updateProfile(userId, updates) {
    const allowed = ['name', 'preferences'];
    const filtered = {};
    for (const key of allowed) {
      if (updates[key] !== undefined) filtered[key] = updates[key];
    }

    const user = await User.findByIdAndUpdate(userId, filtered, {
      new: true,
      runValidators: true,
    });
    if (!user) throw ApiError.notFound('User not found');
    return user;
  }

  async updateFcmToken(userId, fcmToken) {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound('User not found');

    if (!user.fcmTokens.includes(fcmToken)) {
      user.fcmTokens.push(fcmToken);
      if (user.fcmTokens.length > 5) {
        user.fcmTokens = user.fcmTokens.slice(-5);
      }
      await user.save();
    }
    return user;
  }

  async listUsers(options) {
    const filter = {};
    if (options.role) filter.role = options.role;

    const total = await User.countDocuments(filter);
    const { query, page, limit } = paginate(User.find(filter), options);
    const users = await query;

    return { users, pagination: paginationMeta(total, page, limit) };
  }
}

module.exports = new UserService();
