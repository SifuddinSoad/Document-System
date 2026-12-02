const router = require('express').Router();
const auth = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');
const { searchUser } = require('../../controllers/share.controller');
const { userSearchSchema } = require('../../validators/share.validator');

router.get('/search', auth, validate(userSearchSchema, 'query'), searchUser);

module.exports = router;
