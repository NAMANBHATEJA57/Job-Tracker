import { chromium, Browser, BrowserContext } from "playwright";
import * as fastq from "fastq";
import type { queueAsPromised } from "fastq";
import { IScraperStrategy, RawScrapedJob } from "./types";
import { LinkedInScraper } from "./boards/linkedin";
import { GreenhouseScraper } from "./boards/greenhouse";
import { LeverScraper } from "./boards/lever";
import { WorkableScraper } from "./boards/workable";
import { WellfoundScraper } from "./boards/wellfound";
import { RemoteOKScraper } from "./boards/remoteok";
import { WeWorkRemotelyScraper } from "./boards/weworkremotely";
import { YCJobsScraper } from "./boards/ycjobs";
import { MyCareersFutureScraper } from "./boards/mycareersfuture";
import { JobStreetSGScraper } from "./boards/jobstreet_sg";
import { BerlinStartupJobsScraper } from "./boards/berlinstartupjobs";
import { FilterService } from "@/lib/services/filter-service";
import { db } from "@/lib/db";
import { scrapeSessions, scrapeLogs, sourceStatus, scrapeResults } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";

type ScrapeTask = {
  url: string;
  strategy: IScraperStrategy;
  scrapeSessionId?: string;
  presetConfig?: any;
};

async function writeLog(
  sessionId: string,
  level: "info" | "warning" | "error",
  message: string,
  source?: string
) {
  try {
    await db.insert(scrapeLogs).values({ sessionId, level, message, source });
  } catch (_) {
    // Never let logging failures break the scraper
  }
}

async function upsertSourceStatus(
  platform: string,
  updates: { health?: string; status?: string; lastSuccessfulScrape?: Date; estimatedJobCount?: number }
) {
  try {
    const existing = await db.query.sourceStatus.findFirst({
      where: eq(sourceStatus.platform, platform),
    });
    if (existing) {
      await db
        .update(sourceStatus)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(sourceStatus.platform, platform));
    } else {
      await db.insert(sourceStatus).values({
        platform,
        health: updates.health ?? "HEALTHY",
        status: updates.status ?? "IDLE",
        lastSuccessfulScrape: updates.lastSuccessfulScrape,
        estimatedJobCount: updates.estimatedJobCount ?? 0,
      });
    }
  } catch (_) {}
}

export class ScraperManager {
  private browser: Browser | null = null;
  private q: queueAsPromised<ScrapeTask, void>;
  private static instance: ScraperManager;
  private cancelledSessions = new Set<string>();

  private constructor() {
    // Concurrency 1 to avoid IP bans
    this.q = fastq.promise(this.worker.bind(this), 1);
  }

  public static getInstance(): ScraperManager {
    if (!ScraperManager.instance) {
      ScraperManager.instance = new ScraperManager();
    }
    return ScraperManager.instance;
  }

  async init() {
    if (!this.browser) {
      console.log("[Pool] Initializing browser process...");
      this.browser = await chromium.launch({ headless: false });
    }
  }

  public cancelSession(sessionId: string) {
    this.cancelledSessions.add(sessionId);
  }

  private isCancelled(sessionId?: string) {
    return sessionId ? this.cancelledSessions.has(sessionId) : false;
  }

  private async worker(task: ScrapeTask): Promise<void> {
    await this.init();
    if (!this.browser) throw new Error("Failed to initialize browser process");

    const sid = task.scrapeSessionId;
    const platform = task.strategy.boardName;

    if (this.isCancelled(sid)) {
      if (sid) await writeLog(sid, "warning", `Session cancelled — skipping ${platform}.`, platform);
      return;
    }

    if (sid) await writeLog(sid, "info", `Starting scrape of ${platform}…`, platform);
    await upsertSourceStatus(platform, { status: "SCRAPING", health: "HEALTHY" });

    const context: BrowserContext = await this.browser.newContext();
    const page = await context.newPage();

    try {
      let rawJobs: RawScrapedJob[] = [];
      let attempts = 0;
      const maxAttempts = 3;

      while (attempts < maxAttempts) {
        if (this.isCancelled(sid)) break;
        try {
          rawJobs = await task.strategy.extractJobs(page, task.url);
          break;
        } catch (err: any) {
          attempts++;
          const msg = `[${platform}] Attempt ${attempts} failed: ${err?.message ?? err}`;
          console.error(msg);
          if (sid) await writeLog(sid, attempts >= maxAttempts ? "error" : "warning", msg, platform);
          if (attempts >= maxAttempts) throw err;
          const backoff = 2000 * Math.pow(2, attempts - 1);
          if (sid) await writeLog(sid, "info", `Retrying ${platform} in ${backoff}ms…`, platform);
          await new Promise((r) => setTimeout(r, backoff));
        }
      }

      if (sid)
        await writeLog(sid, "info", `Extracted ${rawJobs.length} raw jobs from ${platform}. Loading details…`, platform);

      let savedCount = 0;
      let dupCount = 0;
      let filteredCount = 0;

      for (const rawJob of rawJobs) {
        if (this.isCancelled(sid)) {
          if (sid) await writeLog(sid, "warning", `Session cancelled mid-scrape — stopping ${platform}.`, platform);
          break;
        }

        try {
          // Fetch description
          const detailPage = await context.newPage();
          let description = "";
          try {
            await detailPage
              .goto(rawJob.originalUrl, { waitUntil: "domcontentloaded", timeout: 15000 })
              .catch(() => {});
            await detailPage
              .waitForSelector(
                ".show-more-less-html__markup,.description__text,.jobs-description__content,[class*='description'],body",
                { timeout: 3000 }
              )
              .catch(() => {});
            description = await detailPage.evaluate(() => {
              const el = document.querySelector(
                ".show-more-less-html__markup,.description__text,.jobs-description__content,[class*='description']"
              );
              return el?.textContent?.trim() || document.body.textContent?.trim() || "";
            });
          } catch (err: any) {
            if (sid)
              await writeLog(sid, "warning", `Could not load detail page for "${rawJob.title}": ${err?.message}`, platform);
          } finally {
            await detailPage.close();
          }

          // Filter
          if (task.presetConfig) {
            const filterRes = FilterService.evaluate(task.presetConfig, rawJob, description);
            if (!filterRes.matches) {
              filteredCount++;
              if (sid)
                await writeLog(
                  sid,
                  "info",
                  `[Filtered] "${rawJob.title}" @ ${rawJob.companyName}: ${filterRes.reason}`,
                  platform
                );
              continue;
            }

            // Stage the result
            if (sid) {
              // Duplicate check: is this URL already in scrape_results for this session?
              const existingResult = await db.query.scrapeResults.findFirst({
                where: eq(scrapeResults.originalUrl, rawJob.originalUrl),
              });
              const isDuplicate = !!existingResult;
              if (isDuplicate) dupCount++;
              else savedCount++;

              await db.insert(scrapeResults).values({
                sessionId: sid,
                title: rawJob.title,
                companyName: rawJob.companyName,
                location: rawJob.location,
                isRemote: rawJob.isRemote ?? false,
                originalUrl: rawJob.originalUrl,
                platform: rawJob.platform,
                description: description.slice(0, 5000),
                isDuplicate,
                parsedMetadata: filterRes.parsedMetadata as any,
                applyUrl: rawJob.applyUrl ?? null,
                atsUrl: rawJob.atsUrl ?? null,
                recruiterUrl: rawJob.recruiterUrl ?? null,
                companyUrl: rawJob.companyUrl ?? null,
                careersPageUrl: rawJob.careersPageUrl ?? null,
                postedDate: rawJob.postedDate ?? null,
                sourceJobId: rawJob.sourceJobId ?? null,
                atsProvider: rawJob.atsProvider ?? null,
                recruiterLinks: rawJob.recruiterLinks ?? null,
              });

              // Update session counters
              if (isDuplicate) {
                await db
                  .update(scrapeSessions)
                  .set({ duplicatesRemoved: sql`${scrapeSessions.duplicatesRemoved} + 1` })
                  .where(eq(scrapeSessions.id, sid));
              } else {
                await db
                  .update(scrapeSessions)
                  .set({ jobsDiscovered: sql`${scrapeSessions.jobsDiscovered} + 1` })
                  .where(eq(scrapeSessions.id, sid));
              }
            }
          }
        } catch (err: any) {
          if (sid)
            await writeLog(sid, "error", `Error processing "${rawJob.title}": ${err?.message ?? err}`, platform);
        }
      }

      // Mark source healthy
      await upsertSourceStatus(platform, {
        status: "IDLE",
        health: "HEALTHY",
        lastSuccessfulScrape: new Date(),
        estimatedJobCount: savedCount,
      });

      if (sid) {
        await writeLog(
          sid,
          "info",
          `[${platform}] Done — ${savedCount} staged, ${dupCount} duplicates, ${filteredCount} filtered.`,
          platform
        );
        // Mark session completed (only if not cancelled and this is the last task)
        if (!this.isCancelled(sid)) {
          await db
            .update(scrapeSessions)
            .set({ status: "COMPLETED" })
            .where(eq(scrapeSessions.id, sid));
        }
      }
    } catch (error: any) {
      console.error(`Error scraping ${task.url}:`, error);
      await upsertSourceStatus(platform, { status: "IDLE", health: "BLOCKED" });
      if (sid) {
        await writeLog(sid, "error", `[${platform}] Fatal error: ${error?.message ?? error}`, platform);
        await db
          .update(scrapeSessions)
          .set({ status: "FAILED", failedSources: sql`${scrapeSessions.failedSources} + 1` })
          .where(eq(scrapeSessions.id, sid));
      }
    } finally {
      await page.close();
      await context.close();
      if (sid) this.cancelledSessions.delete(sid);
    }
  }

  public enqueueJobSearch(url: string, platform: string, scrapeSessionId?: string, presetConfig?: any) {
    let strategy: IScraperStrategy;
    const plat = platform.toLowerCase().trim();

    if (plat === "linkedin") strategy = new LinkedInScraper();
    else if (plat === "greenhouse") strategy = new GreenhouseScraper();
    else if (plat === "lever") strategy = new LeverScraper();
    else if (plat === "workable") strategy = new WorkableScraper();
    else if (plat === "wellfound") strategy = new WellfoundScraper();
    else if (plat === "remoteok") strategy = new RemoteOKScraper();
    else if (plat === "weworkremotely") strategy = new WeWorkRemotelyScraper();
    else if (plat === "yc jobs" || plat === "ycjobs") strategy = new YCJobsScraper();
    else if (plat === "mycareersfuture") strategy = new MyCareersFutureScraper();
    else if (plat === "jobstreet sg" || plat === "jobstreet_sg") strategy = new JobStreetSGScraper();
    else if (plat === "berlin startup jobs" || plat === "berlinstartupjobs")
      strategy = new BerlinStartupJobsScraper();
    else throw new Error(`Platform "${platform}" not supported.`);

    this.q.push({ url, strategy, scrapeSessionId, presetConfig });
  }
}
