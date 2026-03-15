/**
 * Test environment setup.
 *
 * This file runs before all test suites (configured in jest.config.js).
 * It sets environment variables needed for tests to run without a .env file.
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '0'; // Let the OS assign a random port
process.env.DB_HOST = process.env.DB_HOST || 'localhost';
process.env.DB_PORT = process.env.DB_PORT || '5432';
process.env.DB_NAME = process.env.DB_NAME || 'gitsensei_test';
process.env.DB_USER = process.env.DB_USER || 'test';
process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-unit-tests';
process.env.CSRF_SECRET = process.env.CSRF_SECRET || 'test-csrf-secret-for-unit-tests';
process.env.LOG_LEVEL = 'silent'; // Suppress logs during tests
