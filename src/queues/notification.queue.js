const { Queue, Worker } = require('bullmq');
const { getRedisConnection } = require('./connection');
const logger = require('../config/logger');

const QUEUE_NAME = 'push-notifications';

let queue = null;
let worker = null;

function getNotificationQueue() {
  if (queue) return queue;
  queue = new Queue(QUEUE_NAME, { connection: getRedisConnection() });
  return queue;
}

function startNotificationWorker(processFn) {
  if (worker) return worker;

  worker = new Worker(QUEUE_NAME, processFn, {
    connection: getRedisConnection(),
    concurrency: 5,
    limiter: { max: 50, duration: 1000 },
  });

  worker.on('completed', (job) => {
    logger.info('Push job completed', { jobId: job.id, notificationId: job.data.notificationId });
  });

  worker.on('failed', (job, err) => {
    logger.error('Push job failed', {
      jobId: job?.id,
      notificationId: job?.data?.notificationId,
      error: err.message,
    });
  });

  return worker;
}

async function closeNotificationQueue() {
  if (worker) await worker.close();
  if (queue) await queue.close();
  worker = null;
  queue = null;
}

module.exports = { getNotificationQueue, startNotificationWorker, closeNotificationQueue };
