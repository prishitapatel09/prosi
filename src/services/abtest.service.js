const ABTest = require('../models/ABTest');
const ABAssignment = require('../models/ABAssignment');
const ApiError = require('../utils/apiError');
const logger = require('../config/logger');

const { AB_STATUS } = ABTest;

class ABTestService {
  async create(data) {
    return ABTest.create(data);
  }

  async list(filter = {}) {
    return ABTest.find(filter).sort({ createdAt: -1 });
  }

  async getById(id) {
    const test = await ABTest.findById(id);
    if (!test) throw ApiError.notFound('A/B test not found');
    return test;
  }

  async start(id) {
    const test = await this.getById(id);
    if (test.status !== AB_STATUS.DRAFT) {
      throw ApiError.badRequest(`Cannot start test in "${test.status}" status`);
    }
    test.status = AB_STATUS.RUNNING;
    test.startedAt = new Date();
    return test.save();
  }

  async stop(id, winnerVariant) {
    const test = await this.getById(id);
    if (test.status !== AB_STATUS.RUNNING) {
      throw ApiError.badRequest(`Cannot stop test in "${test.status}" status`);
    }
    if (winnerVariant) {
      const valid = test.variants.some((v) => v.id === winnerVariant);
      if (!valid) throw ApiError.badRequest(`Variant "${winnerVariant}" not found in test`);
      test.winnerVariant = winnerVariant;
    }
    test.status = AB_STATUS.COMPLETED;
    test.endedAt = new Date();
    return test.save();
  }

  async assign(userId, eventName) {
    const test = await ABTest.findOne({ targetEvent: eventName, status: AB_STATUS.RUNNING });
    if (!test) return null;

    const existing = await ABAssignment.findOne({ user: userId, test: test._id });
    if (existing) {
      const variant = test.variants.find((v) => v.id === existing.variant);
      return variant ? { ...variant.toObject(), testId: test._id } : null;
    }

    const variant = this._weightedRandom(test.variants);
    await ABAssignment.create({ user: userId, test: test._id, variant: variant.id });

    await ABTest.updateOne(
      { _id: test._id, 'variants.id': variant.id },
      { $inc: { 'variants.$.metrics.sent': 1 } }
    );

    return { ...variant.toObject(), testId: test._id };
  }

  _weightedRandom(variants) {
    const total = variants.reduce((s, v) => s + v.weight, 0);
    let rand = Math.random() * total;
    for (const v of variants) {
      rand -= v.weight;
      if (rand <= 0) return v;
    }
    return variants[variants.length - 1];
  }

  async trackOpen(notificationId) {
    const assignment = await ABAssignment.findOneAndUpdate(
      { notificationId, opened: false },
      { opened: true },
      { new: true }
    );
    if (!assignment) return;

    await ABTest.updateOne(
      { _id: assignment.test, 'variants.id': assignment.variant },
      { $inc: { 'variants.$.metrics.opened': 1 } }
    );
  }

  async trackConversion(userId, productId) {
    const assignments = await ABAssignment.find({ user: userId, converted: false })
      .populate({ path: 'notificationId', select: 'data' });

    for (const assignment of assignments) {
      const notifProductId = assignment.notificationId?.data?.productId;
      if (notifProductId && notifProductId === productId) {
        assignment.converted = true;
        await assignment.save();

        await ABTest.updateOne(
          { _id: assignment.test, 'variants.id': assignment.variant },
          { $inc: { 'variants.$.metrics.converted': 1 } }
        );
      }
    }
  }

  async getResults(testId) {
    const test = await this.getById(testId);
    const totalAssignments = await ABAssignment.countDocuments({ test: testId });

    const results = test.variants.map((v) => {
      const m = v.metrics;
      return {
        variantId: v.id,
        weight: v.weight,
        config: v.config,
        metrics: m,
        openRate: m.sent > 0 ? ((m.opened / m.sent) * 100).toFixed(2) : '0.00',
        conversionRate: m.sent > 0 ? ((m.converted / m.sent) * 100).toFixed(2) : '0.00',
      };
    });

    return {
      test: {
        _id: test._id,
        name: test.name,
        status: test.status,
        targetEvent: test.targetEvent,
        winnerVariant: test.winnerVariant,
        startedAt: test.startedAt,
        endedAt: test.endedAt,
      },
      totalAssignments,
      results,
    };
  }
}

module.exports = new ABTestService();
