const Joi = require('joi');
const { NOTIFICATION_TYPE, NOTIFICATION_CHANNEL } = require('../utils/constants');

const send = Joi.object({
  userId: Joi.string().hex().length(24).required(),
  type: Joi.string().valid(...Object.values(NOTIFICATION_TYPE)).required(),
  title: Joi.string().max(200).required(),
  body: Joi.string().max(1000).required(),
  data: Joi.object(),
  channel: Joi.string().valid(...Object.values(NOTIFICATION_CHANNEL)),
});

const broadcast = Joi.object({
  type: Joi.string().valid(...Object.values(NOTIFICATION_TYPE)).required(),
  title: Joi.string().max(200).required(),
  body: Joi.string().max(1000).required(),
  data: Joi.object(),
  channel: Joi.string().valid(...Object.values(NOTIFICATION_CHANNEL)),
  role: Joi.string().valid('customer', 'admin'),
});

module.exports = { send, broadcast };
