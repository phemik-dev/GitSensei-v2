const authService = require('../services/authService');
const { AuthenticationError, AuthorizationError } = require('../utils/errors');

/**
 * Authenticate middleware — extracts JWT from httpOnly cookie or Authorization header,
 * verifies the token, and attaches the decoded user to req.user.
 */
function authenticate(req, _res, next) {
  const token = req.cookies?.token || extractBearerToken(req);

  if (!token) {
    throw new AuthenticationError('No authentication token provided');
  }

  try {
    req.user = authService.verifyToken(token);
  } catch (_err) {
    throw new AuthenticationError('Invalid or expired token');
  }

  next();
}

/**
 * Authorization middleware factory — returns middleware that checks
 * if the authenticated user's role is in the allowed roles list.
 */
function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      throw new AuthenticationError('Not authenticated');
    }
    if (!roles.includes(req.user.role)) {
      throw new AuthorizationError('Insufficient permissions');
    }
    next();
  };
}

/**
 * Extract Bearer token from the Authorization header.
 */
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7);
  }
  return null;
}

module.exports = { authenticate, authorize };
