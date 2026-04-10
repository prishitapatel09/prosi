const router = require('express').Router();
const notificationController = require('../controllers/notification.controller');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { send, broadcast } = require('../validators/notification.validator');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/', notificationController.list);
router.patch('/:id/read', notificationController.markAsRead);
router.patch('/read-all', notificationController.markAllAsRead);
router.get('/unread-count', notificationController.getUnreadCount);
router.post('/send', authorize(ROLES.ADMIN), validate(send), notificationController.send);
router.post('/broadcast', authorize(ROLES.ADMIN), validate(broadcast), notificationController.broadcast);

module.exports = router;
