import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class LinkedInScraper implements IScraperStrategy {
  boardName = "LinkedIn";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    
    // Scroll to bottom to trigger lazy loading
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(2000); // Wait for human jitter

    const jobs = await page.$$eval(".jobs-search-results__list-item", (elements) => {
      return elements.map(el => {
        const titleEl = el.querySelector(".job-card-list__title");
        const companyEl = el.querySelector(".job-card-container__company-name");
        const locationEl = el.querySelector(".job-card-container__metadata-item");
        const linkEl = el.querySelector(".job-card-list__title") as HTMLAnchorElement;

        return {
          title: titleEl?.textContent?.trim() || "",
          companyName: companyEl?.textContent?.trim() || "",
          location: locationEl?.textContent?.trim() || "",
          originalUrl: linkEl?.href?.split('?')[0] || "",
        };
      });
    });

    // Filter valid ones and append the platform field
    return jobs
      .filter(j => j.title && j.companyName)
      .map(j => ({
        ...j,
        isRemote: j.location.toLowerCase().includes('remote'),
        platform: this.boardName
      }));
  }
}
