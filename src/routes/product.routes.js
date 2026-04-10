const router = require('express').Router();
const productController = require('../controllers/product.controller');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createProduct, updateProduct, flashSale } = require('../validators/product.validator');
const { ROLES } = require('../utils/constants');

router.get('/', productController.list);
router.get('/:id', productController.getById);

router.use(authenticate, authorize(ROLES.ADMIN));
router.post('/', validate(createProduct), productController.create);
router.patch('/:id', validate(updateProduct), productController.update);
router.post('/:id/flash-sale', validate(flashSale), productController.setFlashSale);
router.delete('/:id/flash-sale', productController.endFlashSale);

module.exports = router;
