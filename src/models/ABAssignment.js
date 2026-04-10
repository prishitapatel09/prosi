const mongoose = require('mongoose');

const abAssignmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    test: { type: mongoose.Schema.Types.ObjectId, ref: 'ABTest', required: true },
    variant: { type: String, required: true },
    notificationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Notification' },
    opened: { type: Boolean, default: false },
    converted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

abAssignmentSchema.index({ user: 1, test: 1 }, { unique: true });
abAssignmentSchema.index({ notificationId: 1 });

module.exports = mongoose.model('ABAssignment', abAssignmentSchema);
