const pino = require('pino');

const resolveLogLevel = () => {
  if (process.env.LOG_LEVEL) return process.env.LOG_LEVEL;
  if (process.env.NODE_ENV === 'test') return 'silent';
  return process.env.NODE_ENV === 'production' ? 'info' : 'debug';
};

const logger = pino({
  level: resolveLogLevel(),
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'authorization',
      'password',
      'token',
      'otp',
      'rawInput',
      'formalText',
      'email',
      'phone',
      '*.password',
      '*.token',
      '*.otp',
      '*.rawInput',
      '*.formalText',
      '*.email',
      '*.phone',
    ],
    censor: '[REDACTED]',
  },
});

module.exports = { logger, resolveLogLevel };
