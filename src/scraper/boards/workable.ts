import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class WorkableScraper implements IScraperStrategy {
  boardName = "Workable";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    // 1. Direct ATS Scraping / API Detection
    if (url.includes("apply.workable.com")) {
      try {
        const companyMatch = url.match(/apply\.workable\.com\/([^/?#]+)/);
        if (companyMatch) {
          const company = companyMatch[1];
          console.log(`[Workable] Direct company board detected for "${company}". Querying Workable API...`);
          
          const apiResponse = await page.evaluate(async (comp) => {
            const res = await fetch(`https://apply.workable.com/api/v1/accounts/${comp}/jobs`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ limit: 100, scope: "published" }),
            });
            return await res.json();
          }, company);

          if (apiResponse && apiResponse.results) {
            console.log(`[Workable] Successfully retrieved ${apiResponse.results.length} jobs via API.`);
            return apiResponse.results.map((j: any) => ({
              title: j.title || "",
              companyName: company,
              location: j.location?.country || "Remote",
              originalUrl: `https://apply.workable.com/${company}/j/${j.shortcode}`,
              isRemote: j.workplace === "remote" || (j.title || "").toLowerCase().includes("remote"),
              platform: this.boardName,
            }));
          }
        }
      } catch (err) {
        console.error("[Workable] Direct API fetch failed, falling back to page scraper:", err);
      }
    }

    // 2. Fallback to Google Search Index parsing (dorking)
    console.log(`[Workable] Fetching search page: ${url}`);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);

    const results = await page.$$eval("a[href*='apply.workable.com']", (anchors) => {
      return anchors.map(a => {
        const href = (a as HTMLAnchorElement).href;
        const text = a.textContent?.trim() || "";
        
        let title = text.replace(/-\s*workable.*/i, "").replace(/\(workable\)/i, "").trim();
        let companyName = "Unknown";
        
        const parts = title.split(" - ");
        if (parts.length >= 2) {
          companyName = parts[1].trim();
          title = parts[0].trim();
        }
        
        return {
          title,
          companyName,
          location: "Remote/Global",
          originalUrl: href,
        };
      });
    });

    return results
      .filter(r => r.title && r.originalUrl && !r.title.includes("Google") && !r.title.includes("Search"))
      .map(r => ({
        ...r,
        isRemote: true,
        platform: this.boardName
      }));
  }
}
