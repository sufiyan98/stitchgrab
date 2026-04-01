import { Redis } from 'ioredis';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

// Mock Redis for testing without actual Redis server
class MockRedis {
  private data = new Map<string, string>();
  private lists = new Map<string, string[]>();

  async get(key: string): Promise<string | null> {
    return this.data.get(key) ?? null;
  }

  async set(key: string, value: string): Promise<void> {
    this.data.set(key, value);
  }

  async del(key: string): Promise<void> {
    this.data.delete(key);
  }

  async lpush(key: string, ...values: string[]): Promise<number> {
    const list = this.lists.get(key) ?? [];
    list.unshift(...values);
    this.lists.set(key, list);
    return list.length;
  }

  async brpop(key: string, timeout: number): Promise<[string, string] | null> {
    const list = this.lists.get(key);
    if (list && list.length > 0) {
      const value = list.pop()!;
      return [key, value];
    }
    return null;
  }

  async quit(): Promise<void> {
    // No-op for mock
  }

  on(event: string, callback: Function): void {
    // No-op
  }
}

export const redisConnection = config.MOCK_MODE
  ? (new MockRedis() as any)
  : new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: null,
      retryStrategy: (times: number) => {
        if (times > 3) {
          logger.error('Redis connection failed after 3 retries');
          return null;
        }
        return Math.min(times * 200, 2000);
      },
    });

if (!config.MOCK_MODE) {
  redisConnection.on('error', (err: Error) => {
    logger.error('Redis connection error:', err);
  });

  redisConnection.on('connect', () => {
    logger.info('Redis connected');
  });
}

export async function closeRedisConnection(): Promise<void> {
  if (!config.MOCK_MODE) {
    await redisConnection.quit();
    logger.info('Redis connection closed');
  }
}
