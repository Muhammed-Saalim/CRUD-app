/**
 * PostgreSQL connection pool.
 * Configured entirely from environment variables.
 *
 * Environment variables:
 *   DB_HOST     - PostgreSQL host (default: localhost)
 *   DB_PORT     - PostgreSQL port (default: 5432)
 *   DB_NAME     - Database name
 *   DB_USER     - Database user
 *   DB_PASSWORD - Database password
 *   DB_SSL      - Set to 'true' to enable SSL (default: false)
 */

const { Pool } = require('pg');

const sslEnabled = process.env.DB_SSL === 'true';

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl:      sslEnabled ? { rejectUnauthorized: false } : false,
});

// Surface connection errors early rather than silently swallowing them
pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err.message);
});

module.exports = pool;
