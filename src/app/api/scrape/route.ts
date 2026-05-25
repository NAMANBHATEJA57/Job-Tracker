import { NextResponse, NextRequest } from 'next/server';
import { ScraperManager } from '@/scraper/engine';

const scraper = ScraperManager.getInstance();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.url) return NextResponse.json({ error: "URL is required" }, { status: 400 });

    // Initialize Playwright context if not already running
    await scraper.init().catch(e => console.log("Scraper context might already be initialized.", e));
    
    // Push the scraping task to the fastq worker queue
    scraper.enqueueJobSearch(body.url, 'linkedin');
    
    return NextResponse.json({ success: true, message: "Job scraping task enqueued." });
  } catch (error: any) {
    console.error("Scraper Endpoint Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
