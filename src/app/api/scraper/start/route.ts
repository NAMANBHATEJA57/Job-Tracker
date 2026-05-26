import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scrapeSessions } from "@/lib/db/schema";
import { ScraperManager } from "@/scraper/engine";

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    let profile: any;

    if (payload.profile) {
      profile = payload.profile;
    } else {
      return NextResponse.json({ error: "profile configuration is required" }, { status: 400 });
    }

    // Build source-specific search queries based on the 10 prioritized sources
    const sources = buildQueryUrls(profile);

    // Create scrape session
    const [session] = await db.insert(scrapeSessions).values({
      presetConfig: profile,
      sources: JSON.stringify(sources),
      status: 'IN_PROGRESS',
    }).returning();

    // Start scraping in background
    const manager = ScraperManager.getInstance();
    if (!(manager as any).browser) {
      await manager.init();
    }

    sources.forEach(src => {
      manager.enqueueJobSearch(src.url, src.platform, session.id, profile);
    });

    return NextResponse.json({ success: true, sessionId: session.id });
  } catch (error: any) {
    console.error("Failed to start scraper:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function buildQueryUrls(profile: any): { platform: string; url: string }[] {
  const sources: { platform: string; url: string }[] = [];
  const firstTitle = (profile.jobTitles || [])[0] || "Designer";
  const titlesQuery = (profile.jobTitles || []).join(" OR ") || "Designer";
  const country = (profile.countries || [])[0] || "Singapore";

  const sourcesList = profile.sources || ["greenhouse", "lever"];

  sourcesList.forEach((src: string) => {
    const s = src.toLowerCase().trim();
    if (s === "greenhouse") {
      // If profile has a custom URL in blacklist/sources (not usual, but support it), otherwise use Google Dorking
      const url = `https://www.google.com/search?q=site:boards.greenhouse.io+${encodeURIComponent(titlesQuery)}+${encodeURIComponent(country)}`;
      sources.push({ platform: "greenhouse", url });
    } else if (s === "lever") {
      const url = `https://www.google.com/search?q=site:jobs.lever.co+${encodeURIComponent(titlesQuery)}+${encodeURIComponent(country)}`;
      sources.push({ platform: "lever", url });
    } else if (s === "workable") {
      const url = `https://www.google.com/search?q=site:apply.workable.com+${encodeURIComponent(titlesQuery)}+${encodeURIComponent(country)}`;
      sources.push({ platform: "workable", url });
    } else if (s === "wellfound") {
      const url = `https://wellfound.com/jobs?role=${encodeURIComponent(firstTitle)}&location=${encodeURIComponent(country)}`;
      sources.push({ platform: "wellfound", url });
    } else if (s === "remoteok") {
      const url = "https://remoteok.com/api"; // Endpoint doesn't change, we filter items locally
      sources.push({ platform: "remoteok", url });
    } else if (s === "weworkremotely") {
      const url = "https://weworkremotely.com/remote-jobs.rss"; // Endpoint doesn't change, we filter items locally
      sources.push({ platform: "weworkremotely", url });
    } else if (s === "ycjobs" || s === "yc jobs") {
      const url = "https://www.workatastartup.com/jobs";
      sources.push({ platform: "ycjobs", url });
    } else if (s === "mycareersfuture") {
      const url = `https://api.mycareersfuture.gov.sg/v2/jobs?limit=50&search=${encodeURIComponent(firstTitle)}`;
      sources.push({ platform: "mycareersfuture", url });
    } else if (s === "jobstreet_sg" || s === "jobstreet sg") {
      const url = `https://www.jobstreet.com.sg/en/job-search/${encodeURIComponent(firstTitle)}-jobs/`;
      sources.push({ platform: "jobstreet_sg", url });
    } else if (s === "berlinstartupjobs" || s === "berlin startup jobs") {
      const url = `https://berlinstartupjobs.com/feed/?s=${encodeURIComponent(firstTitle)}`;
      sources.push({ platform: "berlinstartupjobs", url });
    } else if (s === "linkedin") {
      // Keep legacy support
      const url = `https://www.linkedin.com/jobs/search?keywords=${encodeURIComponent(titlesQuery)}&location=${encodeURIComponent(country)}`;
      sources.push({ platform: "linkedin", url });
    }
  });

  // Default fallback if list empty
  if (sources.length === 0) {
    sources.push({
      platform: "greenhouse",
      url: `https://www.google.com/search?q=site:boards.greenhouse.io+${encodeURIComponent(titlesQuery)}+${encodeURIComponent(country)}`,
    });
  }

  return sources;
}
