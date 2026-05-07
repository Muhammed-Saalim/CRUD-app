const jwt = require('jsonwebtoken');

/**
 * JWT Authentication Middleware
 *
 * Extracts the Bearer token from the Authorization header, verifies it,
 * and attaches the decoded payload to req.user. Returns HTTP 401 on
 * missing, invalid, or expired tokens.
 *
 * Requirements: 8.1, 8.2
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization header missing or malformed' });
  }

  const token = authHeader.slice(7); // Remove "Bearer " prefix

  if (!token) {
    return res.status(401).json({ error: 'Token is missing' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token has expired' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    // Unexpected JWT error
    return res.status(401).json({ error: 'Token verification failed' });
  }
}

module.exports = authMiddleware;
