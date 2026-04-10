const mongoose = require('mongoose');
const { INVENTORY_ACTION } = require('../utils/constants');

const inventoryLogSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    action: {
      type: String,
      enum: Object.values(INVENTORY_ACTION),
      required: true,
    },
    quantityChange: { type: Number, required: true },
    previousQty: { type: Number, required: true },
    newQty: { type: Number, required: true },
    reference: {
      type: { type: String },
      id: { type: mongoose.Schema.Types.ObjectId },
    },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

inventoryLogSchema.index({ product: 1, createdAt: -1 });
inventoryLogSchema.index({ action: 1 });

module.exports = mongoose.model('InventoryLog', inventoryLogSchema);
