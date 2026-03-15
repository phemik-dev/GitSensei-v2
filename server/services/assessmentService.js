/**
 * Assessment Service — business logic for storing and retrieving assessments.
 */

const db = require('../db');
const logger = require('../utils/logger');
const GitHubService = require('./githubService');
const repoService = require('./repoService');
const { analyzeRepo } = require('./qualityAnalyzer');
const { NotFoundError, AuthenticationError } = require('../utils/errors');
const activityService = require('./activityService');

/**
 * Run a quality assessment on a repository and store results.
 */
async function assessRepo(repoId, userId, githubToken) {
  if (!githubToken) {
    throw new AuthenticationError('GitHub token is required to run assessments');
  }

  const repo = await repoService.getById(repoId);
  const github = new GitHubService(githubToken);
  const owner = repo.owner;
  const repoName = repo.name;

  logger.info({ repoId, owner, repoName }, 'Running assessment');

  const result = await analyzeRepo(owner, repoName, github);

  // Store assessment
  const assessmentResult = await db.query(
    `INSERT INTO assessments (repo_id, score, grade, total_earned, total_max, details, coach_plan, repo_dna, assessed_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      repoId,
      result.score,
      result.grade,
      result.totalEarned,
      result.totalMax,
      JSON.stringify({ checks: result.checks, categories: result.categories }),
      JSON.stringify(result.coachPlan),
      JSON.stringify(result.repoDna),
      userId,
    ],
  );

  const assessment = assessmentResult.rows[0];

  // Store individual check results
  for (const check of result.checks) {
    await db.query(
      `INSERT INTO quality_checks (assessment_id, repo_id, check_key, check_name, category, weight, passed, score, detail, evidence)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        assessment.id,
        repoId,
        check.key,
        check.name,
        check.category,
        check.weight,
        check.passed,
        check.score,
        check.detail,
        check.evidence,
      ],
    );
  }

  // Update repository quality columns
  await db.query(
    `UPDATE repositories SET quality_score = $1, quality_grade = $2, last_assessed_at = NOW(), updated_at = NOW()
     WHERE id = $3`,
    [result.score, result.grade, repoId],
  );

  logger.info(
    { repoId, assessmentId: assessment.id, score: result.score, grade: result.grade },
    'Assessment stored',
  );

  // Fire-and-forget activity log
  activityService
    .log('assessment', {
      repoId,
      userId,
      entityType: 'repository',
      entityId: repoId,
      details: { score: result.score, grade: result.grade },
    })
    .catch(() => {});

  return {
    id: assessment.id,
    score: result.score,
    grade: result.grade,
    totalEarned: result.totalEarned,
    totalMax: result.totalMax,
    checks: result.checks,
    categories: result.categories,
    coachPlan: result.coachPlan,
    repoDna: result.repoDna,
    createdAt: assessment.created_at,
  };
}

/**
 * Get the most recent assessment for a repository.
 */
async function getLatest(repoId) {
  const result = await db.query(
    'SELECT * FROM assessments WHERE repo_id = $1 ORDER BY created_at DESC LIMIT 1',
    [repoId],
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Assessment');
  }

  return formatAssessment(result.rows[0]);
}

/**
 * Get assessment history for a repository.
 */
async function getHistory(repoId) {
  const result = await db.query(
    'SELECT id, score, grade, total_earned, total_max, created_at FROM assessments WHERE repo_id = $1 ORDER BY created_at DESC',
    [repoId],
  );
  return result.rows;
}

/**
 * Get the coach plan from the latest assessment.
 */
async function getCoachPlan(repoId) {
  const assessment = await getLatest(repoId);
  return assessment.coachPlan;
}

/**
 * Format a raw assessment row into the API response shape.
 */
function formatAssessment(row) {
  return {
    id: row.id,
    repoId: row.repo_id,
    score: row.score,
    grade: row.grade,
    totalEarned: row.total_earned,
    totalMax: row.total_max,
    checks: row.details?.checks || [],
    categories: row.details?.categories || {},
    coachPlan: row.coach_plan || {},
    repoDna: row.repo_dna || {},
    assessedBy: row.assessed_by,
    createdAt: row.created_at,
  };
}

module.exports = { assessRepo, getLatest, getHistory, getCoachPlan };
