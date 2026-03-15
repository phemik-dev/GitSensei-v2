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
const cache = require('../../server/utils/cache');

const JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-unit-tests';
const VALID_UUID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

function makeToken(overrides = {}) {
  return jwt.sign(
    { id: 'test-user-id', email: 'test@example.com', role: 'developer', ...overrides },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
}

function makeAssessmentRow() {
  return {
    id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
    repo_id: VALID_UUID,
    score: 65,
    grade: 'brown',
    total_earned: 58,
    total_max: 90,
    details: {
      checks: [
        {
          key: 'gitignore',
          name: '.gitignore',
          category: 'foundation',
          weight: 4,
          passed: true,
          score: 4,
          detail: '.gitignore has 5 rules',
        },
      ],
      categories: {
        foundation: { earned: 12, max: 16, percentage: 75 },
      },
    },
    coach_plan: {
      quickWins: [],
      highImpact: [],
      summary: 'Good progress',
      totalImprovements: 5,
    },
    repo_dna: { projectType: 'backend' },
    assessed_by: 'test-user-id',
    created_at: new Date().toISOString(),
  };
}

describe('Quality Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    cache.clear();
  });

  // ── GET /api/quality/belts ────────────────────────────
  describe('GET /api/quality/belts', () => {
    it('should return belt configuration (public endpoint)', async () => {
      const res = await createAgent().get('/api/quality/belts');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('belts');
      expect(res.body.belts).toHaveProperty('white');
      expect(res.body.belts).toHaveProperty('yellow');
      expect(res.body.belts).toHaveProperty('green');
      expect(res.body.belts).toHaveProperty('brown');
      expect(res.body.belts).toHaveProperty('black');
    });

    it('should include min, label, title, color for each belt', async () => {
      const res = await createAgent().get('/api/quality/belts');

      for (const belt of Object.values(res.body.belts)) {
        expect(belt).toHaveProperty('min');
        expect(belt).toHaveProperty('label');
        expect(belt).toHaveProperty('title');
        expect(belt).toHaveProperty('color');
      }
    });
  });

  // ── POST /api/repos/:id/assess ────────────────────────
  describe('POST /api/repos/:id/assess', () => {
    it('should require authentication', async () => {
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post(`/api/repos/${VALID_UUID}/assess`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(401);
    });

    it('should validate UUID format', async () => {
      const token = makeToken();
      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post('/api/repos/not-a-uuid/assess')
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      expect(res.status).toBe(400);
      expectErrorResponse(res.body, 400, /Invalid repository ID format/);
    });

    it('should return 401 when no GitHub token available', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [{ github_token: null }] });

      const agent = createAgent();
      const { token: csrfToken } = await getCsrfToken(agent);

      const res = await agent
        .post(`/api/repos/${VALID_UUID}/assess`)
        .set('Authorization', `Bearer ${token}`)
        .set('X-CSRF-Token', csrfToken);

      // First query returns null token, assessmentService throws AuthenticationError
      expect(res.status).toBe(401);
    });
  });

  // ── GET /api/repos/:id/quality ────────────────────────
  describe('GET /api/repos/:id/quality', () => {
    it('should require authentication', async () => {
      const res = await createAgent().get(`/api/repos/${VALID_UUID}/quality`);
      expect(res.status).toBe(401);
    });

    it('should return latest assessment', async () => {
      const token = makeToken();
      const assessment = makeAssessmentRow();
      db.query.mockResolvedValueOnce({ rows: [assessment] });

      const res = await createAgent()
        .get(`/api/repos/${VALID_UUID}/quality`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('assessment');
      expect(res.body.assessment).toHaveProperty('score', 65);
      expect(res.body.assessment).toHaveProperty('grade', 'brown');
      expect(res.body.assessment).toHaveProperty('checks');
      expect(res.body.assessment).toHaveProperty('categories');
      expect(res.body.assessment).toHaveProperty('coachPlan');
    });

    it('should return 404 when no assessment exists', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await createAgent()
        .get(`/api/repos/${VALID_UUID}/quality`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it('should validate UUID format', async () => {
      const token = makeToken();

      const res = await createAgent()
        .get('/api/repos/bad-uuid/quality')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
    });
  });

  // ── GET /api/repos/:id/quality/history ────────────────
  describe('GET /api/repos/:id/quality/history', () => {
    it('should return assessment history', async () => {
      const token = makeToken();
      const history = [
        { id: 'id-1', score: 40, grade: 'green', created_at: '2026-01-01' },
        { id: 'id-2', score: 65, grade: 'brown', created_at: '2026-02-01' },
      ];
      db.query.mockResolvedValueOnce({ rows: history });

      const res = await createAgent()
        .get(`/api/repos/${VALID_UUID}/quality/history`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('history');
      expect(res.body.history).toHaveLength(2);
    });
  });

  // ── GET /api/repos/:id/coach ──────────────────────────
  describe('GET /api/repos/:id/coach', () => {
    it('should require authentication', async () => {
      const res = await createAgent().get(`/api/repos/${VALID_UUID}/coach`);
      expect(res.status).toBe(401);
    });

    it('should return coach plan from latest assessment', async () => {
      const token = makeToken();
      const assessment = makeAssessmentRow();
      db.query.mockResolvedValueOnce({ rows: [assessment] });

      const res = await createAgent()
        .get(`/api/repos/${VALID_UUID}/coach`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('coachPlan');
      expect(res.body.coachPlan).toHaveProperty('summary');
    });
  });
});
