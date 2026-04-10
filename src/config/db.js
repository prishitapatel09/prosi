const mongoose = require('mongoose');
const config = require('./index');
const logger = require('./logger');
const retry = require('../utils/retry');

async function connectDB() {
  await retry(
    async () => {
      await mongoose.connect(config.mongodb.uri);
      logger.info('MongoDB connected successfully');
    },
    { retries: 5, baseDelay: 2000, label: 'MongoDB connection' }
  );

  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB connection error', { error: err.message });
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });
}

async function disconnectDB() {
  await mongoose.disconnect();
  logger.info('MongoDB disconnected gracefully');
}

module.exports = { connectDB, disconnectDB };
