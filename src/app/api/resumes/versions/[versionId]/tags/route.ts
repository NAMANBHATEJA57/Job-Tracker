import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parsedResumeData, resumeVersions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// PUT /api/resumes/versions/[versionId]/tags - update tags on a parsed resume version
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ versionId: string }> }
) {
  try {
    const { versionId } = await params;
    const { tags } = await req.json();

    if (!Array.isArray(tags)) {
      return NextResponse.json({ error: "tags must be an array" }, { status: 400 });
    }

    // Find the parsed data for this version
    const parsed = await db.query.parsedResumeData.findFirst({
      where: eq(parsedResumeData.resumeVersionId, versionId),
    });

    if (!parsed) {
      return NextResponse.json({ error: "Parsed data not found for this version" }, { status: 404 });
    }

    const [updated] = await db
      .update(parsedResumeData)
      .set({ tags, updatedAt: new Date() })
      .where(eq(parsedResumeData.resumeVersionId, versionId))
      .returning();

    return NextResponse.json({ success: true, parsed: updated });
  } catch (error: any) {
    console.error("Failed to update tags:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
