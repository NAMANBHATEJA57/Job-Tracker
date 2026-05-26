import { db } from '../db';
import { jobs, jobSources } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { normalizeCompanyName, normalizeJobTitle } from './normalization';

export class DeduplicationService {
  /**
   * Processes a scraped raw job, deduplicates it, and saves it to PostgreSQL.
   */
  async processScrapedJob(rawJob: {
    title: string;
    companyName: string;
    location: string;
    isRemote: boolean;
    originalUrl: string;
    platform: string;
  }) {
    // 1. Exact Match URL Check
    const existingSource = await db.query.jobSources.findFirst({
      where: eq(jobSources.originalUrl, rawJob.originalUrl)
    });
    if (existingSource) {
      console.log(`[Dedup] Job source already exists: ${rawJob.originalUrl}`);
      return { jobId: existingSource.jobId, isDuplicate: true };
    }

    // 2. Normalize and resolve Company
    const normalizedCompany = normalizeCompanyName(rawJob.companyName);

    // 3. Normalize Title
    const normalizedTitle = normalizeJobTitle(rawJob.title);

    // 4. Check for Existing Canonical Job by Title + Company
    const existingJob = await db.query.jobs.findFirst({
      where: and(
        eq(jobs.title, normalizedTitle),
        eq(jobs.companyName, normalizedCompany)
      )
    });

    let canonicalJobId: string;
    let isDuplicate = false;

    if (existingJob) {
      console.log(`[Dedup] Found existing canonical job for ${normalizedTitle} at ${normalizedCompany}`);
      canonicalJobId = existingJob.id;
      isDuplicate = true;
    } else {
      console.log(`[Dedup] Creating new canonical job for ${normalizedTitle} at ${normalizedCompany}`);
      const [newJob] = await db.insert(jobs).values({
        title: normalizedTitle,
        companyName: normalizedCompany,
        location: rawJob.location,
        isRemote: rawJob.isRemote,
      }).returning();
      canonicalJobId = newJob.id;
    }

    // 5. Always insert the new source tracking
    await db.insert(jobSources).values({
      jobId: canonicalJobId,
      platform: rawJob.platform,
      originalUrl: rawJob.originalUrl,
    });

    return { jobId: canonicalJobId, isDuplicate };
  }
}
