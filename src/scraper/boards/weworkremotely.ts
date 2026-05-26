import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class WeWorkRemotelyScraper implements IScraperStrategy {
  boardName = "WeWorkRemotely";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    console.log(`[WeWorkRemotely] Fetching RSS feed...`);
    
    const jobs = await page.evaluate(async () => {
      const res = await fetch("https://weworkremotely.com/remote-jobs.rss");
      const xmlText = await res.text();
      const doc = new DOMParser().parseFromString(xmlText, "text/xml");
      const items = Array.from(doc.querySelectorAll("item"));
      
      return items.map(item => {
        const titleText = item.querySelector("title")?.textContent || "";
        const link = item.querySelector("link")?.textContent || "";
        const desc = item.querySelector("description")?.textContent || "";
        
        // Title format is usually: "Company Name: Role Title"
        let companyName = "Unknown";
        let title = titleText;
        const splitIndex = titleText.indexOf(":");
        if (splitIndex > -1) {
          companyName = titleText.substring(0, splitIndex).trim();
          title = titleText.substring(splitIndex + 1).trim();
        }
        
        return {
          title,
          companyName,
          location: "Remote",
          originalUrl: link,
        };
      });
    });

    console.log(`[WeWorkRemotely] Parsed ${jobs.length} items from RSS feed.`);

    return jobs.map(j => ({
      ...j,
      isRemote: true,
      platform: this.boardName,
    }));
  }
}
