import { Worker, Job } from 'bullmq';
import { QUEUE_NAMES } from './queues';
import { redisConnection } from './connection';
import { DeduplicationService } from '../../services/dedup-service';

export function startWorkers() {
  console.log('Starting BullMQ workers...');

  const dedupService = new DeduplicationService();

  // 1. Listings Worker
  const listingsWorker = new Worker(
    QUEUE_NAMES.LISTINGS,
    async (job: Job) => {
      console.log(`Processing Listings Job: ${job.id}`);
      // TODO: Instantiate correct adapter, call adapter.fetchListings()
      // Enqueue results to JOB_DETAIL queue
    },
    { connection: redisConnection, concurrency: 1 }
  );

  // 2. Job Detail Worker
  const jobDetailWorker = new Worker(
    QUEUE_NAMES.JOB_DETAIL,
    async (job: Job) => {
      console.log(`Processing Job Detail Job: ${job.id}`);
      // TODO: Acquire Playwright instance from pool
      // Call adapter.parseJobDetail()
      // Enqueue to PROCESS queue
    },
    { connection: redisConnection, concurrency: 3 }
  );

  // 3. Process & Deduplication Worker (Writes to Postgres)
  const processWorker = new Worker(
    QUEUE_NAMES.PROCESS,
    async (job: Job) => {
      console.log(`Processing Job for Dedup: ${job.id}`);
      const rawJob = job.data;
      
      try {
        const canonicalJobId = await dedupService.processScrapedJob({
          title: rawJob.title,
          companyName: rawJob.companyName,
          location: rawJob.location,
          isRemote: rawJob.isRemote || false,
          originalUrl: rawJob.originalUrl,
          platform: rawJob.platform,
        });
        
        console.log(`Successfully saved/deduped job. Canonical ID: ${canonicalJobId}`);
      } catch (err) {
        console.error(`Failed to process job ${job.id}`, err);
        throw err;
      }
    },
    { connection: redisConnection, concurrency: 5 }
  );

  return { listingsWorker, jobDetailWorker, processWorker };
}
