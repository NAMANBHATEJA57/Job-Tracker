import type { Page } from 'playwright';
import { CanonicalJob, JobSource } from '../../types/job';

export interface FetchListingsParams {
  keywords: string[];
  location: string;
  limit?: number;
}

export abstract class BaseSourceAdapter {
  abstract platformName: string;

  /**
   * Navigates the target job board and extracts a list of job detail URLs
   */
  abstract fetchListings(page: Page, params: FetchListingsParams): Promise<string[]>;

  /**
   * Visits a specific job URL and parses the details into a standard format
   * Returns Partial<CanonicalJob> and the JobSource
   */
  abstract parseJobDetail(page: Page, url: string): Promise<{
    job: Partial<CanonicalJob>;
    source: JobSource;
  }>;
}
