import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scrapePresets } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const DEFAULT_PRESETS = [
  {
    name: "Singapore Design Jobs",
    config: {
      jobTitles: ["Product Designer", "UX Designer", "Design Lead"],
      skills: ["Figma", "Design Systems", "Interaction Design"],
      countries: ["Singapore"],
      visaPreference: "IGNORE",
      remotePreference: "ANY",
      experienceMin: 2,
      experienceMax: 8,
      excludedKeywords: ["Graphic Designer", "unpaid"],
      sources: ["linkedin", "greenhouse", "lever"],
      companySizes: ["11-50", "51-200"],
    },
  },
  {
    name: "Dubai Sponsorship Jobs",
    config: {
      jobTitles: ["Product Designer", "UX Designer", "Founding Designer"],
      skills: ["Figma", "UX Research"],
      countries: ["United Arab Emirates"],
      visaPreference: "REQUIRED",
      remotePreference: "ANY",
      experienceMin: 3,
      experienceMax: 10,
      excludedKeywords: ["unpaid"],
      sources: ["linkedin"],
    },
  },
  {
    name: "India Startup Roles",
    config: {
      jobTitles: ["Product Designer", "Founding Designer", "UX Designer"],
      skills: ["Figma", "Product Thinking"],
      countries: ["India"],
      visaPreference: "IGNORE",
      remotePreference: "ANY",
      experienceMin: 1,
      experienceMax: 5,
      excludedKeywords: ["Graphic Designer", "sales"],
      sources: ["linkedin", "wellfound"],
    },
  },
  {
    name: "AI Product Design Jobs",
    config: {
      jobTitles: ["Product Designer", "UX Designer", "Interaction Designer"],
      skills: ["Figma", "AI UX", "Product Thinking"],
      countries: ["Remote", "India", "Singapore"],
      visaPreference: "IGNORE",
      remotePreference: "REMOTE_ONLY",
      experienceMin: 2,
      experienceMax: 7,
      excludedKeywords: ["Graphic Designer"],
      sources: ["linkedin", "wellfound", "greenhouse", "lever"],
    },
  },
];

export async function GET() {
  try {
    let presets = await db.select().from(scrapePresets);
    if (presets.length === 0) {
      for (const p of DEFAULT_PRESETS) {
        await db.insert(scrapePresets).values({ name: p.name, config: p.config });
      }
      presets = await db.select().from(scrapePresets);
    }
    return NextResponse.json({ success: true, presets });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, config } = body;

    if (id) {
      const [updated] = await db
        .update(scrapePresets)
        .set({ name, config, updatedAt: new Date() })
        .where(eq(scrapePresets.id, id))
        .returning();
      return NextResponse.json({ success: true, preset: updated });
    } else {
      const [inserted] = await db
        .insert(scrapePresets)
        .values({ name: name || "Custom Preset", config: config || {} })
        .returning();
      return NextResponse.json({ success: true, preset: inserted });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await db.delete(scrapePresets).where(eq(scrapePresets.id, id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
