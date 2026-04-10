const logger = require('../config/logger');

async function retry(fn, options = {}) {
  const {
    retries = 3,
    baseDelay = 1000,
    maxDelay = 30000,
    factor = 2,
    onRetry = null,
    label = 'operation',
  } = options;

  let lastError;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;

      if (attempt >= retries) break;

      const delay = Math.min(baseDelay * Math.pow(factor, attempt), maxDelay);
      const jitter = delay * (0.5 + Math.random() * 0.5);

      logger.warn(`Retry ${attempt + 1}/${retries + 1} for ${label} in ${Math.round(jitter)}ms`, {
        error: error.message,
      });

      if (onRetry) onRetry(error, attempt + 1);

      await new Promise((resolve) => setTimeout(resolve, jitter));
    }
  }

  throw lastError;
}

module.exports = retry;
