ALTER TABLE "saved_workflows" ADD COLUMN "pyramid_status" varchar(20) DEFAULT 'not_started' NOT NULL;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "pyramid_error_message" text;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "ai_suggestions_status" varchar(20) DEFAULT 'not_started' NOT NULL;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "ai_suggestions_data" jsonb;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "ai_suggestions_error_message" text;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "mapping_status" varchar(20) DEFAULT 'not_started' NOT NULL;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "mapping_data" jsonb;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "mapping_error_message" text;