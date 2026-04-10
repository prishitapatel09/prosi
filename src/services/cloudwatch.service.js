const logger = require('../config/logger');

class CloudWatchService {
  emitMetric(namespace, metricName, value, unit = 'Count', dimensions = {}) {
    const dimKeys = Object.keys(dimensions);
    const metric = {
      _aws: {
        Timestamp: Date.now(),
        CloudWatchMetrics: [
          {
            Namespace: namespace,
            Dimensions: dimKeys.length ? [dimKeys] : [],
            Metrics: [{ Name: metricName, Unit: unit }],
          },
        ],
      },
      ...dimensions,
      [metricName]: value,
    };

    logger.info(JSON.stringify(metric));
  }

  inventoryLowStock(productId, productName, currentQty, threshold) {
    this.emitMetric('Prosi/Inventory', 'LowStockAlert', 1, 'Count', {
      ProductId: productId,
      ProductName: productName,
    });
    logger.warn('Low stock alert', { productId, productName, currentQty, threshold });
  }

  cartAbandoned(cartId, userId, itemCount) {
    this.emitMetric('Prosi/Cart', 'CartAbandoned', 1, 'Count', {
      UserId: userId,
    });
    logger.info('Cart abandoned', { cartId, userId, itemCount });
  }
}

module.exports = new CloudWatchService();
