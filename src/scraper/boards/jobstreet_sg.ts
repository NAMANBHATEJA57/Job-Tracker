import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class JobStreetSGScraper implements IScraperStrategy {
  boardName = "JobStreet Singapore";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    console.log(`[JobStreet SG] Fetching URL: ${url}`);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(4000);

    const jobs = await page.$$eval("article, [data-automation='jobCard'], [data-card-type='job-card']", (elements) => {
      return elements.map(el => {
        const titleEl = el.querySelector("a[data-automation='jobTitle'], [class*='jobTitle'], h1 a, h2 a");
        const companyEl = el.querySelector("a[data-automation='jobCompany'], [class*='company'], [data-automation='job-company']");
        const locationEl = el.querySelector("[data-automation='jobLocation'], [class*='jobLocation'], [class*='location']");
        
        const linkEl = (titleEl || el.querySelector("a")) as HTMLAnchorElement | null;
        
        return {
          title: titleEl?.textContent?.trim() || "",
          companyName: companyEl?.textContent?.trim() || "",
          location: locationEl?.textContent?.trim() || "Singapore",
          originalUrl: linkEl?.href?.split('?')[0] || "",
        };
      });
    });

    return jobs
      .filter(j => j.title && j.companyName && j.originalUrl)
      .map(j => ({
        ...j,
        isRemote: j.location.toLowerCase().includes('remote'),
        platform: this.boardName
      }));
  }
}
