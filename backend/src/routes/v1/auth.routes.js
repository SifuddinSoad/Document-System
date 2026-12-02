const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const controller = require('../../controllers/auth.controller');
const validate = require('../../middlewares/validate');
const auth = require('../../middlewares/auth');
const { registerSchema, loginSchema } = require('../../validators/auth.validator');

// Stricter limit for credential endpoints.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });

router.post('/register', authLimiter, validate(registerSchema), controller.register);
router.post('/login', authLimiter, validate(loginSchema), controller.login);
router.get('/me', auth, controller.me);

module.exports = router;
