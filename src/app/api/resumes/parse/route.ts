import { NextRequest, NextResponse } from "next/server";
import { parseResumeHeuristically } from "@/lib/services/resume-parser";
import { db } from "@/lib/db";
import { resumes, resumeVersions, parsedResumeData, userSkillDataset, userRoleDataset, scrapePresets } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import path from "path";
import fs from "fs/promises";

export async function POST(req: NextRequest) {
  try {
    // Polyfills for pdf-parse in Node.js environments
    if (typeof global !== "undefined") {
      if (!global.DOMMatrix) global.DOMMatrix = class DOMMatrix {} as any;
      if (!global.Path2D) global.Path2D = class Path2D {} as any;
      if (!global.ImageData) global.ImageData = class ImageData {} as any;
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const driveLink = formData.get("driveLink") as string | null;
    const versionName = formData.get("name") as string | null;
    const resumeName = formData.get("resumeName") as string | null;
    // If resumeId is provided, add a new version to an existing resume
    const resumeId = formData.get("resumeId") as string | null;

    if (!file && !driveLink) {
      return NextResponse.json({ error: "Provide either a file or a driveLink" }, { status: 400 });
    }

    let rawText = "";
    let fileUrl = "local-upload";

    if (file) {
      // Save file to public/uploads/resumes/
      const uploadDir = path.join(process.cwd(), "public", "uploads", "resumes");
      await fs.mkdir(uploadDir, { recursive: true });
      const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;
      const filePath = path.join(uploadDir, fileName);
      const buffer = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(filePath, buffer);
      fileUrl = `/uploads/resumes/${fileName}`;

      // Parse PDF
      const { PDFParse } = require("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      try {
        const pdfData = await parser.getText();
        rawText = pdfData.text;
      } finally {
        await parser.destroy().catch(() => {});
      }
    } else if (driveLink) {
      const match = driveLink.match(/\/file\/d\/([a-zA-Z0-9_\-]+)/);
      if (match && match[1]) {
        const fileId = match[1];
        const downloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
        try {
          const response = await fetch(downloadUrl);
          if (response.ok) {
            const buffer = Buffer.from(await response.arrayBuffer());
            fileUrl = driveLink;
            
            // Parse PDF
            const { PDFParse } = require("pdf-parse");
            const parser = new PDFParse({ data: buffer });
            try {
              const pdfData = await parser.getText();
              rawText = pdfData.text;
            } finally {
              await parser.destroy().catch(() => {});
            }
          } else {
            rawText = `Placeholder resume text from Google Drive Link (Download failed): ${driveLink}`;
            fileUrl = driveLink;
          }
        } catch (fetchErr) {
          console.error("Failed to download Google Drive file:", fetchErr);
          rawText = `Placeholder resume text from Google Drive Link (Fetch error): ${driveLink}`;
          fileUrl = driveLink;
        }
      } else {
        rawText = `Placeholder resume text from Google Drive Link: ${driveLink}`;
        fileUrl = driveLink;
      }
    }

    // Parse heuristically
    const parsed = await parseResumeHeuristically(rawText);

    // Determine or create the parent resume
    let parentResume;
    if (resumeId && resumeId !== "" && resumeId !== "null" && resumeId !== "undefined") {
      const existing = await db.query.resumes.findFirst({ where: eq(resumes.id, resumeId) });
      if (existing) {
        parentResume = existing;
      } else {
        // Fallback: If resumeId is stale or deleted, create a new one gracefully
        const name = resumeName || (file?.name.replace(/\.pdf$/i, "") ?? "Untitled Resume");
        const [created] = await db.insert(resumes).values({ name }).returning();
        parentResume = created;
      }
    } else {
      const name = resumeName || (file?.name.replace(/\.pdf$/i, "") ?? "Untitled Resume");
      const [created] = await db.insert(resumes).values({ name }).returning();
      parentResume = created;
    }

    // Determine next version number
    const existingVersions = await db.query.resumeVersions.findMany({
      where: eq(resumeVersions.resumeId, parentResume.id),
    });
    const nextVersion = existingVersions.length + 1;

    // Create the resume version
    const [newVersion] = await db
      .insert(resumeVersions)
      .values({
        resumeId: parentResume.id,
        name: versionName || `v${nextVersion}`,
        version: nextVersion,
        fileUrl,
      })
      .returning();

    // Save parsed data
    const allSkillStrings = [
      ...parsed.skills.designTools, ...parsed.skills.uxSkills, ...parsed.skills.researchSkills,
      ...parsed.skills.productSkills, ...parsed.skills.technicalSkills,
      ...parsed.skills.aiProductKeywords, ...parsed.skills.tools,
    ];

    const [newParsed] = await db
      .insert(parsedResumeData)
      .values({
        resumeVersionId: newVersion.id,
        rawText,
        basicInfo: parsed.basicInfo,
        roles: parsed.roles,
        skills: parsed.skills,
        experience: parsed.experience,
        education: parsed.education,
        keywords: parsed.keywords,
        tags: [],
        metadata: {
          parsedAt: new Date().toISOString(),
          fileSize: file?.size ?? null,
          fileName: file?.name ?? null,
          driveLink: driveLink ?? null,
        },
      })
      .returning();

    // Aggregate into user_skill_dataset (upsert – ignore conflicts on unique skill)
    const skillEntries: { skill: string; category: string }[] = [
      ...parsed.skills.designTools.map(s => ({ skill: s, category: "designTools" })),
      ...parsed.skills.uxSkills.map(s => ({ skill: s, category: "uxSkills" })),
      ...parsed.skills.researchSkills.map(s => ({ skill: s, category: "researchSkills" })),
      ...parsed.skills.productSkills.map(s => ({ skill: s, category: "productSkills" })),
      ...parsed.skills.technicalSkills.map(s => ({ skill: s, category: "technicalSkills" })),
      ...parsed.skills.aiProductKeywords.map(s => ({ skill: s, category: "aiProductKeywords" })),
      ...parsed.skills.tools.map(s => ({ skill: s, category: "tools" })),
      ...parsed.experience.industries.map(s => ({ skill: s, category: "industries" })),
    ];
    for (const entry of skillEntries) {
      await db
        .insert(userSkillDataset)
        .values(entry)
        .onConflictDoNothing();
    }

    // Aggregate into user_role_dataset
    for (const role of parsed.roles.roleTitles) {
      await db
        .insert(userRoleDataset)
        .values({ roleTitle: role })
        .onConflictDoNothing();
    }

    // Automatically create a job scraping preset based on parsed resume details
    const yrsExp = parsed.experience.yearsOfExperience || 0;
    const minExp = yrsExp > 0 ? Math.max(0, yrsExp - 2).toString() : "";
    const maxExp = yrsExp > 0 ? (yrsExp + 2).toString() : "";
    
    // Auto preset configuration
    const autoPresetConfig = {
      jobTitles: parsed.roles.roleTitles.slice(0, 5),
      skills: allSkillStrings.slice(0, 15),
      countries: parsed.basicInfo.location ? [parsed.basicInfo.location] : [],
      excludedKeywords: ["unpaid", "intern"],
      visaPreference: "IGNORE",
      remotePreference: "ANY",
      experienceMin: minExp,
      experienceMax: maxExp,
      companySizes: [],
      atsPlatforms: [],
      sources: ["greenhouse", "lever", "linkedin", "wellfound"],
    };

    const presetName = `${parentResume.name} - Auto Sourcing Profile`;
    
    await db
      .insert(scrapePresets)
      .values({
        name: presetName,
        config: autoPresetConfig,
      })
      .onConflictDoNothing();

    return NextResponse.json({
      success: true,
      resume: parentResume,
      version: newVersion,
      parsed: newParsed,
    });
  } catch (error: any) {
    console.error("Error parsing resume:", error);
    return NextResponse.json({ error: error.message || "Failed to parse resume" }, { status: 500 });
  }
}
