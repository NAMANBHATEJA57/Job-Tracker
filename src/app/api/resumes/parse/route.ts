import { NextRequest, NextResponse } from "next/server";
import { parseResumeWithAI } from "@/lib/services/ai-service";
import { db } from "@/lib/db";
import { resumeVersions, resumeProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    // Polyfills for pdf-parse in Node.js environments
    if (typeof global !== 'undefined') {
      if (!global.DOMMatrix) global.DOMMatrix = class DOMMatrix {} as any;
      if (!global.Path2D) global.Path2D = class Path2D {} as any;
      if (!global.ImageData) global.ImageData = class ImageData {} as any;
    }
    const pdfParse = require("pdf-parse");

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const driveLink = formData.get("driveLink") as string;
    const name = formData.get("name") as string || "Uploaded Resume";
    
    let text = "";

    if (file) {
      const buffer = await file.arrayBuffer();
      const pdfData = await pdfParse(Buffer.from(buffer));
      text = pdfData.text;
    } else if (driveLink) {
      // For MVP, if it's a drive link, we just pretend we fetched it or it needs to be public.
      // Since fetching and parsing Google Drive links requires OAuth or API keys,
      // we'll use a placeholder text for demonstration if a file isn't uploaded.
      text = "Placeholder resume text from Google Drive Link: " + driveLink;
    } else {
      return NextResponse.json({ error: "Provide either a file or a driveLink" }, { status: 400 });
    }

    // 1. Parse with AI
    const profileData = await parseResumeWithAI(text);

    // 2. Save to DB
    // First create a resume_versions entry
    const [newVersion] = await db.insert(resumeVersions).values({
      name,
      fileUrl: driveLink || "local-upload",
    }).returning();

    // Then create the resume_profiles entry
    const [newProfile] = await db.insert(resumeProfiles).values({
      resumeVersionId: newVersion.id,
      skills: profileData.skills,
      tools: profileData.tools,
      yearsOfExperience: profileData.yearsOfExperience,
      industries: profileData.industries,
      roleTitles: profileData.roleTitles,
      keywords: profileData.keywords,
      education: profileData.education,
      strengths: profileData.strengths,
      sponsorshipSuitability: profileData.sponsorshipSuitability,
    }).returning();

    return NextResponse.json({ success: true, profile: newProfile });
  } catch (error: any) {
    console.error("Error parsing resume:", error);
    return NextResponse.json({ error: error.message || "Failed to parse resume" }, { status: 500 });
  }
}
