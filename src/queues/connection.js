const IORedis = require('ioredis');
const config = require('../config');
const logger = require('../config/logger');

let connection = null;

function getRedisConnection() {
  if (connection) return connection;

  connection = new IORedis({
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });

  connection.on('error', (err) => {
    logger.error('Redis connection error', { error: err.message });
  });

  connection.on('connect', () => {
    logger.info('Redis connected');
  });

  return connection;
}

async function closeRedis() {
  if (connection) {
    await connection.quit();
    connection = null;
  }
}

module.exports = { getRedisConnection, closeRedis };
