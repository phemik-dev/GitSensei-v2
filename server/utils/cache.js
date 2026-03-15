const NodeCache = require('node-cache');
const logger = require('./logger');

// Default TTL: 5 minutes (300 seconds)
const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

module.exports = {
  get(key) {
    return cache.get(key);
  },

  set(key, value, ttl) {
    cache.set(key, value, ttl);
  },

  del(key) {
    cache.del(key);
  },

  invalidatePattern(pattern) {
    const keys = cache.keys().filter((k) => k.includes(pattern));
    keys.forEach((k) => cache.del(k));
    if (keys.length) {
      logger.debug({ pattern, count: keys.length }, 'Cache invalidated');
    }
    return keys.length;
  },

  clear() {
    cache.flushAll();
    return cache.getStats();
  },

  stats() {
    return cache.getStats();
  },
};
