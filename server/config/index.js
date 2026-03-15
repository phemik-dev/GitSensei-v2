const dotenv = require('dotenv');
const path = require('path');

// Load .env file from project root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Retrieve an environment variable with an optional default.
 * Throws if the variable is required and missing.
 */
function env(key, defaultValue) {
  const value = process.env[key];
  if (value !== undefined && value !== '') {
    return value;
  }
  if (defaultValue !== undefined) {
    return defaultValue;
  }
  throw new Error(`Missing required environment variable: ${key}`);
}

const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

const config = {
  // Server
  port: parseInt(env('PORT', '3000'), 10),
  nodeEnv: env('NODE_ENV', 'development'),
  isProduction,
  isTest,

  // Database
  db: {
    host: env('DB_HOST', 'localhost'),
    port: parseInt(env('DB_PORT', '5432'), 10),
    name: env('DB_NAME', 'gitsensei'),
    user: env('DB_USER', 'gitsensei'),
    password: isTest ? env('DB_PASSWORD', 'test') : env('DB_PASSWORD'),
    ssl: env('DB_SSL', 'false') === 'true',
    poolMin: parseInt(env('DB_POOL_MIN', '2'), 10),
    poolMax: parseInt(env('DB_POOL_MAX', '10'), 10),
  },

  // Authentication
  jwt: {
    secret: isTest ? env('JWT_SECRET', 'test-jwt-secret') : env('JWT_SECRET'),
    expiresIn: env('JWT_EXPIRES_IN', '24h'),
    refreshExpiresIn: env('JWT_REFRESH_EXPIRES_IN', '7d'),
  },
  bcryptRounds: parseInt(env('BCRYPT_ROUNDS', '12'), 10),

  // GitHub OAuth
  github: {
    clientId: env('GITHUB_CLIENT_ID', ''),
    clientSecret: env('GITHUB_CLIENT_SECRET', ''),
    redirectUri: env('GITHUB_REDIRECT_URI', 'http://localhost:3000/api/auth/github/callback'),
  },

  // Security
  cors: {
    origin: env('CORS_ORIGIN', 'http://localhost:5173'),
  },
  csrf: {
    secret: isTest ? env('CSRF_SECRET', 'test-csrf-secret') : env('CSRF_SECRET'),
  },
  cookie: {
    domain: env('COOKIE_DOMAIN', 'localhost'),
    secure: env('COOKIE_SECURE', 'false') === 'true',
  },

  // Logging
  logLevel: env('LOG_LEVEL', 'info'),

  // Cache
  cacheDefaultTtl: parseInt(env('CACHE_DEFAULT_TTL', '300000'), 10),
  githubRateLimitThreshold: parseInt(env('GITHUB_RATE_LIMIT_THRESHOLD', '100'), 10),
};

module.exports = config;
