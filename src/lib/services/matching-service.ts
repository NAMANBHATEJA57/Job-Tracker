import { db } from '../db';
import { jobMatches, resumeProfiles, jobs, matchCategoryEnum } from '../db/schema';
import { eq } from 'drizzle-orm';

export interface JobMatchAnalysis {
  matchScore: number;
  matchCategory: 'HIGH_MATCH' | 'MEDIUM_MATCH' | 'STRETCH_ROLE' | 'LOW_MATCH';
  missingSkills: string[];
  strengthAlignment: string;
  sponsorshipMatch: string;
  analysisReasoning: string;
}



export class MatchingService {
  public async analyzeJobMatch(jobId: string, resumeProfileId: string): Promise<JobMatchAnalysis> {
    // 1. Fetch Job and Resume Profile
    const job = await db.query.jobs.findFirst({ where: eq(jobs.id, jobId) });
    const profile = await db.query.resumeProfiles.findFirst({ where: eq(resumeProfiles.id, resumeProfileId) });

    if (!job || !profile) {
      throw new Error("Job or Resume Profile not found");
    }

    const jdText = (job.description || "").toLowerCase() + " " + job.title.toLowerCase();
    const missingSkills: string[] = [];
    let matchCount = 0;
    const totalSkills = (profile.skills as string[] || []).length;

    // Simple heuristic: Does the JD mention the candidate's skills?
    if (totalSkills > 0) {
      (profile.skills as string[]).forEach(skill => {
        if (jdText.includes(skill.toLowerCase())) {
          matchCount++;
        } else {
          missingSkills.push(skill);
        }
      });
    }

    const matchScore = totalSkills > 0 ? Math.round((matchCount / totalSkills) * 100) : 50;

    let matchCategory: 'HIGH_MATCH' | 'MEDIUM_MATCH' | 'STRETCH_ROLE' | 'LOW_MATCH' = 'MEDIUM_MATCH';
    if (matchScore >= 75) matchCategory = 'HIGH_MATCH';
    else if (matchScore >= 50) matchCategory = 'MEDIUM_MATCH';
    else if (matchScore >= 25) matchCategory = 'STRETCH_ROLE';
    else matchCategory = 'LOW_MATCH';

    const analysis: JobMatchAnalysis = {
      matchScore,
      matchCategory,
      missingSkills: missingSkills.slice(0, 5), // Only show top 5 missing
      strengthAlignment: `${matchCount} out of ${totalSkills} core skills matched in the job description.`,
      sponsorshipMatch: "Heuristic scan complete",
      analysisReasoning: "Calculated based on simple keyword intersection between resume skills and job description."
    };

    // 2. Save analysis to DB
    await db.insert(jobMatches).values({
      jobId,
      resumeProfileId,
      matchScore: analysis.matchScore,
      matchCategory: analysis.matchCategory,
      missingSkills: analysis.missingSkills,
      strengthAlignment: analysis.strengthAlignment,
      sponsorshipMatch: analysis.sponsorshipMatch,
      analysisReasoning: analysis.analysisReasoning
    });

    return analysis;
  }
}
