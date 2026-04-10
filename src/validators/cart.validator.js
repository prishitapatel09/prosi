const Joi = require('joi');

const addItem = Joi.object({
  productId: Joi.string().hex().length(24).required(),
  quantity: Joi.number().integer().min(1).required(),
});

const updateItem = Joi.object({
  quantity: Joi.number().integer().min(1).required(),
});

const checkout = Joi.object({
  shippingAddress: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
    country: Joi.string().default('US'),
  }).required(),
});

module.exports = { addItem, updateItem, checkout };
