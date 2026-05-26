import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class GreenhouseScraper implements IScraperStrategy {
  boardName = "Greenhouse";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    // 1. Direct ATS Scraping / API Detection
    if (url.includes("boards.greenhouse.io")) {
      try {
        const companyMatch = url.match(/boards\.greenhouse\.io\/([^/?#]+)/);
        if (companyMatch) {
          const company = companyMatch[1];
          console.log(`[Greenhouse] Direct company board detected for "${company}". Fetching JSON API...`);
          
          const apiResponse = await page.evaluate(async (comp) => {
            const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${comp}/jobs`);
            return await res.json();
          }, company);

          if (apiResponse && apiResponse.jobs) {
            console.log(`[Greenhouse] Successfully retrieved ${apiResponse.jobs.length} jobs via API.`);
            return apiResponse.jobs.map((j: any) => ({
              title: j.title || "",
              companyName: company,
              location: j.location?.name || "Remote",
              originalUrl: j.absolute_url || "",
              isRemote: (j.location?.name || "").toLowerCase().includes("remote") || (j.title || "").toLowerCase().includes("remote"),
              platform: this.boardName,
              applyUrl: j.absolute_url ? `${j.absolute_url}#app` : undefined,
              atsUrl: j.absolute_url || undefined,
              sourceJobId: j.id?.toString(),
              atsProvider: "Greenhouse",
              companyUrl: `https://boards.greenhouse.io/${company}`,
              careersPageUrl: `https://boards.greenhouse.io/${company}`,
              postedDate: j.updated_at ? new Date(j.updated_at) : undefined,
            }));
          }
        }
      } catch (err) {
        console.error("[Greenhouse] Direct API fetch failed, falling back to page scraper:", err);
      }
    }

    // 2. Fallback to Google Search Index parsing (dorking)
    console.log(`[Greenhouse] Fetching search page: ${url}`);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);

    const results = await page.$$eval("a[href*='boards.greenhouse.io']", (anchors) => {
      return anchors.map(a => {
        const href = (a as HTMLAnchorElement).href;
        const text = a.textContent?.trim() || "";
        
        let title = text.replace(/-\s*greenhouse.*/i, "").replace(/\(greenhouse\)/i, "").trim();
        let companyName = "Unknown";
        
        const parts = title.split(" - ");
        if (parts.length >= 2) {
          companyName = parts[1].trim();
          title = parts[0].trim();
        } else {
          const atParts = title.split(" at ");
          if (atParts.length >= 2) {
            title = atParts[0].trim();
            companyName = atParts[1].trim();
          }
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
        platform: this.boardName,
        applyUrl: r.originalUrl,
        atsUrl: r.originalUrl,
        atsProvider: "Greenhouse",
      }));
  }
}
