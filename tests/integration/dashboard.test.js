const jwt = require('jsonwebtoken');
const { createAgent, expectErrorResponse } = require('../helpers');

jest.mock('../../server/db', () => ({
  query: jest.fn(),
}));

const db = require('../../server/db');

const JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-unit-tests';

function makeToken(overrides = {}) {
  return jwt.sign(
    { id: 'test-user-id', email: 'test@example.com', role: 'developer', ...overrides },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
}

describe('Dashboard Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/dashboard', () => {
    it('should return dashboard stats with expected fields', async () => {
      const token = makeToken();

      // counts query
      db.query.mockResolvedValueOnce({
        rows: [{ total_repos: '5', total_projects: '2', total_assessed: '3', avg_score: '72.5' }],
      });
      // grade distribution
      db.query.mockResolvedValueOnce({
        rows: [
          { quality_grade: 'green', count: '2' },
          { quality_grade: 'unassessed', count: '2' },
          { quality_grade: 'brown', count: '1' },
        ],
      });
      // language distribution
      db.query.mockResolvedValueOnce({
        rows: [
          { language: 'JavaScript', count: '3' },
          { language: 'Python', count: '2' },
        ],
      });
      // timestamps
      db.query.mockResolvedValueOnce({
        rows: [
          { last_synced_at: '2026-03-15T00:00:00Z', last_assessed_at: '2026-03-14T00:00:00Z' },
        ],
      });
      // recent activity (getForDashboard)
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await createAgent().get('/api/dashboard').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('stats');
      const { stats } = res.body;
      expect(stats).toHaveProperty('total_repos', 5);
      expect(stats).toHaveProperty('total_projects', 2);
      expect(stats).toHaveProperty('total_assessed', 3);
      expect(stats).toHaveProperty('avg_score', 72.5);
      expect(stats).toHaveProperty('grade_distribution');
      expect(stats).toHaveProperty('language_distribution');
      expect(stats).toHaveProperty('recent_activity');
      expect(stats).toHaveProperty('last_synced_at');
      expect(stats).toHaveProperty('last_assessed_at');
    });

    it('should return 401 for unauthenticated request', async () => {
      const res = await createAgent().get('/api/dashboard');
      expect(res.status).toBe(401);
      expectErrorResponse(res.body, 401);
    });
  });
});
