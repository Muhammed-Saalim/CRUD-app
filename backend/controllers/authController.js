/**
 * Authentication Controller
 *
 * Handles email/password signup, login, and current-user profile retrieval.
 *
 * Requirements: 4.1, 4.2, 4.3, 5.1, 5.2, 7.1, 7.2
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

const BCRYPT_ROUNDS = 12;

// Simple email format validation (RFC-5322 inspired, practical subset)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Build the JWT payload and sign it.
 * Token includes user id and email.
 */
function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

/**
 * Build the public user object returned in API responses.
 */
function formatUser(row) {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    provider: row.provider,
  };
}

/**
 * POST /api/auth/signup
 *
 * Validates input, hashes password, inserts user, returns { token, user } 201.
 * Returns 400 for invalid email/short password, 409 for duplicate email.
 *
 * Requirements: 4.1, 4.2, 4.3
 */
async function signup(req, res, next) {
  try {
    const { email, password, firstName, lastName } = req.body;

    // --- Input validation (Req 4.3) ---
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // --- Duplicate email check (Req 4.2) ---
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // --- Hash password and insert user (Req 4.1) ---
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const result = await pool.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, provider)
       VALUES ($1, $2, $3, $4, 'email')
       RETURNING id, first_name, last_name, email, provider`,
      [firstName || null, lastName || null, email.toLowerCase(), passwordHash]
    );

    const user = formatUser(result.rows[0]);
    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 *
 * Looks up user by email, compares password hash, returns { token, user } 200.
 * Returns 401 "Invalid credentials" for unknown email or wrong password.
 *
 * Requirements: 5.1, 5.2
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    // Look up user by email
    const result = await pool.query(
      `SELECT id, first_name, last_name, email, password_hash, provider
       FROM users
       WHERE email = $1`,
      [email ? email.toLowerCase() : email]
    );

    const row = result.rows[0];

    // Use a constant-time comparison path even when user is not found
    // to avoid timing-based user enumeration
    if (!row || !row.password_hash) {
      // Still run a dummy compare to keep timing consistent
      await bcrypt.compare(password || '', '$2b$12$invalidhashpadding000000000000000000000000000000000000000');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const passwordMatch = await bcrypt.compare(password || '', row.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = formatUser(row);
    const token = signToken(user);

    return res.status(200).json({ token, user });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/me
 *
 * Returns the current authenticated user's profile.
 * req.user is populated by the JWT middleware.
 *
 * Requirements: 7.1
 */
async function me(req, res, next) {
  try {
    // req.user is the decoded JWT payload attached by authMiddleware
    return res.status(200).json(req.user);
  } catch (err) {
    next(err);
  }
}

module.exports = { signup, login, me };
