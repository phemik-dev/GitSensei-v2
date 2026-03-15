/**
 * Quality assessment routes.
 */

const { Router } = require('express');
const { param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const authService = require('../services/authService');
const assessmentService = require('../services/assessmentService');
const { BELTS } = require('../data/qualityChecks');

const router = Router();

const validateRepoId = [param('id').isUUID().withMessage('Invalid repository ID format'), validate];

// ── GET /api/quality/belts ──────────────────────────────
router.get('/belts', (_req, res) => {
  res.json({ belts: BELTS });
});

// ── POST /api/repos/:id/assess ──────────────────────────
router.post('/repos/:id/assess', authenticate, validateRepoId, async (req, res) => {
  const githubToken = await authService.getGithubTokenForUser(req.user.id);
  const result = await assessmentService.assessRepo(req.params.id, req.user.id, githubToken);
  res.json({ assessment: result });
});

// ── GET /api/repos/:id/quality ──────────────────────────
router.get('/repos/:id/quality', authenticate, validateRepoId, async (req, res) => {
  const assessment = await assessmentService.getLatest(req.params.id);
  res.json({ assessment });
});

// ── GET /api/repos/:id/quality/history ──────────────────
router.get('/repos/:id/quality/history', authenticate, validateRepoId, async (req, res) => {
  const history = await assessmentService.getHistory(req.params.id);
  res.json({ history });
});

// ── GET /api/repos/:id/coach ────────────────────────────
router.get('/repos/:id/coach', authenticate, validateRepoId, async (req, res) => {
  const coachPlan = await assessmentService.getCoachPlan(req.params.id);
  res.json({ coachPlan });
});

module.exports = router;
