ALTER TABLE "ai_assets" DROP CONSTRAINT "ai_assets_provider_id_ai_assets_id_fk";
--> statement-breakpoint
ALTER TABLE "saved_workflows" ALTER COLUMN "workflow_data" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "status" varchar(20) DEFAULT 'completed' NOT NULL;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "is_unread" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "context" jsonb;--> statement-breakpoint
ALTER TABLE "saved_workflows" ADD COLUMN "error_message" text;