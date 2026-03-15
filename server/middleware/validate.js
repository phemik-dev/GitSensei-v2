const { validationResult } = require('express-validator');
const { ValidationError } = require('../utils/errors');

/**
 * Validation middleware — checks express-validator results and throws
 * a ValidationError if any validation failed.
 */
function validate(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors
      .array()
      .map((e) => e.msg)
      .join(', ');
    throw new ValidationError(messages);
  }
  next();
}

module.exports = validate;
