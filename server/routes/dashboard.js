/**
 * Dashboard routes — aggregated stats.
 */

const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const dashboardService = require('../services/dashboardService');

const router = Router();

// ── GET /api/dashboard ───────────────────────────────────
router.get('/', authenticate, async (req, res) => {
  const stats = await dashboardService.getStats();
  res.json({ stats });
});

module.exports = router;
