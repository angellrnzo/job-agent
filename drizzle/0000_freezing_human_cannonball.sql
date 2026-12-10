CREATE TYPE "public"."job_status" AS ENUM('new', 'shortlisted', 'applied', 'archived');--> statement-breakpoint
CREATE TYPE "public"."persona" AS ENUM('angel', 'talmai');--> statement-breakpoint
CREATE TYPE "public"."work_mode" AS ENUM('remote', 'hybrid', 'onsite', 'any', 'unknown');--> statement-breakpoint
CREATE TABLE "job_persona_match" (
	"job_id" uuid NOT NULL,
	"persona" "persona" NOT NULL,
	"match_score" integer,
	"agent_notes" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_persona_match_job_id_persona_pk" PRIMARY KEY("job_id","persona")
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fingerprint" varchar(64) NOT NULL,
	"title" varchar(500) NOT NULL,
	"company" varchar(300) NOT NULL,
	"location" varchar(300),
	"work_mode" "work_mode" DEFAULT 'unknown' NOT NULL,
	"job_type" varchar(100) DEFAULT 'general' NOT NULL,
	"salary_min" integer,
	"salary_max" integer,
	"salary_currency" varchar(3),
	"description_clean" text,
	"apply_url" text,
	"source" varchar(100) NOT NULL,
	"published_at" timestamp with time zone,
	"status" "job_status" DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "jobs_fingerprint_unique" UNIQUE("fingerprint")
);
--> statement-breakpoint
CREATE TABLE "search_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(200) NOT NULL,
	"keywords" text[] DEFAULT '{}' NOT NULL,
	"locations" text[] DEFAULT '{}' NOT NULL,
	"job_types" text[] DEFAULT '{}' NOT NULL,
	"work_mode" "work_mode" DEFAULT 'any' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_run_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "job_persona_match" ADD CONSTRAINT "job_persona_match_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE cascade ON UPDATE no action;