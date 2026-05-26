-- Resume Management Module Migration
-- Adds: resumes, parsed_resume_data, user_skill_dataset, user_role_dataset tables
-- Modifies: resume_versions (adds resume_id FK + version column + updated_at)
-- Removes: resume_profiles (old table)
-- Updates: job_matches FK to point to parsed_resume_data

--> statement-breakpoint
CREATE TABLE "resumes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parsed_resume_data" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"resume_version_id" uuid NOT NULL,
	"raw_text" text,
	"basic_info" jsonb,
	"roles" jsonb,
	"skills" jsonb,
	"experience" jsonb,
	"education" jsonb,
	"metadata" jsonb,
	"keywords" jsonb,
	"tags" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_skill_dataset" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"skill" varchar(255) NOT NULL,
	"category" varchar(100),
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_skill_dataset_skill_unique" UNIQUE("skill")
);
--> statement-breakpoint
CREATE TABLE "user_role_dataset" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_title" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_role_dataset_role_title_unique" UNIQUE("role_title")
);
--> statement-breakpoint

-- Drop old FK on job_matches that referenced resume_profiles
ALTER TABLE "job_matches" DROP CONSTRAINT IF EXISTS "job_matches_resume_profile_id_resume_profiles_id_fk";
--> statement-breakpoint

-- Drop the old resume_profiles table (cascade any dependents)
DROP TABLE IF EXISTS "resume_profiles" CASCADE;
--> statement-breakpoint

-- Add new columns to resume_versions
ALTER TABLE "resume_versions" ADD COLUMN IF NOT EXISTS "resume_id" uuid;
--> statement-breakpoint
ALTER TABLE "resume_versions" ADD COLUMN IF NOT EXISTS "version" integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE "resume_versions" ADD COLUMN IF NOT EXISTS "updated_at" timestamp DEFAULT now() NOT NULL;
--> statement-breakpoint

-- Insert a default parent resume for any existing orphaned versions
DO $$
DECLARE
  default_resume_id uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM resume_versions WHERE resume_id IS NULL) THEN
    INSERT INTO resumes (name) VALUES ('Imported Resume') RETURNING id INTO default_resume_id;
    UPDATE resume_versions SET resume_id = default_resume_id WHERE resume_id IS NULL;
  END IF;
END $$;
--> statement-breakpoint

-- Now make the resume_id column NOT NULL and add FK constraint
ALTER TABLE "resume_versions" ALTER COLUMN "resume_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "resume_versions" ADD CONSTRAINT "resume_versions_resume_id_resumes_id_fk"
  FOREIGN KEY ("resume_id") REFERENCES "public"."resumes"("id") ON DELETE cascade;
--> statement-breakpoint

-- Add FK from parsed_resume_data to resume_versions
ALTER TABLE "parsed_resume_data" ADD CONSTRAINT "parsed_resume_data_resume_version_id_resume_versions_id_fk"
  FOREIGN KEY ("resume_version_id") REFERENCES "public"."resume_versions"("id") ON DELETE cascade;
--> statement-breakpoint

-- Update job_matches FK to point at parsed_resume_data
ALTER TABLE "job_matches" ADD CONSTRAINT "job_matches_resume_profile_id_parsed_resume_data_id_fk"
  FOREIGN KEY ("resume_profile_id") REFERENCES "public"."parsed_resume_data"("id") ON DELETE cascade;
--> statement-breakpoint

-- Add resume_profile_id column to scrape_sessions pointing to parsed_resume_data
ALTER TABLE "scrape_sessions" ADD COLUMN IF NOT EXISTS "resume_profile_id" uuid;
--> statement-breakpoint
ALTER TABLE "scrape_sessions" ADD CONSTRAINT "scrape_sessions_resume_profile_id_parsed_resume_data_id_fk"
  FOREIGN KEY ("resume_profile_id") REFERENCES "public"."parsed_resume_data"("id");
--> statement-breakpoint

-- Add jobs_matched column to scrape_sessions if missing
ALTER TABLE "scrape_sessions" ADD COLUMN IF NOT EXISTS "jobs_matched" integer DEFAULT 0 NOT NULL;