const router = require('express').Router();
const orderController = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/', orderController.list);
router.get('/:id', orderController.getById);
router.patch('/:id/status', authorize(ROLES.ADMIN), orderController.updateStatus);
router.post('/:id/cancel', orderController.cancel);

module.exports = router;
