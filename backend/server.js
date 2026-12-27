require('dotenv').config();
const mongoose = require('mongoose');

const { validateEnv } = require('./config/env');
const { logger } = require('./utils/logger');
const { setupScheduler } = require('./agents/scheduler');
const { createApp } = require('./app');

const config = validateEnv();
const { app, server, io } = createApp();

let schedulerTask = null;
let isShuttingDown = false;

// Database Connection
mongoose.connect(config.mongoUri)
  .then(() => {
    logger.info({ mockAiProviders: config.mockAiProviders }, 'Connected to MongoDB');
    schedulerTask = setupScheduler();
  })
  .catch((err) => {
    logger.error({ errMessage: err.message }, 'MongoDB connection error');
  });

server.listen(config.port, () => {
  logger.info({ port: config.port }, 'Server running');
});

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info({ signal }, 'Graceful shutdown initiated');

  const forceTimer = setTimeout(() => {
    logger.error('Forced exit after shutdown timeout');
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  try {
    if (schedulerTask && typeof schedulerTask.stop === 'function') {
      schedulerTask.stop();
    }
    await new Promise((resolve) => io.close(() => resolve()));
    await new Promise((resolve) => server.close(() => resolve()));
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close(false);
    }
    logger.info('Graceful shutdown complete');
    process.exit(0);
  } catch (err) {
    logger.error({ errMessage: err.message }, 'Error during shutdown');
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

module.exports = { app, server, io, shutdown };
