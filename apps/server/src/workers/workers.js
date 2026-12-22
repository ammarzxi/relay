
import { Worker } from 'bullmq';
import redis from '../config/redis.js';
import replayWebhook from '../services/replay.js';

const replayWorker = new Worker(
  'webhook-replays',
  async (job) => {
    const { token, requestId } = job.data;

    return await replayWebhook(token, requestId);
  },
  {
    connection: redis,
  }
);

replayWorker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

replayWorker.on('failed', (job, error) => {
  console.error(`Job ${job?.id} failed:`, error.message);
});

export default replayWorker;
