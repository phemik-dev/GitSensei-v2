/**
 * Custom error hierarchy for GitSensei.
 *
 * All application errors extend AppError. The global error handler
 * (middleware/errorHandler.js) uses the statusCode and isOperational
 * properties to format the HTTP response and decide whether to log
 * the full stack trace.
 *
 * See ADR-009 for the rationale behind centralized error handling.
 */

class AppError extends Error {
  constructor(message, statusCode, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

class NotFoundError extends AppError {
  constructor(entity) {
    super(`${entity} not found`, 404);
  }
}

class ValidationError extends AppError {
  constructor(msg) {
    super(msg, 400);
  }
}

class AuthenticationError extends AppError {
  constructor(msg = 'Not authenticated') {
    super(msg, 401);
  }
}

class AuthorizationError extends AppError {
  constructor(msg = 'Not authorized') {
    super(msg, 403);
  }
}

class ConflictError extends AppError {
  constructor(msg) {
    super(msg, 409);
  }
}

class RateLimitError extends AppError {
  constructor() {
    super('Rate limit exceeded', 429);
  }
}

module.exports = {
  AppError,
  NotFoundError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  RateLimitError,
};
