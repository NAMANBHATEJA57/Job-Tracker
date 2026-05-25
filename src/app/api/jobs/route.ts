import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { jobs } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');

    // Query jobs with nested company and sources
    const results = await db.query.jobs.findMany({
      orderBy: [desc(jobs.createdAt)],
      limit,
      with: {
        company: true,
        sources: true,
        applications: true,
      }
    });

    return NextResponse.json({ jobs: results });
  } catch (error) {
    console.error("Failed to fetch jobs:", error);
    return NextResponse.json({ error: "Failed to fetch jobs" }, { status: 500 });
  }
}
