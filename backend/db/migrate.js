/**
 * Database migration script.
 * Creates the users and records tables, indexes, and the updated_at trigger.
 *
 * Usage:
 *   node backend/db/migrate.js
 *
 * Environment variables:
 *   DB_HOST     - PostgreSQL host (default: localhost)
 *   DB_PORT     - PostgreSQL port (default: 5432)
 *   DB_NAME     - Database name
 *   DB_USER     - Database user
 *   DB_PASSWORD - Database password
 *   DB_SSL      - Set to 'true' to enable SSL (default: false)
 */

require('dotenv').config();
const { Client } = require('pg');

const SQL = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name    VARCHAR(100),
    last_name     VARCHAR(100),
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    provider      VARCHAR(50) DEFAULT 'email',
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Records table
CREATE TABLE IF NOT EXISTS records (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title       VARCHAR(500) NOT NULL,
    description TEXT,
    category    VARCHAR(100),
    priority    VARCHAR(50),
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_records_user_id ON records(user_id);

-- Trigger function: auto-update updated_at on row update
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: fire before each UPDATE on records
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'records_updated_at'
    ) THEN
        CREATE TRIGGER records_updated_at
            BEFORE UPDATE ON records
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END;
$$;
`;

async function migrate() {
  const sslEnabled = process.env.DB_SSL === 'true';

  const client = new Client({
    host:     process.env.DB_HOST     || 'localhost',
    port:     parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl:      sslEnabled ? { rejectUnauthorized: false } : false,
  });

  try {
    console.log('Connecting to database...');
    await client.connect();
    console.log('Running migration...');
    await client.query(SQL);
    console.log('Migration completed successfully.');
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

migrate();
