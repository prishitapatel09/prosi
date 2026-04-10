const config = require('./config');
const logger = require('./config/logger');
const { connectDB, disconnectDB } = require('./config/db');
const { initializeFirebase } = require('./config/firebase');
const { registerListeners } = require('./events');
const app = require('./app');
const { startJobs } = require('./jobs');
const { getNotificationQueue, startNotificationWorker, closeNotificationQueue } = require('./queues/notification.queue');
const { closeRedis } = require('./queues/connection');
const processPushJob = require('./queues/push.processor');
const notificationService = require('./services/notification.service');

async function start() {
  try {
    await connectDB();
    initializeFirebase();
    registerListeners();

    if (config.env !== 'test') {
      startJobs();
    }

    try {
      const queue = getNotificationQueue();
      notificationService.setQueue(queue);
      startNotificationWorker(processPushJob);
      logger.info('BullMQ push notification worker started');
    } catch (err) {
      logger.warn('Redis unavailable — push notifications will be sent inline', { error: err.message });
    }

    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} [${config.env}]`);
    });

    const shutdown = async (signal) => {
      logger.info(`${signal} received — shutting down gracefully`);
      server.close(async () => {
        await closeNotificationQueue();
        await closeRedis();
        await disconnectDB();
        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    process.on('unhandledRejection', (err) => {
      logger.error('Unhandled rejection', { error: err.message, stack: err.stack });
    });
  } catch (error) {
    logger.error('Failed to start server', { error: error.message, stack: error.stack });
    process.exit(1);
  }
}

start();

module.exports = app;
