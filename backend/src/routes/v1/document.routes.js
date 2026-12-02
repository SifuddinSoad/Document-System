const router = require('express').Router();
const auth = require('../../middlewares/auth');
const validate = require('../../middlewares/validate');
const loadDocument = require('../../middlewares/loadDocument');
const { importFile, attachmentFile, imageFile } = require('../../middlewares/upload');
const documentController = require('../../controllers/document.controller');
const importController = require('../../controllers/import.controller');
const shareController = require('../../controllers/share.controller');
const attachmentController = require('../../controllers/attachment.controller');
const { idParam } = require('../../validators/common');
const v = require('../../validators/document.validator');
const s = require('../../validators/share.validator');
const c = require('../../validators/collab.validator');
const collab = require('../../controllers/collab.controller');

router.use(auth);

router.get('/', validate(v.listQuerySchema, 'query'), documentController.list);
router.post('/', validate(v.createSchema), documentController.create);
router.post('/import', importFile, importController.importAsNew);

router.get('/:id', validate(idParam, 'params'), loadDocument('viewer'), documentController.get);
router.patch('/:id', validate(idParam, 'params'), validate(v.updateSchema), loadDocument('suggester'), documentController.update);
router.delete('/:id', validate(idParam, 'params'), loadDocument('viewer'), documentController.remove);
router.get('/:id/export', validate(idParam, 'params'), validate(v.exportQuerySchema, 'query'), loadDocument('viewer'), documentController.exportFile);
router.post('/:id/import', validate(idParam, 'params'), validate(v.importIntoSchema, 'query'), loadDocument('editor'), importFile, importController.importInto);

router.get('/:id/attachments', validate(idParam, 'params'), loadDocument('viewer'), attachmentController.list);
router.post('/:id/attachments', validate(idParam, 'params'), loadDocument('editor'), attachmentFile, attachmentController.add);
router.post('/:id/images', validate(idParam, 'params'), loadDocument('suggester'), imageFile, collab.uploadImage);

router.get('/:id/shares', validate(idParam, 'params'), loadDocument('viewer'), shareController.list);
router.post('/:id/shares', validate(idParam, 'params'), validate(s.createShareSchema), loadDocument('viewer'), shareController.grant);
router.patch('/:id/shares/:userId', validate(s.shareParamsSchema, 'params'), validate(s.updateShareSchema), loadDocument('viewer'), shareController.update);
router.delete('/:id/shares/:userId', validate(s.shareParamsSchema, 'params'), loadDocument('viewer'), shareController.revoke);

router.patch('/:id/link', validate(idParam, 'params'), validate(s.linkSchema), loadDocument('viewer'), shareController.setLink);
router.patch('/:id/settings', validate(idParam, 'params'), validate(s.settingsSchema), loadDocument('viewer'), shareController.setSettings);
router.post('/:id/transfer', validate(idParam, 'params'), validate(s.transferSchema), loadDocument('viewer'), shareController.transfer);

// Tabs
router.get('/:id/tabs', validate(idParam, 'params'), loadDocument('viewer'), collab.listTabs);
router.post('/:id/tabs', validate(idParam, 'params'), validate(c.createTabSchema), loadDocument('editor'), collab.createTab);
router.put('/:id/tabs/order', validate(idParam, 'params'), validate(c.reorderTabsSchema), loadDocument('editor'), collab.reorderTabs);
router.patch('/:id/tabs/:tabId', validate(c.tabParams, 'params'), validate(c.updateTabSchema), loadDocument('suggester'), collab.updateTab);
router.delete('/:id/tabs/:tabId', validate(c.tabParams, 'params'), loadDocument('editor'), collab.removeTab);

// Comments (commenter+ can comment; edit/resolve/delete rules in comment.service)
router.get('/:id/comments', validate(idParam, 'params'), loadDocument('viewer'), collab.listComments);
router.post('/:id/comments', validate(idParam, 'params'), validate(c.createCommentSchema), loadDocument('commenter'), collab.createComment);
router.patch('/:id/comments/:commentId', validate(c.commentParams, 'params'), validate(c.updateCommentSchema), loadDocument('commenter'), collab.updateComment);
router.delete('/:id/comments/:commentId', validate(c.commentParams, 'params'), loadDocument('commenter'), collab.removeComment);

// Version history (viewing needs editor, like Google Docs)
router.get('/:id/versions', validate(idParam, 'params'), loadDocument('editor'), collab.listVersions);
router.post('/:id/versions', validate(idParam, 'params'), validate(c.createVersionSchema), loadDocument('editor'), collab.createVersion);
router.get('/:id/versions/:versionId', validate(c.versionParams, 'params'), loadDocument('editor'), collab.getVersion);
router.patch('/:id/versions/:versionId', validate(c.versionParams, 'params'), validate(c.renameVersionSchema), loadDocument('editor'), collab.renameVersion);
router.post('/:id/versions/:versionId/restore', validate(c.versionParams, 'params'), loadDocument('editor'), collab.restoreVersion);

module.exports = router;
