const AppError = require('../utils/AppError');

// Requires an Idempotency-Key header (UUID recommended) on money-moving requests.
function requireIdempotencyKey(req, res, next) {
  const key = req.get('Idempotency-Key');
  if (!key || key.length < 8 || key.length > 128 || !/^[A-Za-z0-9_-]+$/.test(key)) {
    throw new AppError(
      400,
      'IDEMPOTENCY_KEY_REQUIRED',
      'Idempotency-Key header is required (8-128 chars: letters, digits, - and _)'
    );
  }
  req.idempotencyKey = key;
  next();
}

module.exports = requireIdempotencyKey;