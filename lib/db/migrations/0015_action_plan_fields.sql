ALTER TABLE "saved_workflows" ADD COLUMN "action_plan_status" varchar(20) DEFAULT 'not_started' NOT NULL;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "action_plan_data" jsonb;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "action_plan_error_message" text;


