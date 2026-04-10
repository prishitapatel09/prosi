const crypto = require('crypto');

function requestId(req, _res, next) {
  req.id = req.headers['x-request-id'] || crypto.randomUUID();
  next();
}

module.exports = requestId;
