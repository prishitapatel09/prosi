module.exports = {
  ROLES: {
    CUSTOMER: 'customer',
    ADMIN: 'admin',
  },

  CART_STATUS: {
    ACTIVE: 'active',
    ABANDONED: 'abandoned',
    CONVERTED: 'converted',
    RECOVERED: 'recovered',
  },

  ORDER_STATUS: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled',
  },

  NOTIFICATION_TYPE: {
    CART_RECOVERY: 'cart_recovery',
    FLASH_SALE: 'flash_sale',
    ORDER_UPDATE: 'order_update',
    LOW_STOCK: 'low_stock',
    PROMOTIONAL: 'promotional',
    SYSTEM: 'system',
  },

  NOTIFICATION_CHANNEL: {
    PUSH: 'push',
    IN_APP: 'in_app',
    BOTH: 'both',
  },

  PUSH_STATUS: {
    PENDING: 'pending',
    SENT: 'sent',
    PARTIAL: 'partial',
    FAILED: 'failed',
    SKIPPED: 'skipped',
  },

  INVENTORY_ACTION: {
    RESTOCK: 'restock',
    SALE: 'sale',
    RESERVE: 'reserve',
    RELEASE: 'release',
    ADJUSTMENT: 'adjustment',
  },

  CART_RECOVERY: {
    ABANDON_THRESHOLD_MS: 60 * 60 * 1000,        // 1 hour
    MAX_RECOVERY_ATTEMPTS: 3,
    EXPIRY_DAYS: 7,
  },

  FLASH_SALE: {
    FCM_BATCH_SIZE: 500,
  },

  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
  },
};
