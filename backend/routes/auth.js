/**
 * Auth Router
 *
 * Wires up authentication endpoints to their controller handlers.
 * The /me route is protected by JWT middleware.
 *
 * Requirements: 4.1, 5.1, 7.1
 */

const { Router } = require('express');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');

const router = Router();

// POST /api/auth/signup — create a new account
router.post('/signup', authController.signup);

// POST /api/auth/login — authenticate and receive a JWT
router.post('/login', authController.login);

// GET /api/auth/me — return the current authenticated user's profile
router.get('/me', authMiddleware, authController.me);

module.exports = router;
