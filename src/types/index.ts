import { InferSelectModel } from 'drizzle-orm';
import {
  jobs, jobSources,
  resumes, resumeVersions, parsedResumeData,
  userSkillDataset, userRoleDataset,
} from '@/lib/db/schema';

export type Job = InferSelectModel<typeof jobs>;
export type JobSource = InferSelectModel<typeof jobSources>;

export type Resume = InferSelectModel<typeof resumes>;
export type ResumeVersion = InferSelectModel<typeof resumeVersions>;
export type ParsedResumeData = InferSelectModel<typeof parsedResumeData>;
export type UserSkillDataset = InferSelectModel<typeof userSkillDataset>;
export type UserRoleDataset = InferSelectModel<typeof userRoleDataset>;

export type JobWithRelations = Job & {
  sources: JobSource[];
};

export type ResumeVersionWithParsed = ResumeVersion & {
  parsedData: ParsedResumeData | null;
};

export type ResumeWithVersions = Resume & {
  versions: ResumeVersionWithParsed[];
};
