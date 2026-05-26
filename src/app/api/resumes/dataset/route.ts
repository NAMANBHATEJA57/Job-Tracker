import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { userSkillDataset, userRoleDataset } from "@/lib/db/schema";

// GET /api/resumes/dataset - return the aggregated user profile dataset
export async function GET() {
  try {
    const [skills, roles] = await Promise.all([
      db.select().from(userSkillDataset),
      db.select().from(userRoleDataset),
    ]);

    // Group skills by category
    const grouped = skills.reduce<Record<string, string[]>>((acc, row) => {
      const cat = row.category || "other";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(row.skill);
      return acc;
    }, {});

    return NextResponse.json({
      success: true,
      skills: grouped,
      roles: roles.map(r => r.roleTitle),
    });
  } catch (error: any) {
    console.error("Failed to fetch dataset:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
