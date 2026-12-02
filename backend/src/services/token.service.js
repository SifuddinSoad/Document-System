const jwt = require('jsonwebtoken');
const env = require('../config/env');

// The public profile rides in the token so authenticated requests need no user lookup.
exports.sign = (user) =>
  jwt.sign({ sub: user.id, name: user.name, email: user.email }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

exports.verify = (token) => jwt.verify(token, env.jwtSecret);
