import { IScraperStrategy, RawScrapedJob } from "../types";
import { Page } from "playwright";

export class LeverScraper implements IScraperStrategy {
  boardName = "Lever";

  async extractJobs(page: Page, url: string): Promise<RawScrapedJob[]> {
    // 1. Direct ATS Scraping / API Detection
    if (url.includes("jobs.lever.co")) {
      try {
        const companyMatch = url.match(/jobs\.lever\.co\/([^/?#]+)/);
        if (companyMatch) {
          const company = companyMatch[1];
          console.log(`[Lever] Direct company board detected for "${company}". Fetching JSON API...`);
          
          const apiResponse = await page.evaluate(async (comp) => {
            const res = await fetch(`https://api.lever.co/v0/postings/${comp}`);
            return await res.json();
          }, company);

          if (Array.isArray(apiResponse)) {
            console.log(`[Lever] Successfully retrieved ${apiResponse.length} jobs via API.`);
            return apiResponse.map((j: any) => ({
              title: j.text || "",
              companyName: company,
              location: j.categories?.location || "Remote",
              originalUrl: j.hostedUrl || "",
              isRemote: (j.categories?.location || "").toLowerCase().includes("remote") || (j.text || "").toLowerCase().includes("remote") || j.workplaceType === "remote",
              platform: this.boardName,
              applyUrl: j.applyUrl || (j.hostedUrl ? `${j.hostedUrl}/apply` : undefined),
              atsUrl: j.hostedUrl || undefined,
              sourceJobId: j.id,
              atsProvider: "Lever",
              companyUrl: `https://jobs.lever.co/${company}`,
              careersPageUrl: `https://jobs.lever.co/${company}`,
              postedDate: j.createdAt ? new Date(j.createdAt) : undefined,
            }));
          }
        }
      } catch (err) {
        console.error("[Lever] Direct API fetch failed, falling back to page scraper:", err);
      }
    }

    // 2. Fallback to Google Search Index parsing (dorking)
    console.log(`[Lever] Fetching search page: ${url}`);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);

    const results = await page.$$eval("a[href*='jobs.lever.co']", (anchors) => {
      return anchors.map(a => {
        const href = (a as HTMLAnchorElement).href;
        const text = a.textContent?.trim() || "";
        
        let title = text.replace(/-\s*lever.*/i, "").replace(/\(lever\)/i, "").trim();
        let companyName = "Unknown";
        
        const parts = title.split(" - ");
        if (parts.length >= 2) {
          companyName = parts[0].trim();
          title = parts[1].trim();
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
        atsProvider: "Lever",
      }));
  }
}
