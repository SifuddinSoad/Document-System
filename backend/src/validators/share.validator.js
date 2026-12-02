const Joi = require('joi');
const { uuid } = require('./common');

const role = Joi.string().valid('editor', 'suggester', 'commenter', 'viewer');

exports.createShareSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  role: role.default('editor'),
});

exports.updateShareSchema = Joi.object({ role: role.required() });

exports.shareParamsSchema = Joi.object({ id: uuid.required(), userId: uuid.required() });

exports.userSearchSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
});

exports.linkSchema = Joi.object({ access: Joi.string().valid('restricted', 'viewer', 'commenter', 'editor').required() });
exports.settingsSchema = Joi.object({ restrictCopy: Joi.boolean().required() });
exports.transferSchema = Joi.object({ userId: uuid.required() });
