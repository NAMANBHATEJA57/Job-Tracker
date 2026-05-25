import { pgTable, uuid, text, varchar, integer, boolean, timestamp, jsonb, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const employmentTypeEnum = pgEnum('employment_type', ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP']);
export const jobStatusEnum = pgEnum('job_status', ['BOOKMARKED', 'APPLIED', 'INTERVIEWING', 'OFFER', 'REJECTED', 'EXPIRED']);
export const outreachStatusEnum = pgEnum('outreach_status', ['TO_CONTACT', 'COLD_SENT', 'REPLIED', 'NOT_INTERESTED']);
export const applicationStageEnum = pgEnum('application_stage', ['APPLIED', 'PHONE_SCREEN', 'TAKE_HOME', 'ONSITE', 'OFFER', 'REJECTED']);
export const matchCategoryEnum = pgEnum('match_category', ['HIGH_MATCH', 'MEDIUM_MATCH', 'STRETCH_ROLE', 'LOW_MATCH']);
export const scrapeSessionStatusEnum = pgEnum('scrape_session_status', ['IN_PROGRESS', 'COMPLETED', 'FAILED']);

// Companies Table
export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  website: text('website'),
  industry: varchar('industry', { length: 255 }),
  size: varchar('size', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Jobs Table (Canonical)
export const jobs = pgTable('jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  companyId: uuid('company_id').references(() => companies.id).notNull(),
  location: text('location').notNull(),
  isRemote: boolean('is_remote').default(false).notNull(),
  employmentType: employmentTypeEnum('employment_type'),
  experienceLevel: text('experience_level'),
  salaryMin: integer('salary_min'),
  salaryMax: integer('salary_max'),
  currency: varchar('currency', { length: 10 }),
  description: text('description'),
  skills: jsonb('skills'), // Array of strings
  status: jobStatusEnum('status').default('BOOKMARKED').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Job Sources Table (For Deduplication)
export const jobSources = pgTable('job_sources', {
  id: uuid('id').primaryKey().defaultRandom(),
  jobId: uuid('job_id').references(() => jobs.id, { onDelete: 'cascade' }).notNull(),
  platform: varchar('platform', { length: 100 }).notNull(), // e.g. LinkedIn, Greenhouse
  originalUrl: text('original_url').notNull().unique(),
  applyUrl: text('apply_url'),
  scrapedAt: timestamp('scraped_at').defaultNow().notNull(),
});

// Recruiters Table
export const recruiters = pgTable('recruiters', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  companyId: uuid('company_id').references(() => companies.id),
  linkedinUrl: text('linkedin_url'),
  email: varchar('email', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Resume Versions Table
export const resumeVersions = pgTable('resume_versions', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  fileUrl: text('file_url').notNull(),
  targetRole: varchar('target_role', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Resume Profiles Table
export const resumeProfiles = pgTable('resume_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  resumeVersionId: uuid('resume_version_id').references(() => resumeVersions.id, { onDelete: 'cascade' }).notNull(),
  skills: jsonb('skills'),
  tools: jsonb('tools'),
  yearsOfExperience: integer('years_of_experience'),
  industries: jsonb('industries'),
  roleTitles: jsonb('role_titles'),
  keywords: jsonb('keywords'),
  education: jsonb('education'),
  strengths: text('strengths'),
  sponsorshipSuitability: text('sponsorship_suitability'),
  preferredRoles: jsonb('preferred_roles'),
  targetIndustries: jsonb('target_industries'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Job Matches Table
export const jobMatches = pgTable('job_matches', {
  id: uuid('id').primaryKey().defaultRandom(),
  jobId: uuid('job_id').references(() => jobs.id, { onDelete: 'cascade' }).notNull(),
  resumeProfileId: uuid('resume_profile_id').references(() => resumeProfiles.id, { onDelete: 'cascade' }).notNull(),
  matchScore: integer('match_score').notNull(),
  matchCategory: matchCategoryEnum('match_category').notNull(),
  missingSkills: jsonb('missing_skills'),
  strengthAlignment: text('strength_alignment'),
  sponsorshipMatch: text('sponsorship_match'),
  analysisReasoning: text('analysis_reasoning'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Scrape Sessions Table
export const scrapeSessions = pgTable('scrape_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  status: scrapeSessionStatusEnum('status').default('IN_PROGRESS').notNull(),
  resumeProfileId: uuid('resume_profile_id').references(() => resumeProfiles.id),
  sources: jsonb('sources'),
  jobsDiscovered: integer('jobs_discovered').default(0).notNull(),
  jobsMatched: integer('jobs_matched').default(0).notNull(),
  duplicatesRemoved: integer('duplicates_removed').default(0).notNull(),
  failedSources: integer('failed_sources').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Applications Table
export const applications = pgTable('applications', {
  id: uuid('id').primaryKey().defaultRandom(),
  jobId: uuid('job_id').references(() => jobs.id, { onDelete: 'cascade' }).notNull(),
  resumeVersionId: uuid('resume_version_id').references(() => resumeVersions.id),
  stage: applicationStageEnum('stage').default('APPLIED').notNull(),
  appliedDate: timestamp('applied_date').defaultNow().notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Outreach Logs Table
export const outreachLogs = pgTable('outreach_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  recruiterId: uuid('recruiter_id').references(() => recruiters.id, { onDelete: 'cascade' }).notNull(),
  jobId: uuid('job_id').references(() => jobs.id), // Optional: tied to a specific job
  campaignName: text('campaign_name'),
  status: outreachStatusEnum('status').default('TO_CONTACT').notNull(),
  lastContactedAt: timestamp('last_contacted_at'),
  notes: text('notes'),
});

// Checklist Templates Table
export const checklistTemplates = pgTable('checklist_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  tasks: jsonb('tasks').notNull(), // Array of task definitions
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Analytics Snapshots Table
export const analyticsSnapshots = pgTable('analytics_snapshots', {
  id: uuid('id').primaryKey().defaultRandom(),
  metricName: varchar('metric_name', { length: 100 }).notNull(),
  value: integer('value').notNull(),
  capturedAt: timestamp('captured_at').defaultNow().notNull(),
});

// Relations definitions for Drizzle queries (with syntax)
export const companiesRelations = relations(companies, ({ many }) => ({
  jobs: many(jobs),
  recruiters: many(recruiters),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  company: one(companies, {
    fields: [jobs.companyId],
    references: [companies.id],
  }),
  sources: many(jobSources),
  applications: many(applications),
  jobMatches: many(jobMatches),
}));

export const jobSourcesRelations = relations(jobSources, ({ one }) => ({
  job: one(jobs, {
    fields: [jobSources.jobId],
    references: [jobs.id],
  }),
}));

export const applicationsRelations = relations(applications, ({ one }) => ({
  job: one(jobs, {
    fields: [applications.jobId],
    references: [jobs.id],
  }),
  resumeVersion: one(resumeVersions, {
    fields: [applications.resumeVersionId],
    references: [resumeVersions.id],
  }),
}));

export const recruitersRelations = relations(recruiters, ({ one, many }) => ({
  company: one(companies, {
    fields: [recruiters.companyId],
    references: [companies.id],
  }),
  outreachLogs: many(outreachLogs),
}));

export const resumeVersionsRelations = relations(resumeVersions, ({ one, many }) => ({
  profile: one(resumeProfiles, {
    fields: [resumeVersions.id],
    references: [resumeProfiles.resumeVersionId],
  }),
  applications: many(applications),
}));

export const resumeProfilesRelations = relations(resumeProfiles, ({ one, many }) => ({
  resumeVersion: one(resumeVersions, {
    fields: [resumeProfiles.resumeVersionId],
    references: [resumeVersions.id],
  }),
  jobMatches: many(jobMatches),
  scrapeSessions: many(scrapeSessions),
}));

export const jobMatchesRelations = relations(jobMatches, ({ one }) => ({
  job: one(jobs, {
    fields: [jobMatches.jobId],
    references: [jobs.id],
  }),
  resumeProfile: one(resumeProfiles, {
    fields: [jobMatches.resumeProfileId],
    references: [resumeProfiles.id],
  }),
}));

export const scrapeSessionsRelations = relations(scrapeSessions, ({ one }) => ({
  resumeProfile: one(resumeProfiles, {
    fields: [scrapeSessions.resumeProfileId],
    references: [resumeProfiles.id],
  }),
}));
