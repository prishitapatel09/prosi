const router = require('express').Router();
const inventoryController = require('../controllers/inventory.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/low-stock', inventoryController.getLowStock);
router.get('/logs', authorize(ROLES.ADMIN), inventoryController.getLogs);
router.get('/:productId', inventoryController.getStock);
router.patch('/:productId/restock', authorize(ROLES.ADMIN), inventoryController.restock);

module.exports = router;
