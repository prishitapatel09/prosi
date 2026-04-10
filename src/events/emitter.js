const EventEmitter = require('events');
const logger = require('../config/logger');

class AppEmitter extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(20);

    this.on('error', (err) => {
      logger.error('Event emitter error', { error: err.message, stack: err.stack });
    });
  }

  emitAsync(event, payload) {
    logger.info(`Event: ${event}`, { event, payload: this._summary(payload) });
    this.emit(event, payload);
  }

  _summary(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === 'object' && v._id) {
        out[k] = v._id.toString();
      } else if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        out[k] = v;
      }
    }
    return out;
  }
}

module.exports = new AppEmitter();
