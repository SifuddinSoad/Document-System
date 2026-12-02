const Joi = require('joi');

exports.listQuerySchema = Joi.object({
  filter: Joi.string().valid('all', 'owned', 'shared').default('all'),
  q: Joi.string().trim().max(100).allow(''),
});

exports.createSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200),
  content: Joi.string().max(20_000_000).allow(''),
});

exports.updateSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200),
  content: Joi.string().max(20_000_000).allow(''),
}).or('title', 'content');

exports.importIntoSchema = Joi.object({
  mode: Joi.string().valid('append', 'replace', 'preview').default('preview'),
});

exports.exportQuerySchema = Joi.object({
  format: Joi.string().valid('docx').required(),
  tab: Joi.string().guid(),
  key: Joi.string().guid(),
});
