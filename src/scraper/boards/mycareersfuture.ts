import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class MyCareersFutureScraper implements IScraperStrategy {
  boardName = "MyCareersFuture";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    console.log(`[MyCareersFuture] Querying API: ${url}`);

    const apiResponse = await page.evaluate(async (endpoint) => {
      const res = await fetch(endpoint, {
        headers: {
          "Accept": "application/json",
          "User-Agent": "Mozilla/5.0",
        },
      });
      return await res.json();
    }, url);

    if (!apiResponse || !Array.isArray(apiResponse.results)) {
      console.warn("[MyCareersFuture] Unexpected API response structure:", JSON.stringify(apiResponse)?.slice(0, 200));
      return [];
    }

    console.log(`[MyCareersFuture] Retrieved ${apiResponse.results.length} jobs (total: ${apiResponse.total}).`);

    return apiResponse.results.map((j: any) => ({
      title: j.title || "",
      companyName:
        j.hiringCompany?.name ||
        j.postedCompany?.name ||
        "Unknown Company",
      location: "Singapore",
      originalUrl:
        j.metadata?.jobDetailsUrl ||
        `https://www.mycareersfuture.gov.sg/job/${j.uuid}`,
      isRemote:
        (j.title || "").toLowerCase().includes("remote") ||
        (j.description || "").toLowerCase().includes("remote"),
      platform: this.boardName,
    }));
  }
}
