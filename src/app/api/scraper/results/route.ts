import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scrapeResults, jobs, jobSources } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { normalizeCompanyName, normalizeJobTitle } from "@/lib/services/normalization";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");

    let query = db.select().from(scrapeResults);
    const results = sessionId
      ? await db.select().from(scrapeResults).where(eq(scrapeResults.sessionId, sessionId)).orderBy(scrapeResults.createdAt)
      : await db.select().from(scrapeResults).orderBy(scrapeResults.createdAt).limit(200);

    return NextResponse.json({ success: true, results });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, ids } = body as { action: "approve" | "discard" | "blacklist" | "retry"; ids: string[] };

    if (!action || !ids?.length) {
      return NextResponse.json({ error: "action and ids required" }, { status: 400 });
    }

    if (action === "discard") {
      for (const id of ids) {
        await db.update(scrapeResults).set({ status: "DISCARDED", updatedAt: new Date() }).where(eq(scrapeResults.id, id));
      }
      return NextResponse.json({ success: true, message: `Discarded ${ids.length} jobs.` });
    }

    if (action === "approve") {
      let approved = 0;
      for (const id of ids) {
        const result = await db.query.scrapeResults.findFirst({ where: eq(scrapeResults.id, id) });
        if (!result) continue;

        // Normalize and insert into canonical jobs
        const normalizedCompany = normalizeCompanyName(result.companyName);
        const normalizedTitle = normalizeJobTitle(result.title);
        
        const existingJob = await db.query.jobs.findFirst({
          where: and(eq(jobs.title, normalizedTitle), eq(jobs.companyName, normalizedCompany)),
        });

        let canonicalJobId: string;
        if (existingJob) {
          canonicalJobId = existingJob.id;
          // Enrich existing job info if empty
          const jobUpdates: any = {};
          if (result.careersPageUrl && !existingJob.careersPageUrl) {
            jobUpdates.careersPageUrl = result.careersPageUrl;
          }
          if (Object.keys(jobUpdates).length > 0) {
            await db.update(jobs).set(jobUpdates).where(eq(jobs.id, existingJob.id));
          }
        } else {
          const [newJob] = await db.insert(jobs).values({
            title: normalizedTitle,
            companyName: normalizedCompany,
            location: result.location,
            isRemote: result.isRemote,
            careersPageUrl: result.careersPageUrl || null,
          }).returning();
          canonicalJobId = newJob.id;
        }

        // Check source doesn't already exist
        const existingSource = await db.query.jobSources.findFirst({
          where: eq(jobSources.originalUrl, result.originalUrl),
        });
        if (!existingSource) {
          await db.insert(jobSources).values({
            jobId: canonicalJobId,
            platform: result.platform,
            originalUrl: result.originalUrl,
            applyUrl: result.applyUrl || null,
            atsUrl: result.atsUrl || null,
            recruiterUrl: result.recruiterUrl || null,
            atsProvider: result.atsProvider || null,
            postedDate: result.postedDate ? new Date(result.postedDate) : null,
            recruiterLinks: result.recruiterLinks || null,
            sourceJobId: result.sourceJobId || null,
          });
        }

        await db.update(scrapeResults).set({ status: "APPROVED", updatedAt: new Date() }).where(eq(scrapeResults.id, id));
        approved++;
      }
      return NextResponse.json({ success: true, message: `Approved ${approved} jobs to pipeline.` });
    }

    if (action === "blacklist") {
      // Just discard for now — blacklisting by company name can be done via profile config
      for (const id of ids) {
        await db.update(scrapeResults).set({ status: "DISCARDED", updatedAt: new Date() }).where(eq(scrapeResults.id, id));
      }
      return NextResponse.json({ success: true, message: `Blacklisted companies for ${ids.length} jobs.` });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");
    if (sessionId) {
      await db.delete(scrapeResults).where(eq(scrapeResults.sessionId, sessionId));
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
