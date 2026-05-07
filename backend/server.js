// Load environment variables first, before any other initialization (Req 3.1)
require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRouter = require('./routes/auth');
const recordsRouter = require('./routes/records');

const app = express();

// Security headers middleware (Req 3.2)
app.use(helmet());

// CORS restricted to FRONTEND_URL (Req 3.3)
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);

// HTTP request logging (Req 3.4)
app.use(morgan('combined'));

// Parse JSON request bodies
app.use(express.json());

// Rate limiter: 20 requests per 15 minutes on /api/auth (Req 3.5)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

// Rate limiter: 200 requests per 15 minutes on /api/records (Req 3.6)
const recordsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

// Mount rate limiters before routers
app.use('/api/auth', authLimiter);
app.use('/api/records', recordsLimiter);

// Mount routers
app.use('/api/auth', authRouter);
app.use('/api/records', recordsRouter);

// Health check endpoint (Req 3.7)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Serve compiled React build in production (Req 3.8)
if (process.env.NODE_ENV === 'production') {
  const staticPath = path.join(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(staticPath));

  // Catch-all: serve React's index.html for any non-API route
  app.get('*', (req, res) => {
    res.sendFile(path.join(staticPath, 'index.html'));
  });
}

// Global error handler
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Start listening on PORT (Req 3.9)
const PORT = process.env.PORT;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});

module.exports = app;
