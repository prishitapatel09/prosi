const Joi = require('joi');

const createProduct = Joi.object({
  name: Joi.string().trim().max(200).required(),
  sku: Joi.string().trim().max(50).required(),
  price: Joi.number().positive().required(),
  category: Joi.string().trim().required(),
  description: Joi.string().max(2000),
  stock: Joi.object({
    quantity: Joi.number().integer().min(0).default(0),
    lowThreshold: Joi.number().integer().min(0).default(10),
  }),
});

const updateProduct = Joi.object({
  name: Joi.string().trim().max(200),
  price: Joi.number().positive(),
  category: Joi.string().trim(),
  description: Joi.string().max(2000),
  active: Joi.boolean(),
  stock: Joi.object({
    quantity: Joi.number().integer().min(0),
    lowThreshold: Joi.number().integer().min(0),
  }),
}).min(1);

const flashSale = Joi.object({
  salePrice: Joi.number().positive().required(),
  startsAt: Joi.date().iso().required(),
  endsAt: Joi.date().iso().greater(Joi.ref('startsAt')).required(),
});

module.exports = { createProduct, updateProduct, flashSale };
