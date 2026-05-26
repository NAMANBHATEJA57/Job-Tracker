import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class YCJobsScraper implements IScraperStrategy {
  boardName = "YC Jobs";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    console.log(`[YC Jobs] Navigating to YC jobs page...`);
    await page.goto("https://www.workatastartup.com/jobs", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(4000);

    const jobs = await page.$$eval(".job-card, [class*='job-card'], .job-row, a[href*='/jobs/']", (elements) => {
      const results: any[] = [];
      elements.forEach(el => {
        const href = (el as HTMLAnchorElement).href || el.querySelector("a")?.href;
        if (!href || !href.includes("/jobs/")) return;

        const titleEl = el.querySelector(".job-name, [class*='title'], [class*='role'], h4");
        const companyEl = el.querySelector(".company-name, [class*='company'], h3");
        
        const title = titleEl?.textContent?.trim() || "";
        const companyName = companyEl?.textContent?.trim() || "";

        if (title && companyName) {
          results.push({
            title,
            companyName,
            location: "Remote/YC",
            originalUrl: href,
          });
        }
      });
      return results;
    });

    console.log(`[YC Jobs] Extracted ${jobs.length} jobs.`);

    return jobs.map(j => ({
      ...j,
      isRemote: true,
      platform: this.boardName,
    }));
  }
}
