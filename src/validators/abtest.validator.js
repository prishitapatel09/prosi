const Joi = require('joi');

const variantSchema = Joi.object({
  id: Joi.string().trim().required(),
  weight: Joi.number().min(0).max(100).required(),
  config: Joi.object({
    title: Joi.string().allow('').max(200),
    body: Joi.string().allow('').max(1000),
    channel: Joi.string().valid('push', 'in_app', 'both'),
    delayMs: Joi.number().integer().min(0),
  }),
});

const createABTest = Joi.object({
  name: Joi.string().trim().max(100).required(),
  description: Joi.string().max(500),
  targetEvent: Joi.string().trim().required(),
  variants: Joi.array().items(variantSchema).min(2).required(),
});

const stopABTest = Joi.object({
  winnerVariant: Joi.string().trim(),
});

module.exports = { createABTest, stopABTest };
