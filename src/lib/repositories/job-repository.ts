import { db } from '../db';
import { jobs, jobSources } from '../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import type { InferInsertModel } from 'drizzle-orm';

export type InsertJob = InferInsertModel<typeof jobs>;
export type InsertJobSource = InferInsertModel<typeof jobSources>;

export class JobRepository {
  /**
   * Finds a job by its exact title and companyId
   */
  async findByTitleAndCompany(title: string, companyId: string) {
    return await db.query.jobs.findFirst({
      where: and(
        eq(jobs.title, title),
        eq(jobs.companyId, companyId)
      )
    });
  }

  /**
   * Finds a job source by its original apply url
   */
  async findSourceByUrl(url: string) {
    return await db.query.jobSources.findFirst({
      where: eq(jobSources.originalUrl, url)
    });
  }

  /**
   * Inserts a new canonical job
   */
  async createJob(data: InsertJob) {
    const [inserted] = await db.insert(jobs).values(data).returning();
    return inserted;
  }

  /**
   * Inserts a new job source linked to a canonical job
   */
  async addJobSource(data: InsertJobSource) {
    const [inserted] = await db.insert(jobSources).values(data).returning();
    return inserted;
  }
}
