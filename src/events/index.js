const logger = require('../config/logger');

function registerListeners() {
  require('./listeners/product.listener');
  require('./listeners/order.listener');
  require('./listeners/inventory.listener');
  logger.info('Event listeners registered');
}

module.exports = { registerListeners };
