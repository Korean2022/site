import { Queue } from 'bullmq';
import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
export const redis = createClient({ url: redisUrl });
redis.connect().catch(console.error);

const connection = { host: '127.0.0.1', port: 6379 };
export const runQueue = new Queue('run-jobs', { connection });
