const crypto = require('crypto');
const { logger } = require('../utils/logger');

const requestLogger = (req, res, next) => {
  const incomingId = req.get('X-Request-Id');
  const requestId = incomingId && incomingId.trim() ? incomingId.trim().slice(0, 128) : crypto.randomUUID();
  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startNs = process.hrtime.bigint();
  const cleanPath = (req.originalUrl || req.url || '').split('?')[0];

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const entry = {
      requestId,
      method: req.method,
      path: cleanPath,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      timestamp: new Date().toISOString(),
    };

    if (res.statusCode >= 500) {
      logger.error(entry, 'HTTP request failed');
    } else if (res.statusCode >= 400) {
      logger.warn(entry, 'HTTP request client error');
    } else {
      logger.info(entry, 'HTTP request completed');
    }
  });

  next();
};

module.exports = { requestLogger };
