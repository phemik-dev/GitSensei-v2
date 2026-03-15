const crypto = require('crypto');
const { ValidationError } = require('../utils/errors');

/**
 * CSRF protection using double-submit cookie pattern.
 *
 * On GET /api/auth/csrf-token: generates a token, sets it as a cookie,
 * and returns it in the response body. The client must send this token
 * back in the X-CSRF-Token header on all state-changing requests.
 *
 * The middleware verifies that the header matches the cookie.
 */

function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

function csrfProtection(req, _res, next) {
  // Skip safe methods
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const cookieToken = req.cookies['csrf-token'];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    throw new ValidationError('Invalid or missing CSRF token');
  }

  next();
}

module.exports = { generateCsrfToken, csrfProtection };
