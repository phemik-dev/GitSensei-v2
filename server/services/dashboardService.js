/**
 * Dashboard Service — aggregated stats for the dashboard view.
 */

const db = require('../db');
const activityService = require('./activityService');

/**
 * Get aggregated dashboard statistics.
 */
async function getStats() {
  // Run queries in parallel for performance
  const [countsResult, gradeResult, langResult, timestampsResult, recentActivity] =
    await Promise.all([
      db.query(`
      SELECT
        (SELECT COUNT(*) FROM repositories) AS total_repos,
        (SELECT COUNT(*) FROM projects) AS total_projects,
        (SELECT COUNT(*) FROM repositories WHERE quality_grade != 'unassessed') AS total_assessed,
        (SELECT ROUND(AVG(quality_score)::numeric, 1)
         FROM repositories WHERE quality_grade != 'unassessed') AS avg_score
    `),
      db.query(`
      SELECT quality_grade, COUNT(*) AS count
      FROM repositories
      GROUP BY quality_grade
      ORDER BY count DESC
    `),
      db.query(`
      SELECT language, COUNT(*) AS count
      FROM repositories
      WHERE language IS NOT NULL
      GROUP BY language
      ORDER BY count DESC
      LIMIT 10
    `),
      db.query(`
      SELECT
        (SELECT MAX(last_synced_at) FROM repositories) AS last_synced_at,
        (SELECT MAX(last_assessed_at) FROM repositories) AS last_assessed_at
    `),
      activityService.getForDashboard(10),
    ]);

  const counts = countsResult.rows[0];
  const gradeDistribution = {};
  for (const row of gradeResult.rows) {
    gradeDistribution[row.quality_grade] = parseInt(row.count, 10);
  }

  const languageDistribution = {};
  for (const row of langResult.rows) {
    languageDistribution[row.language] = parseInt(row.count, 10);
  }

  const timestamps = timestampsResult.rows[0];

  return {
    total_repos: parseInt(counts.total_repos, 10),
    total_projects: parseInt(counts.total_projects, 10),
    total_assessed: parseInt(counts.total_assessed, 10),
    avg_score: counts.avg_score ? parseFloat(counts.avg_score) : 0,
    grade_distribution: gradeDistribution,
    language_distribution: languageDistribution,
    recent_activity: recentActivity,
    last_synced_at: timestamps.last_synced_at,
    last_assessed_at: timestamps.last_assessed_at,
  };
}

module.exports = { getStats };
