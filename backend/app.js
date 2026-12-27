const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const helmet = require('helmet');
const multer = require('multer');
const mongoose = require('mongoose');

// Import Routes
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');
const departmentRoutes = require('./routes/departments');
const analyticsRoutes = require('./routes/analytics');
const reportRoutes = require('./routes/reports');
const chatRoutes = require('./routes/chat');

// Import Middleware & Logging
const { generalLimiter } = require('./middleware/rateLimiter');
const { requestLogger } = require('./middleware/requestLogger');
const { logger } = require('./utils/logger');

const createApp = () => {
  const app = express();
  const server = http.createServer(app);

  // CORS Config
  const allowedOrigins = [
    'http://localhost:5173',
    'https://lekh-sahayak.vercel.app'
  ];
  if (process.env.FRONTEND_URL) {
    const cleanUrl = process.env.FRONTEND_URL.replace(/\/$/, '');
    if (!allowedOrigins.includes(cleanUrl)) {
      allowedOrigins.push(cleanUrl);
    }
  }

  const io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const cleanOrigin = origin.replace(/\/$/, '');
        if (allowedOrigins.includes(cleanOrigin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      methods: ['GET', 'POST', 'PUT']
    }
  });

  // Middleware
  app.use(requestLogger);
  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(cleanOrigin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  }));
  app.use(express.json());

  // Operational Health & Readiness Probes (before rate limiter so probes never throttle)
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? 'ready' : 'not_ready',
      db: dbReady ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.use(generalLimiter); // Apply rate limiter to API routes

  // Static folder for file uploads (disallow dotfiles and directory listings)
  app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { dotfiles: 'deny', index: false }));

  // OpenAPI spec & self-contained API reference view
  const openApiPath = path.join(__dirname, 'docs', 'openapi.json');
  app.get('/api/openapi.json', (req, res) => {
    const spec = JSON.parse(fs.readFileSync(openApiPath, 'utf8'));
    res.json(spec);
  });

  app.get('/api/docs', (req, res) => {
    const spec = JSON.parse(fs.readFileSync(openApiPath, 'utf8'));
    const rows = Object.entries(spec.paths).flatMap(([route, methods]) =>
      Object.entries(methods).map(([method, op]) => {
        const codes = Object.keys(op.responses || {}).join(', ');
        return `<tr><td><code>${method.toUpperCase()}</code></td><td><code>${route}</code></td><td>${op.summary || ''}</td><td>${codes}</td></tr>`;
      })
    ).join('');
    res.type('html').send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${spec.info.title} Docs</title>
<style>body{font-family:system-ui,sans-serif;max-width:960px;margin:2rem auto;padding:0 1rem;background:#0f172a;color:#e2e8f0}
table{width:100%;border-collapse:collapse;margin-top:1rem}th,td{border:1px solid #334155;padding:0.6rem;text-align:left}
th{background:#1e293b}code{background:#1e293b;padding:0.15rem 0.35rem;border-radius:4px;color:#38bdf8}a{color:#a78bfa}</style>
</head>
<body>
<h1>${spec.info.title} (${spec.info.version})</h1>
<p>${spec.info.description}</p>
<p>Machine-readable OpenAPI 3.0.3 JSON: <a href="/api/openapi.json">/api/openapi.json</a></p>
<table><thead><tr><th>Method</th><th>Path</th><th>Summary</th><th>Responses</th></tr></thead><tbody>${rows}</tbody></table>
</body></html>`);
  });

  // Make io accessible in routes via req.app.get('io')
  app.set('io', io);

  // Mount Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/chat', chatRoutes);

  // General API Routes (includes complaint submission, feedback, resolution)
  app.use('/api', apiRoutes);

  // Unknown API routes
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found', requestId: req.id });
  });

  // Centralized error handler for Multer, validation, JSON parse, CORS, and unexpected errors
  app.use((err, req, res, next) => {
    if (res.headersSent) {
      return next(err);
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File too large. Maximum size is 5MB.', requestId: req.id });
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({ error: 'Too many files. Maximum 5 files allowed.', requestId: req.id });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}`, requestId: req.id });
    }
    if (err && err.message && err.message.includes('Only image files')) {
      return res.status(400).json({ error: err.message, requestId: req.id });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.', requestId: req.id });
    }
    if (err && err.message === 'Not allowed by CORS') {
      return res.status(403).json({ error: 'Origin not allowed by CORS.', requestId: req.id });
    }
    if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
      return res.status(400).json({ error: err.name === 'CastError' ? 'Invalid identifier format.' : err.message, requestId: req.id });
    }
    if (err && err.isProviderError) {
      return res.status(503).json({ error: 'External service temporarily unavailable.', requestId: req.id });
    }

    const status = Number.isInteger(err?.statusCode) ? err.statusCode : Number.isInteger(err?.status) ? err.status : 500;
    if (status >= 500) {
      logger.error({ requestId: req.id, errName: err?.name, errMessage: err?.message }, 'Unhandled server error');
      return res.status(500).json({ error: 'Internal server error', requestId: req.id });
    }
    return res.status(status).json({ error: err?.message || 'Request failed', requestId: req.id });
  });

  // Socket.io Real-time connection
  io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Citizen can join a "room" specific to their tracking ID to get private updates
    socket.on('join_tracking_room', (trackingId) => {
      if (typeof trackingId !== 'string' || !/^SS-[A-Z0-9]{4,16}$/i.test(trackingId.trim())) {
        return;
      }
      const cleanId = trackingId.trim().toUpperCase();
      socket.join(cleanId);
      console.log(`Socket ${socket.id} joined tracking room: ${cleanId}`);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  return { app, server, io };
};

module.exports = { createApp };
