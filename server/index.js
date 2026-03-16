const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const config = require('./config');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const { NotFoundError } = require('./utils/errors');

const app = express();

// ── Security & parsing middleware ──────────────────────
app.use(helmet());
app.use(
  cors({
    origin: config.cors.origin,
    credentials: true,
  }),
);
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Rate limiting ─────────────────────────────────────
const { apiLimiter, authLimiter } = require('./middleware/rateLimiter');
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ── CSRF protection ──────────────────────────────────
const { csrfProtection } = require('./middleware/csrf');
app.use('/api', csrfProtection);

// ── Landing page ─────────────────────────────────────
app.get('/', (_req, res) => {
  res.json({
    name: 'GitSensei v2',
    version: process.env.npm_package_version || '1.0.0',
    description: 'Enterprise code quality platform — assess, coach, improve',
    documentation: {
      health: '/api/health',
      belts: '/api/quality/belts',
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      sync_repos: 'POST /api/repos/sync',
      assess: 'POST /api/repos/:id/assess',
      quality: 'GET /api/repos/:id/quality',
      coach: 'GET /api/repos/:id/coach',
      dashboard: 'GET /api/dashboard',
    },
    belt_system: {
      black: '80%+ (Master)',
      brown: '60-79% (Expert)',
      green: '40-59% (Practitioner)',
      yellow: '20-39% (Apprentice)',
      white: '0-19% (Beginner)',
    },
  });
});

// ── Health check ───────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '0.0.1',
    environment: config.nodeEnv,
  });
});

// ── API routes ────────────────────────────────────────
const authRoutes = require('./routes/auth');
const repoRoutes = require('./routes/repos');
const qualityRoutes = require('./routes/quality');
const { authenticate } = require('./middleware/auth');
const cache = require('./utils/cache');

const projectRoutes = require('./routes/projects');
const activityRoutes = require('./routes/activity');
const dashboardRoutes = require('./routes/dashboard');

app.use('/api/auth', authRoutes);
app.use('/api/repos', repoRoutes);
app.use('/api/quality', qualityRoutes);
app.use('/api', qualityRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/dashboard', dashboardRoutes);

// ── Cache management ─────────────────────────────────
app.post('/api/cache/clear', authenticate, (_req, res) => {
  const stats = cache.clear();
  res.json({ message: 'Cache cleared', stats });
});

// ── Frontend static files ────────────────────────────────
app.use('/app', express.static(path.join(__dirname, '..', 'client')));

// SPA fallback — serve index.html for all /app sub-routes
app.get('/app/{*splat}', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});

// ── 404 handler for unmatched routes ───────────────────
app.use((_req, _res, next) => {
  next(new NotFoundError('Route'));
});

// ── Global error handler ───────────────────────────────
app.use(errorHandler);

// ── Start server (only when not imported for testing) ──
if (require.main === module) {
  const server = app.listen(config.port, () => {
    logger.info({ port: config.port, env: config.nodeEnv }, 'GitSensei server started');
  });

  // Graceful shutdown
  const shutdown = (signal) => {
    logger.info({ signal }, 'Received shutdown signal');
    server.close(() => {
      logger.info('Server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = app;
