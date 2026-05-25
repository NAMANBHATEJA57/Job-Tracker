import { Page } from "playwright";

export interface RawScrapedJob {
  title: string;
  companyName: string;
  location: string;
  isRemote?: boolean;
  originalUrl: string;
  platform: string;
}

export interface IScraperStrategy {
  boardName: string;
  extractJobs(page: Page, url: string): Promise<RawScrapedJob[]>;
}
