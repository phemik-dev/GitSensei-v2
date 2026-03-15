const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createAgent, expectErrorResponse } = require('../helpers');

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

      const res = await createAgent().post('/api/auth/register').send({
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
      expect(cookies[0]).toMatch(/token=/);
      expect(cookies[0]).toMatch(/HttpOnly/i);
    });

    it('should return 409 for duplicate email', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: 'existing' }] });

      const res = await createAgent().post('/api/auth/register').send({
        email: 'dup@example.com',
        password: VALID_PASSWORD,
        first_name: 'Test',
      });

      expect(res.status).toBe(409);
      expectErrorResponse(res.body, 409, /Email already registered/);
    });

    it('should return 400 for weak password', async () => {
      const res = await createAgent()
        .post('/api/auth/register')
        .send({ email: 'a@b.com', password: 'short', first_name: 'T' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /at least 12 characters/);
    });

    it('should return 400 for missing email', async () => {
      const res = await createAgent()
        .post('/api/auth/register')
        .send({ password: VALID_PASSWORD, first_name: 'T' });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /email/i);
    });

    it('should return 400 for missing first_name', async () => {
      const res = await createAgent()
        .post('/api/auth/register')
        .send({ email: 'a@b.com', password: VALID_PASSWORD });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /First name/i);
    });

    it('should return 400 for missing password', async () => {
      const res = await createAgent()
        .post('/api/auth/register')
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

      const res = await createAgent()
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: VALID_PASSWORD });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('user');
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).not.toHaveProperty('password_hash');
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies[0]).toMatch(/token=/);
    });

    it('should return 401 for wrong password', async () => {
      const hash = await bcrypt.hash(VALID_PASSWORD, 4);
      const user = makeUser({ password_hash: hash });
      db.query.mockResolvedValueOnce({ rows: [user] });

      const res = await createAgent()
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'WrongPassword1!' });

      expect(res.status).toBe(401);
      expectErrorResponse(res.body, 401, /Invalid email or password/);
    });

    it('should return 401 for nonexistent email', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await createAgent()
        .post('/api/auth/login')
        .send({ email: 'noone@example.com', password: VALID_PASSWORD });

      expect(res.status).toBe(401);
      expectErrorResponse(res.body, 401, /Invalid email or password/);
    });

    it('should return 400 for missing email', async () => {
      const res = await createAgent().post('/api/auth/login').send({ password: VALID_PASSWORD });

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Email is required/);
    });
  });

  // ── POST /api/auth/logout ─────────────────────────
  describe('POST /api/auth/logout', () => {
    it('should clear cookie and return message', async () => {
      const res = await createAgent().post('/api/auth/logout');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message', 'Logged out');
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      // Cookie should be cleared (expires in the past or empty value)
      expect(cookies[0]).toMatch(/token=/);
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

      const res = await createAgent()
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({ first_name: 'Updated', last_name: 'Name' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('user');
      expect(res.body.user).not.toHaveProperty('password_hash');
    });

    it('should return 401 without auth', async () => {
      const res = await createAgent().put('/api/auth/profile').send({ first_name: 'Updated' });

      expect(res.status).toBe(401);
    });

    it('should return 400 without first_name', async () => {
      const token = jwt.sign(
        { id: 'test-id', email: 'test@example.com', role: 'developer' },
        JWT_SECRET,
        { expiresIn: '1h' },
      );

      const res = await createAgent()
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({ last_name: 'Only' });

      expect(res.status).toBe(400);
    });
  });
});
