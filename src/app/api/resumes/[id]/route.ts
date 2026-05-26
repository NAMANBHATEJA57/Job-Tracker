import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resumes } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// DELETE /api/resumes/[id] - delete a resume and all its versions
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await db.query.resumes.findFirst({ where: eq(resumes.id, id) });
    if (!existing) {
      return NextResponse.json({ error: "Resume not found" }, { status: 404 });
    }
    await db.delete(resumes).where(eq(resumes.id, id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Failed to delete resume:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
