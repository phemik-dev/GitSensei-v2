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

function makeActivity(overrides = {}) {
  return {
    id: 'act-uuid-1234',
    action: 'sync',
    project_id: null,
    repo_id: null,
    user_id: 'test-user-id',
    entity_type: 'repository',
    entity_id: null,
    details: null,
    first_name: 'Test',
    last_name: 'User',
    repo_name: null,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('Activity Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/activity', () => {
    it('should return activities array', async () => {
      const token = makeToken();
      const activities = [
        makeActivity(),
        makeActivity({ id: 'act-uuid-5678', action: 'assessment' }),
      ];
      db.query.mockResolvedValueOnce({ rows: activities });

      const res = await createAgent().get('/api/activity').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('activities');
      expect(res.body.activities).toHaveLength(2);
      expect(res.body).toHaveProperty('count', 2);
    });

    it('should respect limit query parameter', async () => {
      const token = makeToken();
      db.query.mockResolvedValueOnce({ rows: [makeActivity()] });

      const res = await createAgent()
        .get('/api/activity?limit=5')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('activities');
      // Verify the limit param was passed to the query
      const queryCall = db.query.mock.calls[0];
      expect(queryCall[1]).toContain(5);
    });

    it('should return 401 for unauthenticated request', async () => {
      const res = await createAgent().get('/api/activity');
      expect(res.status).toBe(401);
      expectErrorResponse(res.body, 401);
    });
  });
});
