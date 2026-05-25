import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { desc } from 'drizzle-orm';
import { applications } from '@/lib/db/schema';

export async function GET() {
  try {
    const results = await db.query.applications.findMany({
      orderBy: [desc(applications.appliedDate)],
      with: {
        job: true,
        resumeVersion: true,
      }
    });
    return NextResponse.json({ applications: results });
  } catch (error) {
    console.error("Failed to fetch applications:", error);
    return NextResponse.json({ error: "Failed to fetch applications" }, { status: 500 });
  }
}
