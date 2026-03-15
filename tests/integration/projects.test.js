const jwt = require('jsonwebtoken');
const { createAgent, expectErrorResponse, getCsrfToken } = require('../helpers');

jest.mock('../../server/db', () => ({
  query: jest.fn(),
}));

const db = require('../../server/db');

const JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-unit-tests';
const VALID_UUID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const VALID_UUID_2 = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';

function makeToken(overrides = {}) {
  return jwt.sign(
    { id: VALID_UUID, email: 'test@example.com', role: 'developer', ...overrides },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
}

function makeProject(overrides = {}) {
  return {
    id: VALID_UUID,
    name: 'Test Project',
    slug: 'test-project',
    description: 'A test project',
    status: 'active',
    tech_stack: null,
    created_by: VALID_UUID,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('Project Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ── POST /api/projects ────────────────────────────────
  describe('POST /api/projects', () => {
    it('should create a project and return 201', async () => {
      const token = makeToken();
      const project = makeProject();

      db.query
        .mockResolvedValueOnce({ rows: [] }) // slug check
        .mockResolvedValueOnce({ rows: [project] }) // insert
        .mockResolvedValueOnce({ rows: [{ id: 'member-id' }] }); // add owner

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ name: 'Test Project', description: 'A test project' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('project');
      expect(res.body.project).toHaveProperty('name', 'Test Project');
    });

    it('should return 400 for missing name', async () => {
      const token = makeToken();

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ description: 'No name' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Project name is required/);
    });

    it('should return 401 for unauthenticated request', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/projects')
        .set('X-CSRF-Token', csrfToken)
        .send({ name: 'Test' });

      expect(res.status).toBe(401);
    });

    it('should return 409 for duplicate slug', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [{ id: 'existing' }] }); // slug check finds existing

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ name: 'Test Project' });

      expect(res.status).toBe(409);
      expectErrorResponse(res.body, 409, /similar name already exists/);
    });
  });

  // ── GET /api/projects ─────────────────────────────────
  describe('GET /api/projects', () => {
    it('should list projects for authenticated user', async () => {
      const token = makeToken();
      const projects = [makeProject({ member_count: '1', repo_count: '0' })];
      db.query.mockResolvedValueOnce({ rows: projects });

      const res = await createAgent().get('/api/projects').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('projects');
      expect(res.body).toHaveProperty('count', 1);
    });

    it('should return 401 for unauthenticated request', async () => {
      const res = await createAgent().get('/api/projects');
      expect(res.status).toBe(401);
    });
  });

  // ── GET /api/projects/:id ─────────────────────────────
  describe('GET /api/projects/:id', () => {
    it('should return project detail with members and repos', async () => {
      const token = makeToken();
      db.query
        .mockResolvedValueOnce({ rows: [makeProject()] }) // project
        .mockResolvedValueOnce({
          rows: [{ user_id: VALID_UUID, first_name: 'Test', last_name: 'User', role: 'owner' }],
        }) // members
        .mockResolvedValueOnce({ rows: [] }); // repos

      const res = await createAgent()
        .get(`/api/projects/${VALID_UUID}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.project).toHaveProperty('members');
      expect(res.body.project).toHaveProperty('repos');
    });

    it('should return 404 for nonexistent project', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await createAgent()
        .get(`/api/projects/${VALID_UUID}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
      expectErrorResponse(res.body, 404, /Project not found/);
    });

    it('should return 400 for invalid UUID', async () => {
      const token = makeToken();

      const res = await createAgent()
        .get('/api/projects/not-a-uuid')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Invalid project ID format/);
    });
  });

  // ── PUT /api/projects/:id ─────────────────────────────
  describe('PUT /api/projects/:id', () => {
    it('should update project fields', async () => {
      const token = makeToken();
      const updated = makeProject({ name: 'Updated Name' });
      db.query.mockResolvedValueOnce({ rows: [updated] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .put(`/api/projects/${VALID_UUID}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ name: 'Updated Name' });

      expect(res.status).toBe(200);
      expect(res.body.project).toHaveProperty('name', 'Updated Name');
    });

    it('should return 400 for no valid fields', async () => {
      const token = makeToken();

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .put(`/api/projects/${VALID_UUID}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ invalid_field: 'foo' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /No valid fields/);
    });
  });

  // ── POST /api/projects/:id/members ────────────────────
  describe('POST /api/projects/:id/members', () => {
    it('should add a member to a project', async () => {
      const token = makeToken();
      db.query
        .mockResolvedValueOnce({ rows: [{ id: VALID_UUID }] }) // project exists
        .mockResolvedValueOnce({
          rows: [{ id: 'pm-id', project_id: VALID_UUID, user_id: VALID_UUID_2, role: 'member' }],
        }); // insert

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post(`/api/projects/${VALID_UUID}/members`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ user_id: VALID_UUID_2 });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('member');
    });

    it('should return 400 for invalid user_id', async () => {
      const token = makeToken();

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post(`/api/projects/${VALID_UUID}/members`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ user_id: 'not-a-uuid' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Valid user_id is required/);
    });
  });

  // ── DELETE /api/projects/:id/members/:userId ──────────
  describe('DELETE /api/projects/:id/members/:userId', () => {
    it('should remove a member from a project', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [{ id: 'pm-id' }] }); // delete

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .delete(`/api/projects/${VALID_UUID}/members/${VALID_UUID_2}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message', 'Member removed');
    });

    it('should return 404 for nonexistent member', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .delete(`/api/projects/${VALID_UUID}/members/${VALID_UUID_2}`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(404);
      expectErrorResponse(res.body, 404, /Project member not found/);
    });

    it('should return 400 for invalid UUID in userId param', async () => {
      const token = makeToken();

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .delete(`/api/projects/${VALID_UUID}/members/not-a-uuid`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Invalid user ID format/);
    });
  });
});
