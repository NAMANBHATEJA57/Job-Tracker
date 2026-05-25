import { chromium, BrowserContext } from "playwright";
import * as fastq from "fastq";
import type { queueAsPromised } from "fastq";
import { IScraperStrategy, RawScrapedJob } from "./types";
import { LinkedInScraper } from "./boards/linkedin";
import { DeduplicationService } from "@/lib/services/dedup-service";
import { MatchingService } from "@/lib/services/matching-service";
import { db } from "@/lib/db";
import { scrapeSessions } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";

type ScrapeTask = {
  url: string;
  strategy: IScraperStrategy;
  scrapeSessionId?: string;
  resumeProfileId?: string;
};

export class ScraperManager {
  private context: BrowserContext | null = null;
  private dedupService = new DeduplicationService();
  private matchingService = new MatchingService();
  private q: queueAsPromised<ScrapeTask, void>;
  private static instance: ScraperManager;

  private constructor() {
    // Create an in-memory queue with concurrency of 1 to avoid IP bans
    this.q = fastq.promise(this.worker.bind(this), 1);
  }

  public static getInstance(): ScraperManager {
    if (!ScraperManager.instance) {
      ScraperManager.instance = new ScraperManager();
    }
    return ScraperManager.instance;
  }

  async init() {
    const browser = await chromium.launch({ headless: false }); // Visible for MVP debugging
    this.context = await browser.newContext();
  }

  private async worker(task: ScrapeTask): Promise<void> {
    if (!this.context) throw new Error("Scraper not initialized");
    const page = await this.context.newPage();
    
    try {
      console.log(`Scraping ${task.url} with ${task.strategy.boardName}...`);
      const rawJobs = await task.strategy.extractJobs(page, task.url);
      
      if (task.scrapeSessionId) {
        await db.update(scrapeSessions)
          .set({ jobsDiscovered: sql`${scrapeSessions.jobsDiscovered} + ${rawJobs.length}` })
          .where(eq(scrapeSessions.id, task.scrapeSessionId));
      }

      for (const rawJob of rawJobs) {
        try {
          const payload = {
            ...rawJob,
            isRemote: rawJob.isRemote ?? false
          };
          const canonicalJobId = await this.dedupService.processScrapedJob(payload);
          console.log(`Successfully saved/deduped job: ${rawJob.title}. Canonical ID: ${canonicalJobId}`);

          // Match job if profile provided
          if (task.scrapeSessionId && task.resumeProfileId) {
            try {
              await this.matchingService.analyzeJobMatch(canonicalJobId, task.resumeProfileId);
              
              await db.update(scrapeSessions)
                .set({ jobsMatched: sql`${scrapeSessions.jobsMatched} + 1` })
                .where(eq(scrapeSessions.id, task.scrapeSessionId));
            } catch (matchError) {
              console.error(`Error matching job ${canonicalJobId}:`, matchError);
            }
          }
        } catch (err) {
          console.error(`Error saving job ${rawJob.title}:`, err);
        }
      }
      
      if (task.scrapeSessionId) {
        await db.update(scrapeSessions).set({ status: 'COMPLETED' }).where(eq(scrapeSessions.id, task.scrapeSessionId));
      }
    } catch (error) {
      console.error(`Error scraping ${task.url}:`, error);
      if (task.scrapeSessionId) {
        await db.update(scrapeSessions)
          .set({ status: 'FAILED', failedSources: sql`${scrapeSessions.failedSources} + 1` })
          .where(eq(scrapeSessions.id, task.scrapeSessionId));
      }
    } finally {
      await page.close();
    }
  }

  public enqueueJobSearch(url: string, platform: 'linkedin', scrapeSessionId?: string, resumeProfileId?: string) {
    let strategy: IScraperStrategy;
    if (platform === 'linkedin') strategy = new LinkedInScraper();
    else throw new Error(`Platform not supported.`);

    this.q.push({ url, strategy, scrapeSessionId, resumeProfileId });
  }
}
