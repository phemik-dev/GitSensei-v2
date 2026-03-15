const jwt = require('jsonwebtoken');
const { createAgent, expectErrorResponse, getCsrfToken } = require('../helpers');

// Mock the db module
jest.mock('../../server/db', () => ({
  query: jest.fn(),
}));

// Mock https for GitHub API calls
jest.mock('https', () => {
  const { EventEmitter } = require('events');
  return {
    request: jest.fn((_opts, callback) => {
      const req = new EventEmitter();
      req.end = jest.fn();
      // Default: return empty array (no repos)
      const res = new EventEmitter();
      res.statusCode = 200;
      process.nextTick(() => {
        res.emit('data', '[]');
        res.emit('end');
      });
      callback(res);
      return req;
    }),
  };
});

const db = require('../../server/db');
const https = require('https');
const { EventEmitter } = require('events');
const cache = require('../../server/utils/cache');

const JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-unit-tests';

function makeToken(overrides = {}) {
  return jwt.sign(
    { id: 'test-user-id', email: 'test@example.com', role: 'developer', ...overrides },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
}

function mockGitHubResponse(statusCode, body) {
  https.request.mockImplementation((_opts, callback) => {
    const req = new EventEmitter();
    req.end = jest.fn();
    const res = new EventEmitter();
    res.statusCode = statusCode;
    process.nextTick(() => {
      res.emit('data', JSON.stringify(body));
      res.emit('end');
    });
    callback(res);
    return req;
  });
}

function makeRepo(overrides = {}) {
  return {
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    github_full_name: 'owner/test-repo',
    name: 'test-repo',
    owner: 'owner',
    description: 'A test repository',
    url: 'https://github.com/owner/test-repo',
    clone_url: 'https://github.com/owner/test-repo.git',
    default_branch: 'main',
    is_private: false,
    language: 'JavaScript',
    stars: 10,
    forks: 2,
    open_issues: 3,
    last_push_at: '2026-01-01T00:00:00Z',
    quality_score: 0,
    quality_grade: 'unassessed',
    quality_details: null,
    last_assessed_at: null,
    last_synced_at: new Date().toISOString(),
    synced_by: 'test-user-id',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

const VALID_UUID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const VALID_UUID_2 = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';

describe('Repo Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    cache.clear();
  });

  // ── POST /api/repos/sync ──────────────────────────────
  describe('POST /api/repos/sync', () => {
    it('should sync repos from GitHub and return count', async () => {
      const token = makeToken();
      const ghRepos = [
        {
          full_name: 'owner/repo1',
          name: 'repo1',
          owner: { login: 'owner' },
          description: 'First repo',
          html_url: 'https://github.com/owner/repo1',
          clone_url: 'https://github.com/owner/repo1.git',
          default_branch: 'main',
          private: false,
          language: 'JavaScript',
          stargazers_count: 5,
          forks_count: 1,
          open_issues_count: 0,
          pushed_at: '2026-01-01T00:00:00Z',
        },
      ];

      // First query: get github_token from users (via authService)
      db.query.mockResolvedValueOnce({ rows: [{ github_token: 'ghp_test' }] });
      // GitHub API returns repos
      mockGitHubResponse(200, ghRepos);
      // Upsert query for each repo
      db.query.mockResolvedValueOnce({ rows: [] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/repos/sync')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message', 'Repositories synced');
      expect(res.body).toHaveProperty('synced', 1);
      expect(res.body).toHaveProperty('total', 1);
    });

    it('should return 401 for missing GitHub token', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [{ github_token: null }] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/repos/sync')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(401);
      expectErrorResponse(res.body, 401, /GitHub token is required/);
    });

    it('should return 401 for unauthenticated request', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent.post('/api/repos/sync').set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(401);
    });
  });

  // ── GET /api/repos ────────────────────────────────────
  describe('GET /api/repos', () => {
    it('should list all repos', async () => {
      const token = makeToken();
      const repos = [makeRepo(), makeRepo({ id: VALID_UUID_2, name: 'repo2' })];
      db.query.mockResolvedValueOnce({ rows: repos });

      const res = await createAgent().get('/api/repos').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('repos');
      expect(res.body.repos).toHaveLength(2);
      expect(res.body).toHaveProperty('count', 2);
    });

    it('should filter by language', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [makeRepo()] });

      const res = await createAgent()
        .get('/api/repos?language=JavaScript')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.repos).toHaveLength(1);
    });

    it('should filter by search term', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [makeRepo()] });

      const res = await createAgent()
        .get('/api/repos?search=test')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('repos');
    });

    it('should filter by quality grade', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await createAgent()
        .get('/api/repos?quality_grade=green')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.repos).toHaveLength(0);
    });

    it('should return 401 for unauthenticated request', async () => {
      const res = await createAgent().get('/api/repos');
      expect(res.status).toBe(401);
    });
  });

  // ── GET /api/repos/:id ────────────────────────────────
  describe('GET /api/repos/:id', () => {
    it('should return a single repo by ID', async () => {
      const token = makeToken();
      const repo = makeRepo();
      db.query.mockResolvedValueOnce({ rows: [repo] });

      const res = await createAgent()
        .get(`/api/repos/${VALID_UUID}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('repo');
      expect(res.body.repo).toHaveProperty('id', VALID_UUID);
    });

    it('should return 404 for nonexistent repo', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await createAgent()
        .get(`/api/repos/${VALID_UUID}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
      expectErrorResponse(res.body, 404, /Repository not found/);
    });

    it('should return 400 for invalid UUID format', async () => {
      const token = makeToken();

      const res = await createAgent()
        .get('/api/repos/not-a-uuid')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Invalid repository ID format/);
    });

    it('should return 401 for unauthenticated request', async () => {
      const res = await createAgent().get(`/api/repos/${VALID_UUID}`);
      expect(res.status).toBe(401);
    });
  });

  // ── DELETE /api/repos/:id ─────────────────────────────
  describe('DELETE /api/repos/:id', () => {
    it('should delete a repo and return success', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [{ id: VALID_UUID }] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .delete(`/api/repos/${VALID_UUID}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message', 'Repository deleted');
    });

    it('should return 404 for nonexistent repo', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .delete(`/api/repos/${VALID_UUID}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(404);
      expectErrorResponse(res.body, 404, /Repository not found/);
    });

    it('should return 400 for invalid UUID format', async () => {
      const token = makeToken();

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .delete('/api/repos/not-a-uuid')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Invalid repository ID format/);
    });

    it('should return 401 for unauthenticated request', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent.delete(`/api/repos/${VALID_UUID}`).set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(401);
    });
  });

  // ── POST /api/cache/clear ────────────────────────────
  describe('POST /api/cache/clear', () => {
    it('should clear the cache and return stats', async () => {
      const token = makeToken();

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/cache/clear')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message', 'Cache cleared');
      expect(res.body).toHaveProperty('stats');
    });

    it('should return 401 for unauthenticated request', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent.post('/api/cache/clear').set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(401);
    });
  });

  // ── POST /api/repos/:id/project ─────────────────────
  describe('POST /api/repos/:id/project', () => {
    it('should assign a repo to a project', async () => {
      const token = makeToken();
      db.query
        .mockResolvedValueOnce({ rows: [{ id: VALID_UUID_2 }] }) // project exists
        .mockResolvedValueOnce({ rows: [{ id: VALID_UUID }] }); // update repo

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post(`/api/repos/${VALID_UUID}/project`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ project_id: VALID_UUID_2 });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message', 'Repository assigned to project');
    });

    it('should return 400 for invalid project_id', async () => {
      const token = makeToken();

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post(`/api/repos/${VALID_UUID}/project`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ project_id: 'not-a-uuid' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Valid project_id is required/);
    });
  });

  // ── Rate limiting headers ─────────────────────────────
  describe('Rate limiting', () => {
    it('should include rate limit headers in API responses', async () => {
      const res = await createAgent().get('/api/health');

      expect(res.status).toBe(200);
      expect(res.headers).toHaveProperty('ratelimit-limit');
      expect(res.headers['ratelimit-limit']).toBe('500');
    });
  });
});
