const router = require('express').Router();
const cartController = require('../controllers/cart.controller');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { addItem, updateItem, checkout } = require('../validators/cart.validator');

router.use(authenticate);

router.get('/', cartController.getCart);
router.post('/items', validate(addItem), cartController.addItem);
router.patch('/items/:productId', validate(updateItem), cartController.updateItem);
router.delete('/items/:productId', cartController.removeItem);
router.post('/checkout', validate(checkout), cartController.checkout);

module.exports = router;
