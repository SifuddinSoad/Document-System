const router = require('express').Router();

router.use('/health', require('./health.routes'));
router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/documents', require('./document.routes'));
router.use('/attachments', require('./attachment.routes'));

module.exports = router;
