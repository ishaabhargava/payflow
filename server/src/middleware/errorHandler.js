const { Prisma } = require('@prisma/client');
const AppError = require('../utils/AppError');
const env = require('../config/env');

// Express recognises an error handler ONLY by its 4 parameters. Keep all 4.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Something went wrong';
  let details;

  if (err instanceof AppError) {
    ({ status, code, message, details } = err);
  } else if (err.type === 'entity.parse.failed') {
    status = 400; code = 'INVALID_JSON'; message = 'Request body is not valid JSON';
  } else if (err.type === 'entity.too.large') {
    status = 413; code = 'PAYLOAD_TOO_LARGE'; message = 'Request body too large';
  } else if (err.name === 'TokenExpiredError') {
    status = 401; code = 'TOKEN_EXPIRED'; message = 'Session expired, please log in again';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
    status = 401; code = 'INVALID_TOKEN'; message = 'Invalid authentication token';
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    status = 409; code = 'DUPLICATE'; message = 'Resource already exists';
  } else if (err instanceof Prisma.PrismaClientInitializationError) {
    status = 503; code = 'DB_UNAVAILABLE'; message = 'Service temporarily unavailable';
  }

  if (status >= 500) {
    // Log name + message only. Never log req.body, headers or tokens.
    console.error(`[${req.method} ${req.originalUrl}]`, err.name, err.message);
    if (env.NODE_ENV !== 'production') console.error(err.stack);
  }

  res.status(status).json({ error: { code, message, ...(details && { details }) } });
}

module.exports = errorHandler;