/**
 * Activity Service — business logic for activity logging and retrieval.
 */

const db = require('../db');
const logger = require('../utils/logger');

/**
 * Log an activity record. Fire-and-forget — never throws.
 */
async function log(action, { projectId, repoId, userId, entityType, entityId, details } = {}) {
  try {
    await db.query(
      `INSERT INTO activity_log (action, project_id, repo_id, user_id, entity_type, entity_id, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        action,
        projectId || null,
        repoId || null,
        userId || null,
        entityType || null,
        entityId || null,
        details ? JSON.stringify(details) : null,
      ],
    );
    logger.debug({ action, entityType, entityId }, 'Activity logged');
  } catch (err) {
    logger.warn({ err, action, entityType }, 'Failed to log activity');
  }
}

/**
 * List activities with optional filters.
 */
async function list({ projectId, repoId, limit = 30 } = {}) {
  const conditions = [];
  const params = [];
  let paramIdx = 1;

  if (projectId) {
    conditions.push(`al.project_id = $${paramIdx}`);
    params.push(projectId);
    paramIdx++;
  }

  if (repoId) {
    conditions.push(`al.repo_id = $${paramIdx}`);
    params.push(repoId);
    paramIdx++;
  }

  const safeLimit = Math.min(Math.max(1, parseInt(limit, 10) || 30), 100);
  params.push(safeLimit);

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await db.query(
    `SELECT al.*, u.first_name, u.last_name, r.name AS repo_name
     FROM activity_log al
     LEFT JOIN users u ON al.user_id = u.id
     LEFT JOIN repositories r ON al.repo_id = r.id
     ${where}
     ORDER BY al.created_at DESC
     LIMIT $${paramIdx}`,
    params,
  );

  return result.rows;
}

/**
 * Get recent activities for dashboard display.
 */
async function getForDashboard(limit = 10) {
  const safeLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 100);

  const result = await db.query(
    `SELECT al.*, u.first_name, u.last_name, r.name AS repo_name
     FROM activity_log al
     LEFT JOIN users u ON al.user_id = u.id
     LEFT JOIN repositories r ON al.repo_id = r.id
     ORDER BY al.created_at DESC
     LIMIT $1`,
    [safeLimit],
  );

  return result.rows;
}

module.exports = { log, list, getForDashboard };
