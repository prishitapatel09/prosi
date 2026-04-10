const cron = require('node-cron');
const logger = require('../config/logger');
const cartRecoveryJob = require('./cartRecovery.job');

function startJobs() {
  // Cart recovery — every 15 minutes
  // This is the only job that truly needs polling: detect carts inactive for 1+ hour,
  // mark them abandoned, send escalating recovery notifications, and expire old carts.
  cron.schedule('*/15 * * * *', () => {
    logger.info('Running cart recovery job');
    cartRecoveryJob();
  });

  logger.info('Cron jobs scheduled (cart recovery only — other notifications are event-driven)');
}

module.exports = { startJobs };
