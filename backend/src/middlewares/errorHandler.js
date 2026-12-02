const multer = require('multer');
const env = require('../config/env');
const logger = require('../utils/logger');

const normalize = (err) => {
  if (err instanceof multer.MulterError) {
    const statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message = err.code === 'LIMIT_FILE_SIZE' ? `File is larger than ${env.maxUploadMb} MB` : err.message;
    return Object.assign(err, { statusCode, message, isOperational: true });
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return Object.assign(err, { statusCode: 401, message: 'Invalid or expired token', isOperational: true });
  }
  if (err.type === 'entity.parse.failed') {
    return Object.assign(err, { statusCode: 400, message: 'Malformed JSON body', isOperational: true });
  }
  if (err.type === 'entity.too.large') {
    return Object.assign(err, { statusCode: 413, message: 'Request body too large', isOperational: true });
  }
  return err;
};

// eslint-disable-next-line no-unused-vars
module.exports = (rawErr, req, res, next) => {
  const err = normalize(rawErr);
  const statusCode = err.statusCode || 500;
  const isOperational = err.isOperational || false;

  if (!isOperational) logger.error(err);

  res.status(statusCode).json({
    success: false,
    statusCode,
    message: isOperational || !env.isProduction ? err.message : 'Internal server error',
    ...(err.details && { errors: err.details }),
    ...(!env.isProduction && !isOperational && { stack: err.stack }),
  });
};
