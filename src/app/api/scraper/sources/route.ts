import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sourceStatus } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// Seed list of known platforms
const KNOWN_PLATFORMS = [
  "linkedin", "wellfound", "greenhouse", "lever", "workable",
  "remoteok", "weworkremotely", "ycjobs", "mycareersfuture",
  "jobstreet_sg", "berlinstartupjobs",
];

export async function GET() {
  try {
    // Ensure every known platform has a row
    for (const platform of KNOWN_PLATFORMS) {
      const existing = await db.query.sourceStatus.findFirst({
        where: eq(sourceStatus.platform, platform),
      });
      if (!existing) {
        await db.insert(sourceStatus).values({ platform });
      }
    }

    const sources = await db.select().from(sourceStatus);
    return NextResponse.json({ success: true, sources });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
