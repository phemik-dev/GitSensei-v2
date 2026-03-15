const logger = require('../utils/logger');
const { AppError } = require('../utils/errors');

/**
 * Global error handler middleware.
 *
 * Catches all errors thrown in route handlers and middleware.
 * Operational errors (AppError with isOperational = true) return
 * the error message to the client. Programming errors return a
 * generic 500 message and log the full stack trace.
 *
 * See ADR-009 for rationale.
 */
function errorHandler(err, _req, res, _next) {
  // Default to 500 if no statusCode is set
  const statusCode = err.statusCode || 500;
  const isOperational = err instanceof AppError && err.isOperational;

  // Log the error — operational errors at warn level, programming errors at error level
  if (isOperational) {
    logger.warn({ err, statusCode }, err.message);
  } else {
    logger.error({ err, statusCode }, 'Unhandled error');
  }

  // Build the response
  const response = {
    status: 'error',
    statusCode,
    message: isOperational ? err.message : 'Internal server error',
  };

  // Include stack trace in development only
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = errorHandler;
