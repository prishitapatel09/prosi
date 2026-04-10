const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true, index: true },
    description: { type: String, maxlength: 2000 },
    stock: {
      quantity: { type: Number, required: true, default: 0, min: 0 },
      lowThreshold: { type: Number, default: 10, min: 0 },
      reserved: { type: Number, default: 0, min: 0 },
    },
    flashSale: {
      active: { type: Boolean, default: false },
      salePrice: { type: Number, min: 0 },
      startsAt: { type: Date },
      endsAt: { type: Date },
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ 'flashSale.active': 1, 'flashSale.startsAt': 1 });
productSchema.index({ 'stock.quantity': 1, 'stock.lowThreshold': 1 });

productSchema.virtual('stock.available').get(function () {
  return this.stock.quantity - this.stock.reserved;
});

productSchema.virtual('effectivePrice').get(function () {
  if (this.flashSale?.active && this.flashSale.salePrice != null) {
    const now = new Date();
    if (this.flashSale.startsAt <= now && this.flashSale.endsAt > now) {
      return this.flashSale.salePrice;
    }
  }
  return this.price;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
