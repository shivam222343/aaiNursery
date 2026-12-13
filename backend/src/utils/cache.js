const { getCacheClient } = require('../db/redis');

async function getCache(key) {
  try {
    const client = getCacheClient();
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function setCache(key, value, ttlSeconds = 300) {
  try {
    const client = getCacheClient();
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // Ignore cache write errors
  }
}

async function deleteCache(key) {
  try {
    const client = getCacheClient();
    await client.del(key);
  } catch {
    // Ignore cache delete errors
  }
}

async function invalidatePattern(pattern) {
  try {
    const client = getCacheClient();
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
  } catch {
    // Ignore cache invalidation errors
  }
}

module.exports = {
  getCache,
  setCache,
  deleteCache,
  invalidatePattern,
};
