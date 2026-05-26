CREATE TABLE "scrape_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"level" varchar(50) DEFAULT 'info' NOT NULL,
	"message" text NOT NULL,
	"source" varchar(100),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "source_status" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform" varchar(100) NOT NULL,
	"health" varchar(50) DEFAULT 'HEALTHY' NOT NULL,
	"status" varchar(50) DEFAULT 'IDLE' NOT NULL,
	"last_successful_scrape" timestamp,
	"estimated_job_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "source_status_platform_unique" UNIQUE("platform")
);
--> statement-breakpoint
CREATE TABLE "scrape_presets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"config" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scrape_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"title" text NOT NULL,
	"company_name" text NOT NULL,
	"location" text NOT NULL,
	"is_remote" boolean DEFAULT false NOT NULL,
	"original_url" text NOT NULL,
	"platform" varchar(100) NOT NULL,
	"description" text,
	"status" varchar(50) DEFAULT 'PENDING' NOT NULL,
	"is_duplicate" boolean DEFAULT false NOT NULL,
	"duplicate_group_id" uuid,
	"parsed_metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scrape_logs" ADD CONSTRAINT "scrape_logs_session_id_scrape_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."scrape_sessions"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "scrape_results" ADD CONSTRAINT "scrape_results_session_id_scrape_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."scrape_sessions"("id") ON DELETE cascade ON UPDATE no action;
