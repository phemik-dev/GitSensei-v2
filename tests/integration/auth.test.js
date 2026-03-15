const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createAgent, expectErrorResponse, getCsrfToken } = require('../helpers');

// Mock the db module for integration tests (no real DB available in CI)
jest.mock('../../server/db', () => ({
  query: jest.fn(),
}));

const db = require('../../server/db');

const VALID_PASSWORD = 'SecurePass123!';
const JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-unit-tests';

function makeUser(overrides = {}) {
  return {
    id: 'test-uuid-1234',
    email: 'test@example.com',
    password_hash: null,
    first_name: 'Test',
    last_name: 'User',
    role: 'developer',
    github_id: null,
    github_login: null,
    github_avatar: null,
    github_token: null,
    is_active: true,
    last_login: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('Auth Routes', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // ── POST /api/auth/register ───────────────────────
  describe('POST /api/auth/register', () => {
    it('should register a new user and return 201 with cookie', async () => {
      const user = makeUser({ email: 'new@example.com' });
      db.query
        .mockResolvedValueOnce({ rows: [] }) // no existing user
        .mockResolvedValueOnce({ rows: [user] }); // insert

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent.post('/api/auth/register').set('X-CSRF-Token', csrfToken).send({
        email: 'new@example.com',
        password: VALID_PASSWORD,
        first_name: 'Test',
        last_name: 'User',
      });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('user');
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).not.toHaveProperty('password_hash');
      expect(res.body.user).not.toHaveProperty('github_token');
      // Check cookie is set
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies.some((c) => c.includes('token='))).toBe(true);
    });

    it('should return 409 for duplicate email', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: 'existing' }] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent.post('/api/auth/register').set('X-CSRF-Token', csrfToken).send({
        email: 'dup@example.com',
        password: VALID_PASSWORD,
        first_name: 'Test',
      });

      expect(res.status).toBe(409);
      expectErrorResponse(res.body, 409, /Email already registered/);
    });

    it('should return 400 for weak password', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'a@b.com', password: 'short', first_name: 'T' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /at least 12 characters/);
    });

    it('should return 400 for missing email', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({ password: VALID_PASSWORD, first_name: 'T' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /email/i);
    });

    it('should return 400 for missing first_name', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'a@b.com', password: VALID_PASSWORD });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /First name/i);
    });

    it('should return 400 for missing password', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'a@b.com', first_name: 'Test' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Password is required/);
    });
  });

  // ── POST /api/auth/login ──────────────────────────
  describe('POST /api/auth/login', () => {
    it('should login and return 200 with cookie', async () => {
      const hash = await bcrypt.hash(VALID_PASSWORD, 4);
      const user = makeUser({ password_hash: hash });
      db.query
        .mockResolvedValueOnce({ rows: [user] }) // find user
        .mockResolvedValueOnce({ rows: [] }); // update last_login

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'test@example.com', password: VALID_PASSWORD });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('user');
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).not.toHaveProperty('password_hash');
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies.some((c) => c.includes('token='))).toBe(true);
    });

    it('should return 401 for wrong password', async () => {
      const hash = await bcrypt.hash(VALID_PASSWORD, 4);
      const user = makeUser({ password_hash: hash });
      db.query.mockResolvedValueOnce({ rows: [user] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'test@example.com', password: 'WrongPassword1!' });

      expect(res.status).toBe(401);
      expectErrorResponse(res.body, 401, /Invalid email or password/);
    });

    it('should return 401 for nonexistent email', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'noone@example.com', password: VALID_PASSWORD });

      expect(res.status).toBe(401);
      expectErrorResponse(res.body, 401, /Invalid email or password/);
    });

    it('should return 400 for missing email', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfToken)
        .send({ password: VALID_PASSWORD });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Email is required/);
    });
  });

  // ── POST /api/auth/logout ─────────────────────────
  describe('POST /api/auth/logout', () => {
    it('should clear cookie and return message', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent.post('/api/auth/logout').set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message', 'Logged out');
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      // Cookie should be cleared (expires in the past or empty value)
      expect(cookies.some((c) => c.includes('token='))).toBe(true);
    });
  });

  // ── GET /api/auth/me ──────────────────────────────
  describe('GET /api/auth/me', () => {
    it('should return 200 with user for authenticated request', async () => {
      const token = jwt.sign(
        { id: 'test-id', email: 'test@example.com', role: 'developer' },
        JWT_SECRET,
        { expiresIn: '1h' },
      );

      const res = await createAgent().get('/api/auth/me').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('user');
      expect(res.body.user).toHaveProperty('id', 'test-id');
      expect(res.body.user).toHaveProperty('email', 'test@example.com');
    });

    it('should return 401 for unauthenticated request', async () => {
      const res = await createAgent().get('/api/auth/me');

      expect(res.status).toBe(401);
      expectErrorResponse(res.body, 401, /No authentication token/);
    });

    it('should return 401 for invalid token', async () => {
      const res = await createAgent()
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here');

      expect(res.status).toBe(401);
      expectErrorResponse(res.body, 401, /Invalid or expired token/);
    });
  });

  // ── PUT /api/auth/profile ─────────────────────────
  describe('PUT /api/auth/profile', () => {
    it('should update profile and return user', async () => {
      const token = jwt.sign(
        { id: 'test-id', email: 'test@example.com', role: 'developer' },
        JWT_SECRET,
        { expiresIn: '1h' },
      );

      const updatedUser = makeUser({ first_name: 'Updated', last_name: 'Name' });
      db.query.mockResolvedValueOnce({ rows: [updatedUser] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ first_name: 'Updated', last_name: 'Name' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('user');
      expect(res.body.user).not.toHaveProperty('password_hash');
    });

    it('should return 401 without auth', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .put('/api/auth/profile')
        .set('X-CSRF-Token', csrfToken)
        .send({ first_name: 'Updated' });

      expect(res.status).toBe(401);
    });

    it('should return 400 without first_name', async () => {
      const token = jwt.sign(
        { id: 'test-id', email: 'test@example.com', role: 'developer' },
        JWT_SECRET,
        { expiresIn: '1h' },
      );

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken)
        .send({ last_name: 'Only' });

      expect(res.status).toBe(400);
    });
  });

  // ── GET /api/auth/csrf-token ──────────────────────
  describe('GET /api/auth/csrf-token', () => {
    it('should return a CSRF token and set a cookie', async () => {
      const agent = createAgent();
      const res = await agent.get('/api/auth/csrf-token');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('csrfToken');
      expect(typeof res.body.csrfToken).toBe('string');
      expect(res.body.csrfToken.length).toBe(64); // 32 bytes hex
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies.some((c) => c.includes('csrf-token='))).toBe(true);
    });
  });

  // ── CSRF protection ───────────────────────────────
  describe('CSRF Protection', () => {
    it('should return 400 for POST without CSRF token', async () => {
      const res = await createAgent()
        .post('/api/auth/register')
        .send({ email: 'a@b.com', password: VALID_PASSWORD, first_name: 'T' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /CSRF token/);
    });

    it('should succeed with valid CSRF token', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      // Use a weak password intentionally to get 400 from validation, not CSRF
      const res = await agent
        .post('/api/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'a@b.com', password: 'short', first_name: 'T' });

      // 400 from password validation, NOT from CSRF — proves CSRF passed
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/at least 12 characters/);
    });
  });
});
