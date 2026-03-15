/**
 * Project Service — business logic for project CRUD and membership.
 */

const db = require('../db');
const logger = require('../utils/logger');
const { NotFoundError, ValidationError, ConflictError } = require('../utils/errors');

/**
 * Generate a URL-safe slug from a project name.
 */
function generateSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Create a new project and auto-add the creator as owner.
 */
async function create(name, description, techStack, userId) {
  if (!name || !name.trim()) {
    throw new ValidationError('Project name is required');
  }

  const slug = generateSlug(name);
  if (!slug) {
    throw new ValidationError('Project name must contain at least one alphanumeric character');
  }

  // Check slug uniqueness
  const existing = await db.query('SELECT id FROM projects WHERE slug = $1', [slug]);
  if (existing.rows.length > 0) {
    throw new ConflictError('A project with a similar name already exists');
  }

  const result = await db.query(
    `INSERT INTO projects (name, slug, description, tech_stack, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [name.trim(), slug, description || null, techStack ? JSON.stringify(techStack) : null, userId],
  );

  const project = result.rows[0];

  // Auto-add creator as owner
  await db.query(
    `INSERT INTO project_members (project_id, user_id, role)
     VALUES ($1, $2, 'owner')`,
    [project.id, userId],
  );

  logger.info({ projectId: project.id, slug }, 'Project created');
  return project;
}

/**
 * List projects the user can see (members see their projects, admins see all).
 */
async function list(userId, role) {
  let result;

  if (role === 'admin') {
    result = await db.query(
      `SELECT p.*,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) AS member_count,
        (SELECT COUNT(*) FROM repositories r WHERE r.project_id = p.id) AS repo_count
       FROM projects p
       ORDER BY p.updated_at DESC`,
    );
  } else {
    result = await db.query(
      `SELECT p.*,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) AS member_count,
        (SELECT COUNT(*) FROM repositories r WHERE r.project_id = p.id) AS repo_count
       FROM projects p
       INNER JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
       ORDER BY p.updated_at DESC`,
      [userId],
    );
  }

  return result.rows;
}

/**
 * Get a single project by ID with members and repos.
 */
async function getById(id) {
  const result = await db.query('SELECT * FROM projects WHERE id = $1', [id]);
  if (result.rows.length === 0) {
    throw new NotFoundError('Project');
  }

  const project = result.rows[0];

  const membersResult = await db.query(
    `SELECT pm.*, u.first_name, u.last_name, u.email
     FROM project_members pm
     JOIN users u ON pm.user_id = u.id
     WHERE pm.project_id = $1
     ORDER BY pm.joined_at`,
    [id],
  );

  const reposResult = await db.query(
    `SELECT id, name, github_full_name, language, quality_score, quality_grade
     FROM repositories WHERE project_id = $1
     ORDER BY name`,
    [id],
  );

  return {
    ...project,
    members: membersResult.rows,
    repos: reposResult.rows,
  };
}

/**
 * Update project fields.
 */
async function update(id, fields) {
  const allowed = ['name', 'description', 'status', 'tech_stack'];
  const sets = [];
  const params = [];
  let paramIdx = 1;

  for (const key of allowed) {
    if (fields[key] !== undefined) {
      const value = key === 'tech_stack' ? JSON.stringify(fields[key]) : fields[key];
      sets.push(`${key} = $${paramIdx}`);
      params.push(value);
      paramIdx++;
    }
  }

  if (sets.length === 0) {
    throw new ValidationError('No valid fields to update');
  }

  sets.push(`updated_at = NOW()`);
  params.push(id);

  const result = await db.query(
    `UPDATE projects SET ${sets.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
    params,
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Project');
  }

  logger.info({ projectId: id }, 'Project updated');
  return result.rows[0];
}

/**
 * Add a member to a project. Ignores if already a member.
 */
async function addMember(projectId, userId, role = 'member') {
  // Verify project exists
  const proj = await db.query('SELECT id FROM projects WHERE id = $1', [projectId]);
  if (proj.rows.length === 0) {
    throw new NotFoundError('Project');
  }

  const result = await db.query(
    `INSERT INTO project_members (project_id, user_id, role)
     VALUES ($1, $2, $3)
     ON CONFLICT (project_id, user_id) DO NOTHING
     RETURNING *`,
    [projectId, userId, role],
  );

  if (result.rows.length === 0) {
    // Already a member — return existing
    const existing = await db.query(
      'SELECT * FROM project_members WHERE project_id = $1 AND user_id = $2',
      [projectId, userId],
    );
    return existing.rows[0];
  }

  logger.info({ projectId, userId, role }, 'Member added to project');
  return result.rows[0];
}

/**
 * Remove a member from a project.
 */
async function removeMember(projectId, userId) {
  const result = await db.query(
    'DELETE FROM project_members WHERE project_id = $1 AND user_id = $2 RETURNING id',
    [projectId, userId],
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Project member');
  }

  logger.info({ projectId, userId }, 'Member removed from project');
  return { removed: true };
}

/**
 * Assign a repository to a project.
 */
async function assignRepo(repoId, projectId) {
  // Verify project exists if projectId is provided
  if (projectId) {
    const proj = await db.query('SELECT id FROM projects WHERE id = $1', [projectId]);
    if (proj.rows.length === 0) {
      throw new NotFoundError('Project');
    }
  }

  const result = await db.query(
    'UPDATE repositories SET project_id = $1, updated_at = NOW() WHERE id = $2 RETURNING id',
    [projectId || null, repoId],
  );

  if (result.rows.length === 0) {
    throw new NotFoundError('Repository');
  }

  logger.info({ repoId, projectId }, 'Repository assigned to project');
  return { assigned: true };
}

module.exports = { create, list, getById, update, addMember, removeMember, assignRepo };
