const validateEnv = (env = process.env) => {
  const errors = [];

  if (!env.JWT_SECRET || String(env.JWT_SECRET).trim() === '') {
    errors.push('JWT_SECRET is required');
  }

  if (env.PORT !== undefined && env.PORT !== '') {
    const port = Number(env.PORT);
    if (!Number.isInteger(port) || port <= 0 || port > 65535) {
      errors.push('PORT must be a valid TCP port (1-65535)');
    }
  }

  for (const numericVar of ['AI_TIMEOUT_MS', 'GEOCODE_TIMEOUT_MS', 'IDEMPOTENCY_STALE_MS']) {
    if (env[numericVar] !== undefined && env[numericVar] !== '') {
      const val = Number(env[numericVar]);
      if (!Number.isFinite(val) || val <= 0) {
        errors.push(`${numericVar} must be a positive number`);
      }
    }
  }

  const isTest = env.NODE_ENV === 'test';
  const isMockAi = env.MOCK_AI_PROVIDERS === 'true';
  if (!isTest && !isMockAi && (!env.OPENROUTER_API_KEY || String(env.OPENROUTER_API_KEY).trim() === '')) {
    errors.push('OPENROUTER_API_KEY is required unless MOCK_AI_PROVIDERS=true');
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed: ${errors.join('; ')}`);
  }

  return {
    port: Number(env.PORT) || 5000,
    mongoUri: env.MONGODB_URI || 'mongodb://localhost:27017/lekhsahayak',
    mockAiProviders: isMockAi,
    logLevel: env.LOG_LEVEL || (env.NODE_ENV === 'production' ? 'info' : 'debug'),
  };
};

module.exports = { validateEnv };
