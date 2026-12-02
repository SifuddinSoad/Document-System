const router = require('express').Router();
const auth = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');
const controller = require('../../controllers/attachment.controller');
const { idParam } = require('../../validators/common');

router.use(auth);
router.get('/:id/download', validate(idParam, 'params'), controller.download);
router.delete('/:id', validate(idParam, 'params'), controller.remove);

module.exports = router;
