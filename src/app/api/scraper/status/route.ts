import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scrapeSessions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
    }

    const session = await db.query.scrapeSessions.findFirst({
      where: eq(scrapeSessions.id, sessionId)
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, session });
  } catch (error: any) {
    console.error("Failed to fetch scraper status:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
