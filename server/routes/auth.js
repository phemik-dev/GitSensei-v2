const { Router } = require('express');
const { body } = require('express-validator');
const authService = require('../services/authService');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const config = require('../config');
const { generateCsrfToken } = require('../middleware/csrf');

const router = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: config.cookie.secure,
  sameSite: 'lax',
  maxAge: 24 * 60 * 60 * 1000, // 24 hours
  domain: config.cookie.domain,
};

/**
 * Set JWT as httpOnly cookie on the response.
 */
function setTokenCookie(res, token) {
  res.cookie('token', token, COOKIE_OPTIONS);
}

// ── POST /api/auth/register ─────────────────────────────
router.post(
  '/register',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    body('first_name').notEmpty().withMessage('First name is required'),
    body('last_name').optional(),
  ],
  validate,
  async (req, res) => {
    const { email, password, first_name, last_name } = req.body;
    const user = await authService.register(email, password, first_name, last_name);
    const token = authService.generateToken(user);
    setTokenCookie(res, token);
    res.status(201).json({ user, token });
  },
);

// ── POST /api/auth/login ────────────────────────────────
router.post(
  '/login',
  [
    body('email').notEmpty().withMessage('Email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  async (req, res) => {
    const { email, password } = req.body;
    const user = await authService.login(email, password);
    const token = authService.generateToken(user);
    setTokenCookie(res, token);
    res.json({ user, token });
  },
);

// ── POST /api/auth/logout ───────────────────────────────
router.post('/logout', (_req, res) => {
  res.clearCookie('token', COOKIE_OPTIONS);
  res.json({ message: 'Logged out' });
});

// ── GET /api/auth/me ────────────────────────────────────
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// ── PUT /api/auth/profile ───────────────────────────────
router.put(
  '/profile',
  authenticate,
  [
    body('first_name').notEmpty().withMessage('First name is required'),
    body('last_name').optional(),
  ],
  validate,
  async (req, res) => {
    const { first_name, last_name } = req.body;
    const user = await authService.updateProfile(req.user.id, { first_name, last_name });
    res.json({ user });
  },
);

// ── GET /api/auth/csrf-token ─────────────────────────────
router.get('/csrf-token', (_req, res) => {
  const token = generateCsrfToken();
  res.cookie('csrf-token', token, {
    httpOnly: false, // Client JS needs to read this
    secure: config.cookie.secure,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  });
  res.json({ csrfToken: token });
});

// ── POST /api/auth/github/connect ───────────────────────
router.post(
  '/github/connect',
  authenticate,
  [body('github_token').notEmpty().withMessage('GitHub token is required')],
  validate,
  async (req, res) => {
    const user = await authService.connectGitHub(req.user.id, req.body.github_token);
    res.json({ user, github_login: user.github_login });
  },
);

module.exports = router;
