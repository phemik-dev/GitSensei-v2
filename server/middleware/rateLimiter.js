const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

// General API rate limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      status: 'error',
      statusCode: 429,
      message: 'Too many requests, please try again later',
    });
  },
  keyGenerator: (req) => req.ip,
});

// Strict rate limit for auth endpoints (brute force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    logger.warn({ ip: _req.ip }, 'Auth rate limit exceeded');
    res.status(429).json({
      status: 'error',
      statusCode: 429,
      message: 'Too many login attempts, please try again in 15 minutes',
    });
  },
  keyGenerator: (req) => req.ip,
});

module.exports = { apiLimiter, authLimiter };
