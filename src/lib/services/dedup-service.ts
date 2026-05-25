import { JobRepository, InsertJob, InsertJobSource } from '../repositories/job-repository';
import { CompanyRepository } from '../repositories/company-repository';
import { normalizeCompanyName, normalizeJobTitle } from '../engine/processing/normalization';

export class DeduplicationService {
  private jobRepo = new JobRepository();
  private companyRepo = new CompanyRepository();

  /**
   * Processes a scraped raw job, deduplicates it, and saves it to PostgreSQL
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
    const existingSource = await this.jobRepo.findSourceByUrl(rawJob.originalUrl);
    if (existingSource) {
      console.log(`[Dedup] Job source already exists: ${rawJob.originalUrl}`);
      return existingSource.jobId;
    }

    // 2. Normalize and resolve Company
    const normalizedCompany = normalizeCompanyName(rawJob.companyName);
    const company = await this.companyRepo.findOrCreate(normalizedCompany);

    // 3. Normalize Title
    const normalizedTitle = normalizeJobTitle(rawJob.title);

    // 4. Check for Existing Canonical Job by Title + Company
    const existingJob = await this.jobRepo.findByTitleAndCompany(normalizedTitle, company.id);

    let canonicalJobId: string;

    if (existingJob) {
      console.log(`[Dedup] Found existing canonical job for ${normalizedTitle} at ${company.name}`);
      canonicalJobId = existingJob.id;
    } else {
      console.log(`[Dedup] Creating new canonical job for ${normalizedTitle} at ${company.name}`);
      const newJob = await this.jobRepo.createJob({
        title: normalizedTitle,
        companyId: company.id,
        location: rawJob.location,
        isRemote: rawJob.isRemote,
      });
      canonicalJobId = newJob.id;
    }

    // 5. Always insert the new source tracking
    await this.jobRepo.addJobSource({
      jobId: canonicalJobId,
      platform: rawJob.platform,
      originalUrl: rawJob.originalUrl,
    });

    return canonicalJobId;
  }
}
