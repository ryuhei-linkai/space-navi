import Redis from 'ioredis';

let redis: Redis | null = null;
let bullMQRedis: Redis | null = null;

export function getRedis(): Redis {
  if (redis) {
    return redis;
  }

  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  
  redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
  });

  redis.on('error', (err) => {
    console.error('Redis connection error:', err);
  });

  redis.on('connect', () => {
    console.log('Redis connected successfully');
  });

  return redis;
}

// BullMQ専用のRedis接続（maxRetriesPerRequestをnullにする必要がある）
export function getBullMQRedis(): Redis {
  if (bullMQRedis) {
    return bullMQRedis;
  }

  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  
  bullMQRedis = new Redis(redisUrl, {
    maxRetriesPerRequest: null, // BullMQはnullが必須
    retryStrategy(times) {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
  });

  bullMQRedis.on('error', (err) => {
    console.error('BullMQ Redis connection error:', err);
  });

  bullMQRedis.on('connect', () => {
    console.log('BullMQ Redis connected successfully');
  });

  return bullMQRedis;
}

export async function closeRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
  }
}

