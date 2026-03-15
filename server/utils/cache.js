const NodeCache = require('node-cache');
const config = require('../config');
const logger = require('./logger');

// Convert config.cacheDefaultTtl from milliseconds to seconds for NodeCache
const cache = new NodeCache({ stdTTL: config.cacheDefaultTtl / 1000, checkperiod: 60 });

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
