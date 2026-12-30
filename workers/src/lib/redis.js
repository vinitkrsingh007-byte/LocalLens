import Redis from 'ioredis';
import { config } from '../config.js';

let redisClient = null;
let redisReady = false;

export function getRedisClient() {
  if (!config.redis.url) return null;
  if (redisClient) return redisClient;

  redisClient = new Redis(config.redis.url, {
    maxRetriesPerRequest: 2,
    enableOfflineQueue: false,
    lazyConnect: false,
    retryStrategy(times) {
      return Math.min(times * 500, 10000);
    },
  });

  redisClient.on('ready', () => {
    redisReady = true;
    console.log('[redis] Connected');
  });

  redisClient.on('error', (err) => {
    redisReady = false;
    console.warn('[redis] Unavailable (degrading gracefully):', err?.message || err);
  });

  redisClient.on('close', () => {
    redisReady = false;
  });

  return redisClient;
}

export function isRedisReady() {
  return Boolean(redisClient && redisReady);
}

export async function cacheGetJson(key) {
  const client = getRedisClient();
  if (!client || !redisReady) return null;
  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function cacheSetJson(key, value, ttlSeconds = config.redis.searchCacheTtlSec) {
  const client = getRedisClient();
  if (!client || !redisReady) return false;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch {
    return false;
  }
}

/**
 * Increments a version key to invalidate all cached RAG / nearby queries in O(1)
 * without running expensive KEYS or SCAN commands in production.
 */
export async function bumpCacheVersion(namespace = 'catalog') {
  const client = getRedisClient();
  if (!client || !redisReady) return null;
  try {
    return await client.incr(`ll:ver:${namespace}`);
  } catch {
    return null;
  }
}

export async function getCacheVersion(namespace = 'catalog') {
  const client = getRedisClient();
  if (!client || !redisReady) return '0';
  try {
    return (await client.get(`ll:ver:${namespace}`)) || '0';
  } catch {
    return '0';
  }
}

/**
 * Fixed-window rate limiter backed by Redis (fails open if Redis is down).
 */
export async function checkRateLimit({
  bucket,
  identifier,
  limit = config.redis.rateLimitMaxRequests,
  windowSec = config.redis.rateLimitWindowSec,
}) {
  const client = getRedisClient();
  if (!client || !redisReady) {
    return { allowed: true, remaining: limit };
  }
  const key = `ll:rl:${bucket}:${identifier}`;
  try {
    const count = await client.incr(key);
    if (count === 1) {
      await client.expire(key, windowSec);
    }
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
    };
  } catch {
    return { allowed: true, remaining: limit };
  }
}

export async function disconnectRedis() {
  if (!redisClient) return;
  try {
    await redisClient.quit();
  } catch {
    redisClient.disconnect();
  } finally {
    redisClient = null;
    redisReady = false;
  }
}
