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
  return request(app);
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

module.exports = { createAgent, expectErrorResponse };
