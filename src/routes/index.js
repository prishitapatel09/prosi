const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/products', require('./product.routes'));
router.use('/cart', require('./cart.routes'));
router.use('/orders', require('./order.routes'));
router.use('/notifications', require('./notification.routes'));
router.use('/inventory', require('./inventory.routes'));
router.use('/admin/test', require('./test.routes'));
router.use('/ab-tests', require('./abtest.routes'));

module.exports = router;
