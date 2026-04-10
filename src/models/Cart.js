const mongoose = require('mongoose');
const { CART_STATUS } = require('../utils/constants');

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    priceAtAdd: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [cartItemSchema],
    status: {
      type: String,
      enum: Object.values(CART_STATUS),
      default: CART_STATUS.ACTIVE,
    },
    recoveryAttempts: { type: Number, default: 0 },
    abandonedAt: { type: Date },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

cartSchema.index({ status: 1, lastActivityAt: 1 });
cartSchema.index({ status: 1, abandonedAt: 1 });

cartSchema.methods.getTotal = function () {
  return this.items.reduce((sum, item) => sum + item.priceAtAdd * item.quantity, 0);
};

module.exports = mongoose.model('Cart', cartSchema);
