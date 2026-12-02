const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const accessService = require('../services/access.service');
const tabService = require('../services/tab.service');
const commentService = require('../services/comment.service');
const versionService = require('../services/version.service');
const storageService = require('../services/storage.service');
const { BadRequestError } = require('../errors');

const ok = (res, data, message, status = 200) => res.status(status).json(new ApiResponse(status, data, message));

// ---- Tabs ----
exports.listTabs = asyncHandler(async (req, res) => ok(res, await tabService.list(req.document.id)));

exports.createTab = asyncHandler(async (req, res) => ok(res, await tabService.create(req.document.id, req.body), 'Tab added', 201));

// Renaming / moving needs editor; saving rendered content is allowed for suggesters too
// (their suggestions are part of the content).
exports.updateTab = asyncHandler(async (req, res) => {
  const { title, position } = req.body;
  if (title !== undefined || position !== undefined) accessService.assertAtLeast(req.role, 'editor', 'Only editors can rename or move tabs');
  ok(res, await tabService.update(req.document.id, req.params.tabId, req.body), 'Saved');
});

exports.reorderTabs = asyncHandler(async (req, res) => ok(res, await tabService.reorder(req.document.id, req.body.ids)));

exports.removeTab = asyncHandler(async (req, res) => {
  await tabService.remove(req.document.id, req.params.tabId);
  ok(res, null, 'Tab deleted');
});

// ---- Comments ----
exports.listComments = asyncHandler(async (req, res) => ok(res, await commentService.list(req.document.id)));

exports.createComment = asyncHandler(async (req, res) =>
  ok(res, await commentService.create(req.document.id, req.user.id, req.body), 'Comment added', 201));

exports.updateComment = asyncHandler(async (req, res) =>
  ok(res, await commentService.update(req.document.id, req.user, req.role, req.params.commentId, req.body), 'Comment updated'));

exports.removeComment = asyncHandler(async (req, res) => {
  await commentService.remove(req.document.id, req.user, req.role, req.params.commentId);
  ok(res, null, 'Comment deleted');
});

// ---- Versions ----
exports.listVersions = asyncHandler(async (req, res) => ok(res, await versionService.list(req.document.id)));

exports.createVersion = asyncHandler(async (req, res) =>
  ok(res, await versionService.create(req.document.id, req.user.id, req.body), 'Version saved', 201));

exports.getVersion = asyncHandler(async (req, res) => ok(res, await versionService.get(req.document.id, req.params.versionId)));

exports.renameVersion = asyncHandler(async (req, res) =>
  ok(res, await versionService.rename(req.document.id, req.params.versionId, req.body.name), 'Version renamed'));

exports.restoreVersion = asyncHandler(async (req, res) => {
  await versionService.restore(req.document.id, req.user.id, req.params.versionId);
  ok(res, null, 'Version restored');
});

// ---- Inline images ----
exports.uploadImage = asyncHandler(async (req, res) => {
  if (!storageService.IMAGE_TYPES.includes(req.file.mimetype)) throw new BadRequestError('Only PNG, JPG, GIF or WebP images');
  ok(res, { url: await storageService.uploadImage(req.document.id, req.file) }, 'Image uploaded', 201);
});
