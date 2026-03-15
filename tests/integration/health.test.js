const { createAgent } = require('../helpers');

describe('GET /api/health', () => {
  it('should return 200 with status ok', async () => {
    const agent = createAgent();
    const res = await agent.get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
  });

  it('should include a timestamp', async () => {
    const agent = createAgent();
    const res = await agent.get('/api/health');

    expect(res.body).toHaveProperty('timestamp');
    // Verify the timestamp is a valid ISO date string
    expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
  });

  it('should include the version', async () => {
    const agent = createAgent();
    const res = await agent.get('/api/health');

    expect(res.body).toHaveProperty('version');
    expect(typeof res.body.version).toBe('string');
  });

  it('should include the environment', async () => {
    const agent = createAgent();
    const res = await agent.get('/api/health');

    expect(res.body).toHaveProperty('environment', 'test');
  });
});

describe('GET /api/nonexistent', () => {
  it('should return 404 for unknown routes', async () => {
    const agent = createAgent();
    const res = await agent.get('/api/nonexistent');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('status', 'error');
    expect(res.body).toHaveProperty('message', 'Route not found');
  });
});
