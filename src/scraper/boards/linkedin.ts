import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class LinkedInScraper implements IScraperStrategy {
  boardName = "LinkedIn";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    
    // Wait for job cards to render
    await page.waitForSelector(".base-search-card, .jobs-search-results__list-item, .jobs-search__results-list li", { timeout: 5000 }).catch(() => {});
    
    // Scroll to bottom to trigger lazy loading
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(2000); // Wait for human jitter

    const jobs = await page.$$eval(".base-search-card, .jobs-search-results__list-item, .jobs-search__results-list li", (elements) => {
      return elements.map(el => {
        const titleEl = el.querySelector(".base-search-card__title, .job-search-card__title, .job-card-list__title");
        const companyEl = el.querySelector(".base-search-card__subtitle, .job-search-card__subtitle, .job-card-container__company-name, a.hidden-nested-link");
        const locationEl = el.querySelector(".job-search-card__location, .base-search-card__metadata span, .job-card-container__metadata-item");
        const linkEl = el.querySelector("a.base-card__full-link, a.job-search-card__title, .job-card-list__title, a") as HTMLAnchorElement | null;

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
      .map(j => {
        const match = j.originalUrl.match(/-(\d+)$/) || j.originalUrl.match(/\/view\/(\d+)/);
        const jobId = match ? match[1] : undefined;
        return {
          ...j,
          isRemote: j.location.toLowerCase().includes('remote'),
          platform: this.boardName,
          applyUrl: j.originalUrl,
          sourceJobId: jobId,
        };
      });
  }
}
