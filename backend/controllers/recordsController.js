/**
 * Records Controller
 *
 * Handles CRUD operations for user records.
 * All handlers assume req.user is populated by the JWT middleware.
 *
 * Requirements: 9.1, 9.2, 10.1, 11.1, 11.2, 12.1, 12.2
 */

const pool = require('../db/pool');

/**
 * Format a database record row into the API response shape.
 */
function formatRecord(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description || null,
    category: row.category || null,
    priority: row.priority || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * GET /api/records
 *
 * Fetches all records for the authenticated user ordered by created_at DESC.
 * Returns HTTP 200 with an array of records.
 *
 * Requirements: 10.1
 */
async function list(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT id, user_id, title, description, category, priority, created_at, updated_at
       FROM records
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    const records = result.rows.map(formatRecord);
    return res.status(200).json(records);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/records
 *
 * Validates that title is non-empty, inserts a new record associated with
 * the authenticated user, and returns the created record with HTTP 201.
 * Returns HTTP 400 if title is empty or missing.
 *
 * Requirements: 9.1, 9.2
 */
async function create(req, res, next) {
  try {
    const { title, description, category, priority } = req.body;

    // --- Input validation (Req 9.2) ---
    if (!title || title.trim().length === 0) {
      return res.status(400).json({ error: 'Title is required and cannot be empty' });
    }

    // --- Insert record (Req 9.1) ---
    const result = await pool.query(
      `INSERT INTO records (user_id, title, description, category, priority)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, title, description, category, priority, created_at, updated_at`,
      [req.user.id, title.trim(), description || null, category || null, priority || null]
    );

    const record = formatRecord(result.rows[0]);
    return res.status(201).json(record);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/records/:id
 *
 * Updates the record with the given ID if it belongs to the authenticated user.
 * Returns the updated record with HTTP 200, or HTTP 404 if the record is not found
 * or does not belong to the user.
 *
 * Requirements: 11.1, 11.2
 */
async function update(req, res, next) {
  try {
    const { id } = req.params;
    const { title, description, category, priority } = req.body;

    // --- Update record if owned by user (Req 11.1, 11.2) ---
    const result = await pool.query(
      `UPDATE records
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           category = COALESCE($3, category),
           priority = COALESCE($4, priority)
       WHERE id = $5 AND user_id = $6
       RETURNING id, user_id, title, description, category, priority, created_at, updated_at`,
      [
        title ? title.trim() : null,
        description !== undefined ? description : null,
        category !== undefined ? category : null,
        priority !== undefined ? priority : null,
        id,
        req.user.id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }

    const record = formatRecord(result.rows[0]);
    return res.status(200).json(record);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/records/:id
 *
 * Deletes the record with the given ID if it belongs to the authenticated user.
 * Returns { success: true } with HTTP 200, or HTTP 404 if the record is not found
 * or does not belong to the user.
 *
 * Requirements: 12.1, 12.2
 */
async function deleteRecord(req, res, next) {
  try {
    const { id } = req.params;

    // --- Delete record if owned by user (Req 12.1, 12.2) ---
    const result = await pool.query(
      `DELETE FROM records
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' });
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, delete: deleteRecord };
