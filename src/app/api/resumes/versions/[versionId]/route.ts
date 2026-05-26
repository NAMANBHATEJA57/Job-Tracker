import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resumeVersions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// DELETE /api/resumes/versions/[versionId] - delete a specific version
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ versionId: string }> }
) {
  try {
    const { versionId } = await params;
    const existing = await db.query.resumeVersions.findFirst({
      where: eq(resumeVersions.id, versionId),
    });
    if (!existing) {
      return NextResponse.json({ error: "Version not found" }, { status: 404 });
    }
    await db.delete(resumeVersions).where(eq(resumeVersions.id, versionId));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Failed to delete version:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
