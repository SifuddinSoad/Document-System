const tokenService = require('../services/token.service');
const { UnauthorizedError } = require('../errors');

// Stateless: identity comes from the signed JWT (no database round trip).
module.exports = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new UnauthorizedError('Authentication required'));
  try {
    const { sub, name, email } = tokenService.verify(token);
    if (!sub || !email) throw new UnauthorizedError('Invalid token, please sign in again');
    req.user = { id: sub, name, email };
    next();
  } catch (err) {
    next(err);
  }
};
