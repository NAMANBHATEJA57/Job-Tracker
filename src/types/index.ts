import { InferSelectModel } from 'drizzle-orm';
import { jobs, companies, jobSources, applications, recruiters, resumeVersions } from '@/lib/db/schema';

export type Job = InferSelectModel<typeof jobs>;
export type Company = InferSelectModel<typeof companies>;
export type JobSource = InferSelectModel<typeof jobSources>;
export type Application = InferSelectModel<typeof applications>;
export type Recruiter = InferSelectModel<typeof recruiters>;
export type ResumeVersion = InferSelectModel<typeof resumeVersions>;

// The payload returned by the GET /api/jobs route with joined relations
export type JobWithRelations = Job & {
  company: Company;
  sources: JobSource[];
  applications: Application[];
};
