import { Queue } from 'bullmq';
import IORedis from 'ioredis';

export const VIDEO_QUEUE_NAME = 'video-processing';

let redisConnection = null;
let videoQueue = null;
let customQueueAdapter = null;

// Lazily create Redis connection only when queue is actually used
function getRedisConnection() {
  if (!redisConnection) {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    redisConnection = new IORedis(redisUrl, {
      maxRetriesPerRequest: null
    });
  }
  return redisConnection;
}

// Lazily create BullMQ queue instance
export function getVideoQueue() {
  if (customQueueAdapter) {
    return customQueueAdapter;
  }
  if (!videoQueue) {
    videoQueue = new Queue(VIDEO_QUEUE_NAME, {
      connection: getRedisConnection(),
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000
        },
        removeOnComplete: 100,
        removeOnFail: 200
      }
    });
  }
  return videoQueue;
}

// Allow tests to inject an in-memory/mocked queue adapter
export function setQueueAdapter(adapter) {
  customQueueAdapter = adapter;
}

// Enqueue a video processing job and return its BullMQ job ID
export async function enqueueVideoJob(payload) {
  const queue = getVideoQueue();
  const job = await queue.add('process-video', payload);
  return String(job.id);
}

// Best-effort removal of a queued job when a video is deleted
export async function removeVideoJob(jobId) {
  if (!jobId) return;
  const queue = getVideoQueue();
  const job = await queue.getJob(jobId);
  if (job) {
    await job.remove();
  }
}

// Gracefully close queue and Redis connection on shutdown
export async function closeVideoQueue() {
  if (videoQueue) {
    await videoQueue.close();
    videoQueue = null;
  }
  if (redisConnection) {
    await redisConnection.quit();
    redisConnection = null;
  }
}
<<<<<<< HEAD

=======
>>>>>>> 09d97b50a3f880920d26a49fc320d8d13f837278
