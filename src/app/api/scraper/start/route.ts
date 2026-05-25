import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scrapeSessions, resumeProfiles } from "@/lib/db/schema";
import { ScraperManager } from "@/scraper/engine";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const { resumeProfileId, targetCountries, targetRoles } = await req.json();

    if (!resumeProfileId) {
      return NextResponse.json({ error: "resumeProfileId is required" }, { status: 400 });
    }

    const profile = await db.query.resumeProfiles.findFirst({
      where: eq(resumeProfiles.id, resumeProfileId)
    });

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // Determine sources based on targetCountries/targetRoles
    const sources = [
      { platform: "linkedin", url: `https://www.linkedin.com/jobs/search?keywords=${encodeURIComponent(targetRoles.join(' OR '))}&location=${encodeURIComponent(targetCountries[0])}&f_TPR=r86400` }
    ];

    // Create scrape session
    const [session] = await db.insert(scrapeSessions).values({
      resumeProfileId,
      sources: JSON.stringify(sources),
      status: 'IN_PROGRESS'
    }).returning();

    // Start scraping in background
    const manager = ScraperManager.getInstance();
    if (!(manager as any).context) {
      await manager.init();
    }

    sources.forEach(src => {
      manager.enqueueJobSearch(src.url, src.platform as any, session.id, resumeProfileId);
    });

    return NextResponse.json({ success: true, sessionId: session.id });
  } catch (error: any) {
    console.error("Failed to start scraper:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
