const router = require('express').Router();
const userController = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/me', userController.getMe);
router.patch('/me', userController.updateMe);
router.put('/me/fcm-token', userController.updateFcmToken);
router.get('/', authorize(ROLES.ADMIN), userController.listUsers);

module.exports = router;
