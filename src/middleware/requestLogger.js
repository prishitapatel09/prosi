const morgan = require('morgan');
const logger = require('../config/logger');

const stream = {
  write: (message) => logger.http(message.trim()),
};

const requestLogger = morgan('short', {
  stream,
  skip: (req) => req.url === '/api/v1/health',
});

module.exports = requestLogger;
