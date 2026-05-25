import { Queue } from 'bullmq';
import { redisConnection } from './connection';

export const QUEUE_NAMES = {
  LISTINGS: 'scrape-listings',
  JOB_DETAIL: 'scrape-job-detail',
  PROCESS: 'process-job'
};

const defaultJobOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2000,
  },
  removeOnComplete: true,
  removeOnFail: false, // Keep failed jobs for inspection
};

export const listingsQueue = new Queue(QUEUE_NAMES.LISTINGS, {
  connection: redisConnection,
  defaultJobOptions,
});

export const jobDetailQueue = new Queue(QUEUE_NAMES.JOB_DETAIL, {
  connection: redisConnection,
  defaultJobOptions,
});

export const processQueue = new Queue(QUEUE_NAMES.PROCESS, {
  connection: redisConnection,
  defaultJobOptions,
});
