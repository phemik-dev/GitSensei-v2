/**
 * Shared test utilities for GitSensei test suites.
 *
 * Provides helper functions to reduce boilerplate in test files.
 */

const request = require('supertest');
const app = require('../server/index');

/**
 * Create a supertest agent bound to the Express app.
 * Use this for integration tests instead of importing supertest + app separately.
 */
function createAgent() {
  return request.agent(app);
}

/**
 * Assert that a response body matches the standard error format.
 */
function expectErrorResponse(body, statusCode, messagePattern) {
  expect(body).toHaveProperty('status', 'error');
  expect(body).toHaveProperty('statusCode', statusCode);
  if (messagePattern instanceof RegExp) {
    expect(body.message).toMatch(messagePattern);
  } else if (typeof messagePattern === 'string') {
    expect(body.message).toBe(messagePattern);
  }
}

/**
 * Fetch a CSRF token from the server.
 * The agent carries cookies automatically so the csrf-token cookie
 * will be sent on subsequent requests.
 */
async function getCsrfToken(agent) {
  const res = await agent.get('/api/auth/csrf-token');
  return {
    token: res.body.csrfToken,
    cookie: res.headers['set-cookie'],
  };
}

module.exports = { createAgent, expectErrorResponse, getCsrfToken };
