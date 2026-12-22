import { Queue } from 'bullmq';
import redis from '../config/redis.js';

const replayQueue = new Queue('webhook-replays', {
    connection: redis,
});

export default replayQueue;