const router = require('express').Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');
const { register, login, refresh } = require('../validators/auth.validator');

router.post('/register', authLimiter, validate(register), authController.register);
router.post('/login', authLimiter, validate(login), authController.login);
router.post('/refresh', validate(refresh), authController.refresh);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
