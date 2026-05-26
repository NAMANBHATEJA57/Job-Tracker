import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resumes, resumeVersions } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";

// GET /api/resumes - list all resumes with their versions and parsed data
export async function GET() {
  try {
    const results = await db.query.resumes.findMany({
      orderBy: [desc(resumes.createdAt)],
      with: {
        versions: {
          orderBy: [desc(resumeVersions.version)],
          with: {
            parsedData: true,
          },
        },
      },
    });
    return NextResponse.json({ success: true, resumes: results });
  } catch (error: any) {
    console.error("Failed to fetch resumes:", error);
    return NextResponse.json({ error: "Failed to fetch resumes" }, { status: 500 });
  }
}

// POST /api/resumes - create a blank resume record
export async function POST(req: NextRequest) {
  try {
    const { name } = await req.json();
    if (!name?.trim()) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }
    const [resume] = await db.insert(resumes).values({ name: name.trim() }).returning();
    return NextResponse.json({ success: true, resume });
  } catch (error: any) {
    console.error("Failed to create resume:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
