const { Pool } = require('pg');
const config = require('../config');
const logger = require('../utils/logger');

const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.name,
  user: config.db.user,
  password: config.db.password,
  ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
  min: config.db.poolMin,
  max: config.db.poolMax,
});

pool.on('error', (err) => {
  logger.error({ err }, 'Unexpected database pool error');
});

/**
 * Execute a parameterized query against the pool.
 * All database access should go through this function to ensure
 * consistent logging and parameterized queries (SQL injection prevention).
 */
async function query(text, params) {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  logger.debug({ query: text, duration, rows: result.rowCount }, 'Executed query');
  return result;
}

/**
 * Test the database connection. Returns true if connected, false otherwise.
 */
async function testConnection() {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (_err) {
    return false;
  }
}

module.exports = { pool, query, testConnection };
