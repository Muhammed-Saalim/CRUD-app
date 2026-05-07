/**
 * Records Router
 *
 * All routes are protected by authMiddleware. Delegates to recordsController
 * for the actual business logic.
 *
 * Requirements: 9.1, 10.1, 11.1, 12.1
 */

const { Router } = require('express');
const authMiddleware = require('../middleware/auth');
const recordsController = require('../controllers/recordsController');

const router = Router();

// Apply authMiddleware to every route in this router
router.use(authMiddleware);

// GET /api/records → list all records for the authenticated user
router.get('/', recordsController.list);

// POST /api/records → create a new record for the authenticated user
router.post('/', recordsController.create);

// PUT /api/records/:id → update a record owned by the authenticated user
router.put('/:id', recordsController.update);

// DELETE /api/records/:id → delete a record owned by the authenticated user
router.delete('/:id', recordsController.delete);

module.exports = router;
