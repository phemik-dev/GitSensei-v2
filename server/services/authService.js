const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');
const logger = require('../utils/logger');
const {
  ConflictError,
  ValidationError,
  AuthenticationError,
  NotFoundError,
} = require('../utils/errors');

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~])/;
const PASSWORD_MIN_LENGTH = 12;

/**
 * Validate password against the security policy.
 * Minimum 12 characters, at least one uppercase, one lowercase, one number, one special character.
 */
function validatePassword(password) {
  if (!password || password.length < PASSWORD_MIN_LENGTH) {
    throw new ValidationError(`Password must be at least ${PASSWORD_MIN_LENGTH} characters`);
  }
  if (!PASSWORD_REGEX.test(password)) {
    throw new ValidationError(
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    );
  }
}

/**
 * Strip sensitive fields from a user object before returning to the client.
 */
function sanitizeUser(user) {
  if (!user) {
    return null;
  }
  const safe = { ...user };
  delete safe.password_hash;
  delete safe.github_token;
  return safe;
}

/**
 * Register a new user with email and password.
 */
async function register(email, password, firstName, lastName) {
  validatePassword(password);

  // Check for existing user
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new ConflictError('Email already registered');
  }

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);

  const result = await db.query(
    `INSERT INTO users (email, password_hash, first_name, last_name)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [email, passwordHash, firstName, lastName],
  );

  logger.info({ userId: result.rows[0].id, email }, 'User registered');
  return sanitizeUser(result.rows[0]);
}

/**
 * Authenticate a user with email and password.
 */
async function login(email, password) {
  const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];

  if (!user || !user.password_hash) {
    throw new AuthenticationError('Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw new AuthenticationError('Invalid email or password');
  }

  // Update last_login
  await db.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);
  user.last_login = new Date();

  logger.info({ userId: user.id, email }, 'User logged in');
  return sanitizeUser(user);
}

/**
 * Find a user by GitHub ID.
 */
async function findByGithubId(githubId) {
  const result = await db.query('SELECT * FROM users WHERE github_id = $1', [githubId]);
  return result.rows[0] ? sanitizeUser(result.rows[0]) : null;
}

/**
 * Create a new user from a GitHub OAuth profile.
 */
async function createFromGitHub(profile, token) {
  const result = await db.query(
    `INSERT INTO users (email, github_id, github_login, github_avatar, github_token)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [profile.email, profile.id, profile.login, profile.avatar_url, token],
  );

  logger.info(
    { userId: result.rows[0].id, githubLogin: profile.login },
    'User created from GitHub',
  );
  return sanitizeUser(result.rows[0]);
}

/**
 * Link a GitHub profile to an existing user.
 */
async function linkGitHub(userId, profile, token) {
  const result = await db.query(
    `UPDATE users SET github_id = $1, github_login = $2, github_avatar = $3,
     github_token = $4, updated_at = NOW() WHERE id = $5 RETURNING *`,
    [profile.id, profile.login, profile.avatar_url, token, userId],
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('User');
  }

  logger.info({ userId, githubLogin: profile.login }, 'GitHub linked to user');
  return sanitizeUser(result.rows[0]);
}

/**
 * Connect a GitHub PAT to an existing user by verifying it against the GitHub API.
 */
async function connectGitHub(userId, token) {
  // Verify the token against GitHub API
  const response = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `token ${token}`,
      Accept: 'application/vnd.github.v3+json',
    },
  });

  if (!response.ok) {
    throw new AuthenticationError('Invalid GitHub token');
  }

  const profile = await response.json();

  const result = await db.query(
    `UPDATE users SET github_id = $1, github_login = $2, github_avatar = $3,
     github_token = $4, updated_at = NOW() WHERE id = $5 RETURNING *`,
    [String(profile.id), profile.login, profile.avatar_url, token, userId],
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('User');
  }

  logger.info({ userId, githubLogin: profile.login }, 'GitHub PAT connected');
  return sanitizeUser(result.rows[0]);
}

/**
 * Retrieve the GitHub token for a user by user ID.
 */
async function getGithubTokenForUser(userId) {
  const result = await db.query('SELECT github_token FROM users WHERE id = $1', [userId]);
  return result.rows[0]?.github_token || null;
}

/**
 * Generate a JWT token for a user.
 */
function generateToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

/**
 * Verify and decode a JWT token.
 */
function verifyToken(token) {
  return jwt.verify(token, config.jwt.secret);
}

/**
 * Update user profile fields.
 */
async function updateProfile(userId, fields) {
  const result = await db.query(
    `UPDATE users SET first_name = $1, last_name = $2, updated_at = NOW()
     WHERE id = $3 RETURNING *`,
    [fields.first_name, fields.last_name, userId],
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('User');
  }

  return sanitizeUser(result.rows[0]);
}

module.exports = {
  validatePassword,
  sanitizeUser,
  register,
  login,
  findByGithubId,
  createFromGitHub,
  linkGitHub,
  connectGitHub,
  getGithubTokenForUser,
  generateToken,
  verifyToken,
  updateProfile,
};
