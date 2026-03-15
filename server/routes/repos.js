const { Router } = require('express');
const repoService = require('../services/repoService');
const { authenticate } = require('../middleware/auth');
const db = require('../db');

const router = Router();

// ── POST /api/repos/sync ────────────────────────────────
router.post('/sync', authenticate, async (req, res) => {
  const result = await db.query('SELECT github_token FROM users WHERE id = $1', [req.user.id]);
  const githubToken = result.rows[0]?.github_token;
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
router.get('/:id', authenticate, async (req, res) => {
  const repo = await repoService.getById(req.params.id);
  res.json({ repo });
});

// ── DELETE /api/repos/:id ───────────────────────────────
router.delete('/:id', authenticate, async (req, res) => {
  await repoService.deleteById(req.params.id);
  res.json({ message: 'Repository deleted' });
});

module.exports = router;
