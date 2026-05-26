import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class RemoteOKScraper implements IScraperStrategy {
  boardName = "RemoteOK";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    console.log(`[RemoteOK] Querying RemoteOK API endpoint...`);
    
    // We execute fetch inside the browser page to ensure it matches browser headers/user-agent
    const apiResponse = await page.evaluate(async () => {
      const res = await fetch("https://remoteok.com/api");
      return await res.json();
    });

    if (!Array.isArray(apiResponse)) {
      console.warn("[RemoteOK] API response is not an array:", apiResponse);
      return [];
    }

    // First item is legal info, skip it
    const jobs = apiResponse.slice(1);
    console.log(`[RemoteOK] Fetched ${jobs.length} jobs. Normalizing...`);

    return jobs.map((j: any) => ({
      title: j.position || "",
      companyName: j.company || "Unknown Company",
      location: j.location || "Remote",
      originalUrl: j.url || `https://remoteok.com/remote-jobs/${j.id}`,
      isRemote: true,
      platform: this.boardName,
    }));
  }
}
