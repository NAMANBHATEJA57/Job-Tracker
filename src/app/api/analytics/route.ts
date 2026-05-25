import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { jobs } from '@/lib/db/schema';
import { ne, inArray } from 'drizzle-orm';

export async function GET() {
  try {
    const allJobs = await db.query.jobs.findMany();

    // 1. Calculate Active Processes ('INTERVIEWING', 'OFFER')
    const activeProcesses = allJobs.filter(j => 
      ['INTERVIEWING', 'OFFER'].includes(j.status)
    ).length;

    // 2. Calculate Total Applied (anything that isn't 'BOOKMARKED' or 'EXPIRED')
    const totalApplied = allJobs.filter(j => 
      j.status !== 'BOOKMARKED' && j.status !== 'EXPIRED'
    ).length;

    // 3. Calculate Interview Rate
    const interviewRate = totalApplied > 0 
      ? ((activeProcesses / totalApplied) * 100).toFixed(1) 
      : "0.0";

    // 4. Insights Engine Heuristic Logic
    let heuristicInsight = "Keep applying to fill your top of funnel.";
    if (totalApplied > 30 && activeProcesses === 0) {
      heuristicInsight = "You have high application volume but low callbacks. Review your resume tailoring.";
    } else if (activeProcesses > 5) {
      heuristicInsight = "Your pipeline is healthy. Focus on interview prep instead of sourcing new roles.";
    }

    return NextResponse.json({
      metrics: {
        totalApplied,
        activeProcesses,
        interviewRate: `${interviewRate}%`
      },
      insight: heuristicInsight
    });

  } catch (error) {
    console.error("Analytics Error:", error);
    return NextResponse.json({ error: "Failed to calculate analytics" }, { status: 500 });
  }
}
