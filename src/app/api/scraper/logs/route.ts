import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scrapeLogs } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");
    if (!sessionId) return NextResponse.json({ error: "sessionId required" }, { status: 400 });

    const logs = await db
      .select()
      .from(scrapeLogs)
      .where(eq(scrapeLogs.sessionId, sessionId))
      .orderBy(scrapeLogs.createdAt)
      .limit(500);

    return NextResponse.json({ success: true, logs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
