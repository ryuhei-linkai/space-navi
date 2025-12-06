ALTER TABLE "job_steps" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "job_steps" CASCADE;--> statement-breakpoint
ALTER TABLE "use_cases" DROP CONSTRAINT "use_cases_team_id_teams_id_fk";
--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "prompt" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "context" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "progress" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "jobs" ALTER COLUMN "result" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "use_cases" ALTER COLUMN "context" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "use_cases" ALTER COLUMN "is_public" SET DATA TYPE integer;--> statement-breakpoint
ALTER TABLE "conversations" ADD COLUMN "model_id" varchar(50) DEFAULT 'gpt-4o-mini';--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "execution_mode" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "execution_mode" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "jobs" DROP COLUMN "type";--> statement-breakpoint
ALTER TABLE "jobs" DROP COLUMN "mode";--> statement-breakpoint
ALTER TABLE "jobs" DROP COLUMN "completed_at";--> statement-breakpoint
ALTER TABLE "use_cases" DROP COLUMN "team_id";--> statement-breakpoint
ALTER TABLE "use_cases" DROP COLUMN "mode";--> statement-breakpoint
ALTER TABLE "use_cases" DROP COLUMN "usage_count";