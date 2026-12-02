const Joi = require('joi');

exports.uuid = Joi.string().guid({ version: ['uuidv4', 'uuidv5', 'uuidv1'] });
exports.idParam = Joi.object({ id: exports.uuid.required() });
