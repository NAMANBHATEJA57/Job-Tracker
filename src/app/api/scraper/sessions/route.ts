import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scrapeSessions } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    const sessions = await db
      .select()
      .from(scrapeSessions)
      .orderBy(desc(scrapeSessions.createdAt))
      .limit(50);
    return NextResponse.json({ success: true, sessions });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
