import { pgTable, uuid, text, varchar, integer, boolean, timestamp, jsonb, pgEnum } from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

// ─── Enums ────────────────────────────────────────────────────────────────────
export const employmentTypeEnum = pgEnum('employment_type', ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP']);
export const scrapeSessionStatusEnum = pgEnum('scrape_session_status', ['IN_PROGRESS', 'COMPLETED', 'FAILED']);

// ─── Tables ───────────────────────────────────────────────────────────────────

export const jobs = pgTable('jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  companyName: text('company_name').notNull(),
  location: text('location').notNull(),
  isRemote: boolean('is_remote').default(false).notNull(),
  employmentType: employmentTypeEnum('employment_type'),
  experienceLevel: text('experience_level'),
  salaryMin: integer('salary_min'),
  salaryMax: integer('salary_max'),
  currency: varchar('currency', { length: 10 }),
  description: text('description'),
  skills: jsonb('skills'),
  careersPageUrl: text('careers_page_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const jobSources = pgTable('job_sources', {
  id: uuid('id').primaryKey().defaultRandom(),
  jobId: uuid('job_id').references(() => jobs.id, { onDelete: 'cascade' }).notNull(),
  platform: varchar('platform', { length: 100 }).notNull(),
  originalUrl: text('original_url').notNull().unique(),
  applyUrl: text('apply_url'),
  atsUrl: text('ats_url'),
  recruiterUrl: text('recruiter_url'),
  atsProvider: varchar('ats_provider', { length: 100 }),
  postedDate: timestamp('posted_date'),
  recruiterLinks: jsonb('recruiter_links'),
  sourceJobId: varchar('source_job_id', { length: 100 }),
  scrapedAt: timestamp('scraped_at').defaultNow().notNull(),
});

export const resumes = pgTable('resumes', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  scraperPresets: jsonb('scraper_presets').default(sql`'[]'::jsonb`).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const resumeVersions = pgTable('resume_versions', {
  id: uuid('id').primaryKey().defaultRandom(),
  resumeId: uuid('resume_id').references(() => resumes.id, { onDelete: 'cascade' }).notNull(),
  name: text('name').notNull(),
  version: integer('version').default(1).notNull(),
  fileUrl: text('file_url').notNull(),
  targetRole: varchar('target_role', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const parsedResumeData = pgTable('parsed_resume_data', {
  id: uuid('id').primaryKey().defaultRandom(),
  resumeVersionId: uuid('resume_version_id').references(() => resumeVersions.id, { onDelete: 'cascade' }).notNull(),
  rawText: text('raw_text'),
  basicInfo: jsonb('basic_info'),
  roles: jsonb('roles'),
  skills: jsonb('skills'),
  experience: jsonb('experience'),
  education: jsonb('education'),
  metadata: jsonb('metadata'),
  keywords: jsonb('keywords'),
  tags: jsonb('tags'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userSkillDataset = pgTable('user_skill_dataset', {
  id: uuid('id').primaryKey().defaultRandom(),
  skill: varchar('skill', { length: 255 }).notNull().unique(),
  category: varchar('category', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userRoleDataset = pgTable('user_role_dataset', {
  id: uuid('id').primaryKey().defaultRandom(),
  roleTitle: varchar('role_title', { length: 255 }).notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const scrapeSessions = pgTable('scrape_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  status: scrapeSessionStatusEnum('status').default('IN_PROGRESS').notNull(),
  resumeProfileId: uuid('resume_profile_id').references(() => parsedResumeData.id),
  presetName: text('preset_name'),
  presetConfig: jsonb('preset_config'),
  sources: jsonb('sources'),
  jobsDiscovered: integer('jobs_discovered').default(0).notNull(),
  jobsMatched: integer('jobs_matched').default(0).notNull(),
  duplicatesRemoved: integer('duplicates_removed').default(0).notNull(),
  failedSources: integer('failed_sources').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const scrapeLogs = pgTable('scrape_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').references(() => scrapeSessions.id, { onDelete: 'cascade' }).notNull(),
  level: varchar('level', { length: 50 }).default('info').notNull(),
  message: text('message').notNull(),
  source: varchar('source', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sourceStatus = pgTable('source_status', {
  id: uuid('id').primaryKey().defaultRandom(),
  platform: varchar('platform', { length: 100 }).unique().notNull(),
  health: varchar('health', { length: 50 }).default('HEALTHY').notNull(),
  status: varchar('status', { length: 50 }).default('IDLE').notNull(),
  lastSuccessfulScrape: timestamp('last_successful_scrape'),
  estimatedJobCount: integer('estimated_job_count').default(0).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const scrapeResults = pgTable('scrape_results', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').references(() => scrapeSessions.id, { onDelete: 'cascade' }).notNull(),
  title: text('title').notNull(),
  companyName: text('company_name').notNull(),
  location: text('location').notNull(),
  isRemote: boolean('is_remote').default(false).notNull(),
  originalUrl: text('original_url').notNull(),
  platform: varchar('platform', { length: 100 }).notNull(),
  description: text('description'),
  status: varchar('status', { length: 50 }).default('PENDING').notNull(),
  isDuplicate: boolean('is_duplicate').default(false).notNull(),
  duplicateGroupId: uuid('duplicate_group_id'),
  parsedMetadata: jsonb('parsed_metadata'),
  applyUrl: text('apply_url'),
  atsUrl: text('ats_url'),
  recruiterUrl: text('recruiter_url'),
  companyUrl: text('company_url'),
  careersPageUrl: text('careers_page_url'),
  postedDate: timestamp('posted_date'),
  sourceJobId: varchar('source_job_id', { length: 100 }),
  atsProvider: varchar('ats_provider', { length: 100 }),
  recruiterLinks: jsonb('recruiter_links'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const scrapePresets = pgTable('scrape_presets', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  config: jsonb('config').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const jobsRelations = relations(jobs, ({ many }) => ({
  sources: many(jobSources),
}));

export const jobSourcesRelations = relations(jobSources, ({ one }) => ({
  job: one(jobs, {
    fields: [jobSources.jobId],
    references: [jobs.id],
  }),
}));

export const resumesRelations = relations(resumes, ({ many }) => ({
  versions: many(resumeVersions),
}));

export const resumeVersionsRelations = relations(resumeVersions, ({ one }) => ({
  resume: one(resumes, {
    fields: [resumeVersions.resumeId],
    references: [resumes.id],
  }),
  parsedData: one(parsedResumeData, {
    fields: [resumeVersions.id],
    references: [parsedResumeData.resumeVersionId],
  }),
}));

export const parsedResumeDataRelations = relations(parsedResumeData, ({ one, many }) => ({
  resumeVersion: one(resumeVersions, {
    fields: [parsedResumeData.resumeVersionId],
    references: [resumeVersions.id],
  }),
  scrapeSessions: many(scrapeSessions),
}));

export const scrapeSessionsRelations = relations(scrapeSessions, ({ one, many }) => ({
  resumeProfile: one(parsedResumeData, {
    fields: [scrapeSessions.resumeProfileId],
    references: [parsedResumeData.id],
  }),
  logs: many(scrapeLogs),
  results: many(scrapeResults),
}));

export const scrapeLogsRelations = relations(scrapeLogs, ({ one }) => ({
  session: one(scrapeSessions, {
    fields: [scrapeLogs.sessionId],
    references: [scrapeSessions.id],
  }),
}));

export const scrapeResultsRelations = relations(scrapeResults, ({ one }) => ({
  session: one(scrapeSessions, {
    fields: [scrapeResults.sessionId],
    references: [scrapeSessions.id],
  }),
}));
