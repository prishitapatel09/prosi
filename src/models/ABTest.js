const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    weight: { type: Number, required: true, min: 0, max: 100, default: 50 },
    config: {
      title: { type: String },
      body: { type: String },
      channel: { type: String },
      delayMs: { type: Number, default: 0 },
    },
    metrics: {
      sent: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      opened: { type: Number, default: 0 },
      converted: { type: Number, default: 0 },
    },
  },
  { _id: false }
);

const AB_STATUS = { DRAFT: 'draft', RUNNING: 'running', COMPLETED: 'completed' };

const abTestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, maxlength: 500 },
    status: {
      type: String,
      enum: Object.values(AB_STATUS),
      default: AB_STATUS.DRAFT,
    },
    targetEvent: { type: String, required: true },
    variants: {
      type: [variantSchema],
      validate: [(v) => v.length >= 2, 'At least 2 variants required'],
    },
    winnerVariant: { type: String },
    startedAt: { type: Date },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

abTestSchema.index({ status: 1, targetEvent: 1 });

abTestSchema.statics.AB_STATUS = AB_STATUS;

module.exports = mongoose.model('ABTest', abTestSchema);
