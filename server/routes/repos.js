const { Router } = require('express');
const { param, body } = require('express-validator');
const repoService = require('../services/repoService');
const authService = require('../services/authService');
const projectService = require('../services/projectService');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = Router();

// UUID validation for :id param
const validateId = [param('id').isUUID().withMessage('Invalid repository ID format'), validate];

// ── POST /api/repos/sync ────────────────────────────────
router.post('/sync', authenticate, async (req, res) => {
  const githubToken = await authService.getGithubTokenForUser(req.user.id);
  const syncResult = await repoService.syncFromGitHub(req.user.id, githubToken);
  res.json({ message: 'Repositories synced', ...syncResult });
});

// ── GET /api/repos ──────────────────────────────────────
router.get('/', authenticate, async (req, res) => {
  const { search, language, quality_grade, sort, order } = req.query;
  const repos = await repoService.list({ search, language, quality_grade, sort, order });
  res.json({ repos, count: repos.length });
});

// ── GET /api/repos/:id ──────────────────────────────────
router.get('/:id', authenticate, validateId, async (req, res) => {
  const repo = await repoService.getById(req.params.id);
  res.json({ repo });
});

// ── DELETE /api/repos/:id ───────────────────────────────
router.delete('/:id', authenticate, validateId, async (req, res) => {
  await repoService.deleteById(req.params.id);
  res.json({ message: 'Repository deleted' });
});

// ── POST /api/repos/:id/project ─────────────────────────
router.post(
  '/:id/project',
  authenticate,
  [
    param('id').isUUID().withMessage('Invalid repository ID format'),
    body('project_id').isUUID().withMessage('Valid project_id is required'),
    validate,
  ],
  async (req, res) => {
    await projectService.assignRepo(req.params.id, req.body.project_id);
    res.json({ message: 'Repository assigned to project' });
  },
);

module.exports = router;
