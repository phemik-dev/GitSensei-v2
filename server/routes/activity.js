/**
 * Activity routes — list activity log entries.
 */

const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const activityService = require('../services/activityService');

const router = Router();

// ── GET /api/activity ────────────────────────────────────
router.get('/', authenticate, async (req, res) => {
  const { project_id, repo_id, limit } = req.query;
  const activities = await activityService.list({
    projectId: project_id,
    repoId: repo_id,
    limit,
  });
  res.json({ activities, count: activities.length });
});

module.exports = router;
