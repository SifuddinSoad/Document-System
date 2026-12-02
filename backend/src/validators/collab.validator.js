const Joi = require('joi');
const { uuid } = require('./common');

exports.tabParams = Joi.object({ id: uuid.required(), tabId: uuid.required() });
exports.createTabSchema = Joi.object({ title: Joi.string().trim().min(1).max(100) });
exports.updateTabSchema = Joi.object({
  title: Joi.string().trim().min(1).max(100),
  position: Joi.number().integer().min(0),
  content: Joi.string().max(20_000_000).allow(''),
}).or('title', 'position', 'content');
exports.reorderTabsSchema = Joi.object({ ids: Joi.array().items(uuid).min(1).max(100).required() });

exports.commentParams = Joi.object({ id: uuid.required(), commentId: uuid.required() });
exports.createCommentSchema = Joi.object({
  id: uuid,
  body: Joi.string().trim().min(1).max(5000).required(),
  quote: Joi.string().max(500).allow(''),
  tabId: uuid,
  parentId: uuid,
});
exports.updateCommentSchema = Joi.object({
  body: Joi.string().trim().min(1).max(5000),
  resolved: Joi.boolean(),
}).or('body', 'resolved');

exports.versionParams = Joi.object({ id: uuid.required(), versionId: uuid.required() });
exports.createVersionSchema = Joi.object({ name: Joi.string().trim().max(100).allow('') });
exports.renameVersionSchema = Joi.object({ name: Joi.string().trim().max(100).allow('').required() });
