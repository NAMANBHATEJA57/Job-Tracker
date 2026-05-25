import Redis from 'ioredis';

// Shared Redis connection for BullMQ
export const redisConnection = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
  maxRetriesPerRequest: null,
});

// If using hosted Redis, you might want to add connection event listeners here
redisConnection.on('error', (err) => {
  console.error('Redis connection error:', err);
});
