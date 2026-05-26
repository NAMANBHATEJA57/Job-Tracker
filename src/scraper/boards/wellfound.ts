import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class WellfoundScraper implements IScraperStrategy {
  boardName = "Wellfound";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(4000); // Wait for lazy content

    // Scroll to load dynamic elements
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await page.waitForTimeout(1000);

    const jobs = await page.$$eval("div[class*='jobCard'], div[class*='styles_result'], a[href*='/jobs/']", (elements) => {
      const results: any[] = [];
      elements.forEach(el => {
        // If it's an anchor pointing to /jobs/, we parse it if it looks like a card
        const href = (el as HTMLAnchorElement).href || el.querySelector("a[href*='/jobs/']")?.getAttribute("href");
        if (!href) return;
        
        const titleEl = el.querySelector("[class*='title'], [class*='role'], h4");
        const companyEl = el.querySelector("[class*='company'], [class*='name'], h3, [class*='startup']");
        const locationEl = el.querySelector("[class*='location'], [class*='tags']");
        
        const title = titleEl?.textContent?.trim() || "";
        const companyName = companyEl?.textContent?.trim() || "";
        
        if (title && companyName && href) {
          results.push({
            title,
            companyName,
            location: locationEl?.textContent?.trim() || "Remote",
            originalUrl: href,
          });
        }
      });
      return results;
    });

    return jobs
      .filter((j, index, self) => 
        j.title && j.companyName && self.findIndex(t => t.originalUrl === j.originalUrl) === index
      )
      .map(j => ({
        ...j,
        isRemote: j.location.toLowerCase().includes('remote'),
        platform: this.boardName
      }));
  }
}
