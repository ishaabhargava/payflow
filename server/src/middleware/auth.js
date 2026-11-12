const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');

function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Missing or malformed Authorization header');
  }
  // Pinning the algorithm blocks the classic "alg: none" forgery attack.
  // Expired/forged tokens throw, and errorHandler maps them to 401.
  const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  req.user = { id: payload.sub };
  next();
}

module.exports = requireAuth;