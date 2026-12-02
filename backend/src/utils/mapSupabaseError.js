const { AppError, ConflictError, BadRequestError, NotFoundError } = require('../errors');

// Convert a Supabase/PostgREST error into an AppError.
module.exports = (error, notFoundMessage = 'Resource not found') => {
  switch (error.code) {
    case '23505': return new ConflictError('Resource already exists');
    case '22P02': return new BadRequestError('Invalid identifier');
    case '23503': return new BadRequestError('Related resource does not exist');
    case 'PGRST116': return new NotFoundError(notFoundMessage);
    default: return new AppError(error.message || 'Database error', 500);
  }
};
