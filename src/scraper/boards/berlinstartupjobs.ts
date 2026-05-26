import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class BerlinStartupJobsScraper implements IScraperStrategy {
  boardName = "Berlin Startup Jobs";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    console.log(`[Berlin Startup Jobs] Fetching RSS search feed: ${url}`);
    
    const jobs = await page.evaluate(async (feedUrl) => {
      try {
        const res = await fetch(feedUrl);
        const xmlText = await res.text();
        const doc = new DOMParser().parseFromString(xmlText, "text/xml");
        const items = Array.from(doc.querySelectorAll("item"));
        
        return items.map(item => {
          const titleText = item.querySelector("title")?.textContent || "";
          const link = item.querySelector("link")?.textContent || "";
          
          // Berlin Startup Jobs title is usually "Role Title at Company Name (Berlin)"
          let companyName = "Unknown Startup";
          let title = titleText;
          const atIndex = titleText.lastIndexOf(" at ");
          if (atIndex > -1) {
            title = titleText.substring(0, atIndex).trim();
            companyName = titleText.substring(atIndex + 4).replace(/\(berlin\)/i, "").trim();
          }
          
          return {
            title,
            companyName,
            location: "Berlin, Germany",
            originalUrl: link,
          };
        });
      } catch (err) {
        console.error("Error fetching Berlin Startup Jobs RSS:", err);
        return [];
      }
    }, url);

    console.log(`[Berlin Startup Jobs] Parsed ${jobs.length} items.`);

    return jobs.map(j => ({
      ...j,
      isRemote: j.title.toLowerCase().includes("remote"),
      platform: this.boardName,
    }));
  }
}
