import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scrapeSessions } from "@/lib/db/schema";
import { ScraperManager } from "@/scraper/engine";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();
    if (!sessionId) return NextResponse.json({ error: "sessionId required" }, { status: 400 });

    const session = await db.query.scrapeSessions.findFirst({
      where: eq(scrapeSessions.id, sessionId),
    });
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

    // Cancel in the engine queue
    ScraperManager.getInstance().cancelSession(sessionId);

    // Mark as FAILED in DB (closest available status)
    await db
      .update(scrapeSessions)
      .set({ status: "FAILED" })
      .where(eq(scrapeSessions.id, sessionId));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
