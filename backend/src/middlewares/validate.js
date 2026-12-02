const { ValidationError } = require('../errors');

// Usage: validate(schema, 'body' | 'params' | 'query')
module.exports = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source] || {}, { abortEarly: false, stripUnknown: true });
  if (error) {
    const details = error.details.map((d) => ({ field: d.path.join('.'), message: d.message.replace(/"/g, '') }));
    return next(new ValidationError('Validation failed', details));
  }
  if (source === 'body') {
    req.body = value;
  } else {
    // req.query / req.params may be getters: replace keys in place.
    Object.keys(req[source]).forEach((k) => delete req[source][k]);
    Object.assign(req[source], value);
  }
  next();
};
