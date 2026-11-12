const AppError = require('../utils/AppError');

// validate(schema) for req.body. Express 5 makes req.query read-only,
// so for queries (Phase 6) we'll store the result on req.validatedQuery instead.
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid input', details);
    }
    req.body = result.data; // cleaned: trimmed, lowercased, unknown keys stripped
    next();
  };
}

module.exports = validate;