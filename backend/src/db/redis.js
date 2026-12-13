const Redis = require('ioredis');
const config = require('../config/env');

class MemoryCacheFallback {
  constructor() {
    this.store = new Map();
  }

  async get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key, value, mode, ttlSeconds) {
    const expiresAt = mode === 'EX' && ttlSeconds ? Date.now() + ttlSeconds * 1000 : null;
    this.store.set(key, { value, expiresAt });
    return 'OK';
  }

  async del(...keys) {
    let count = 0;
    for (const k of keys) {
      if (this.store.delete(k)) count += 1;
    }
    return count;
  }

  async keys(pattern) {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    return Array.from(this.store.keys()).filter((k) => regex.test(k));
  }
}

let redisClient = null;
let redisReady = false;
const fallbackCache = new MemoryCacheFallback();

function initRedis() {
  if (!config.redisUrl) {
    console.log('[Redis] REDIS_URL not set; using in-memory cache fallback.');
    return null;
  }

  try {
    const isTls = config.redisUrl.startsWith('rediss://');
    let lastErrorMessage = '';

    redisClient = new Redis(config.redisUrl, {
      maxRetriesPerRequest: 2,
      connectTimeout: 5000,
      ...(isTls && { tls: { rejectUnauthorized: false } }),
      retryStrategy(times) {
        if (times > 3) {
          console.warn('[Redis] Connection failed repeatedly; switching to in-memory cache fallback.');
          return null;
        }
        return Math.min(times * 300, 1500);
      },
      lazyConnect: true,
    });

    redisClient.on('ready', () => {
      redisReady = true;
      console.log('[Redis] Connected successfully');
    });

    redisClient.on('error', (err) => {
      lastErrorMessage = err.message;
      if (redisReady) {
        console.warn('[Redis] Runtime error:', err.message);
      }
      redisReady = false;
    });

    redisClient.on('close', () => {
      redisReady = false;
    });

    redisClient.connect().catch((err) => {
      const reason = lastErrorMessage || err.message;
      console.warn('[Redis] Could not connect on startup, using fallback:', reason);
      redisReady = false;
    });

    return redisClient;
  } catch (error) {
    console.warn('[Redis] Init error, using fallback:', error.message);
    return null;
  }
}

function getCacheClient() {
  return redisReady && redisClient ? redisClient : fallbackCache;
}

function getRedisStatus() {
  return {
    connected: redisReady,
    mode: redisReady ? 'redis' : 'memory-fallback',
  };
}

module.exports = {
  initRedis,
  getCacheClient,
  getRedisStatus,
};
