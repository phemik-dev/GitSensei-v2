const db = require('../db');
const logger = require('../utils/logger');
const GitHubService = require('./githubService');
const { NotFoundError, ValidationError, AuthenticationError } = require('../utils/errors');
const activityService = require('./activityService');

/**
 * Map a GitHub API repo object to our database columns.
 */
function mapGitHubRepo(repo) {
  return {
    github_full_name: repo.full_name,
    name: repo.name,
    owner: repo.owner?.login || repo.full_name.split('/')[0],
    description: repo.description || null,
    url: repo.html_url,
    clone_url: repo.clone_url,
    default_branch: repo.default_branch || 'main',
    is_private: repo.private || false,
    language: repo.language || null,
    stars: repo.stargazers_count || 0,
    forks: repo.forks_count || 0,
    open_issues: repo.open_issues_count || 0,
    last_push_at: repo.pushed_at || null,
  };
}

/**
 * Sync all repositories from GitHub for the authenticated user.
 * Paginates through all pages and upserts into the database.
 */
async function syncFromGitHub(userId, githubToken) {
  if (!githubToken) {
    throw new AuthenticationError('GitHub token is required to sync repositories');
  }

  const github = new GitHubService(githubToken);
  const allRepos = [];
  let page = 1;
  const perPage = 100;

  // Paginate through all repos
  let hasMore = true;
  while (hasMore) {
    const repos = await github.listRepos(page, perPage);
    allRepos.push(...repos);
    hasMore = repos.length === perPage;
    page++;
  }

  logger.info({ userId, repoCount: allRepos.length }, 'Fetched repos from GitHub');

  // Upsert each repo
  let synced = 0;
  for (const repo of allRepos) {
    const mapped = mapGitHubRepo(repo);
    await db.query(
      `INSERT INTO repositories (
        github_full_name, name, owner, description, url, clone_url,
        default_branch, is_private, language, stars, forks, open_issues,
        last_push_at, last_synced_at, synced_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW(),$14)
      ON CONFLICT (github_full_name) DO UPDATE SET
        name = EXCLUDED.name,
        owner = EXCLUDED.owner,
        description = EXCLUDED.description,
        url = EXCLUDED.url,
        clone_url = EXCLUDED.clone_url,
        default_branch = EXCLUDED.default_branch,
        is_private = EXCLUDED.is_private,
        language = EXCLUDED.language,
        stars = EXCLUDED.stars,
        forks = EXCLUDED.forks,
        open_issues = EXCLUDED.open_issues,
        last_push_at = EXCLUDED.last_push_at,
        last_synced_at = NOW(),
        synced_by = EXCLUDED.synced_by,
        updated_at = NOW()`,
      [
        mapped.github_full_name,
        mapped.name,
        mapped.owner,
        mapped.description,
        mapped.url,
        mapped.clone_url,
        mapped.default_branch,
        mapped.is_private,
        mapped.language,
        mapped.stars,
        mapped.forks,
        mapped.open_issues,
        mapped.last_push_at,
        userId,
      ],
    );
    synced++;
  }

  logger.info({ userId, synced }, 'Repos synced to database');

  // Fire-and-forget activity log
  activityService
    .log('sync', {
      userId,
      entityType: 'repository',
      details: { synced, total: allRepos.length },
    })
    .catch(() => {});

  return { synced, total: allRepos.length };
}

/**
 * List repositories with optional filters.
 */
async function list(filters = {}) {
  const { search, language, quality_grade, sort = 'updated_at', order = 'DESC' } = filters;
  const conditions = [];
  const params = [];
  let paramIdx = 1;

  if (search) {
    conditions.push(`(github_full_name ILIKE $${paramIdx} OR description ILIKE $${paramIdx})`);
    params.push(`%${search}%`);
    paramIdx++;
  }

  if (language) {
    conditions.push(`language = $${paramIdx}`);
    params.push(language);
    paramIdx++;
  }

  if (quality_grade) {
    conditions.push(`quality_grade = $${paramIdx}`);
    params.push(quality_grade);
    paramIdx++;
  }

  const allowedSorts = ['updated_at', 'stars', 'name', 'quality_score', 'last_synced_at'];
  const sortCol = allowedSorts.includes(sort) ? sort : 'updated_at';
  const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `SELECT * FROM repositories ${where} ORDER BY ${sortCol} ${sortOrder}`;

  const result = await db.query(sql, params);
  return result.rows;
}

/**
 * Get a single repository by ID.
 */
async function getById(id) {
  if (!id) {
    throw new ValidationError('Repository ID is required');
  }

  const result = await db.query('SELECT * FROM repositories WHERE id = $1', [id]);
  if (result.rows.length === 0) {
    throw new NotFoundError('Repository');
  }
  return result.rows[0];
}

/**
 * Delete a repository by ID.
 */
async function deleteById(id) {
  if (!id) {
    throw new ValidationError('Repository ID is required');
  }

  const result = await db.query('DELETE FROM repositories WHERE id = $1 RETURNING id', [id]);
  if (result.rows.length === 0) {
    throw new NotFoundError('Repository');
  }

  logger.info({ repoId: id }, 'Repository deleted');

  // Fire-and-forget activity log
  activityService
    .log('repo_deleted', {
      entityType: 'repository',
      entityId: id,
    })
    .catch(() => {});

  return { deleted: true };
}

module.exports = { syncFromGitHub, list, getById, deleteById, mapGitHubRepo };
