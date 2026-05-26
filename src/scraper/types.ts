import { Page } from "playwright";

export interface RawScrapedJob {
  title: string;
  companyName: string;
  location: string;
  isRemote?: boolean;
  originalUrl: string;
  platform: string;
  applyUrl?: string;
  atsUrl?: string;
  recruiterUrl?: string;
  companyUrl?: string;
  careersPageUrl?: string;
  postedDate?: Date;
  sourceJobId?: string;
  atsProvider?: string;
  recruiterLinks?: { name?: string; url?: string }[];
}

export interface IScraperStrategy {
  boardName: string;
  extractJobs(page: Page, url: string): Promise<RawScrapedJob[]>;
}
