CREATE TABLE "ai_assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"asset_type" varchar(20) NOT NULL,
	"name" varchar(200) NOT NULL,
	"slug" varchar(200) NOT NULL,
	"short_description" text,
	"full_description" text,
	"provider_id" integer,
	"icon_url" text,
	"thumbnail_url" text,
	"official_url" text,
	"documentation_url" text,
	"type_specific_data" jsonb,
	"record_updated_at" timestamp DEFAULT now() NOT NULL,
	"source_last_checked_at" timestamp,
	"official_last_update_date" timestamp,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ai_assets_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "asset_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"asset_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"tag_type" varchar(50) NOT NULL,
	"description" text,
	"color" varchar(20),
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tags_name_unique" UNIQUE("name"),
	CONSTRAINT "tags_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "use_case_assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"use_case_id" integer NOT NULL,
	"asset_id" integer NOT NULL,
	"role" varchar(100),
	"is_required" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "use_case_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"use_case_id" integer NOT NULL,
	"label" varchar(200) NOT NULL,
	"url" text NOT NULL,
	"link_type" varchar(50),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "use_case_steps" (
	"id" serial PRIMARY KEY NOT NULL,
	"use_case_id" integer NOT NULL,
	"step_number" integer NOT NULL,
	"step_title" varchar(200) NOT NULL,
	"body_text" text NOT NULL,
	"sample_prompt" text,
	"input_example" text,
	"output_sample_url" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "use_case_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"use_case_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "use_cases" ALTER COLUMN "prompt" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "use_cases" ALTER COLUMN "execution_mode" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "slug" varchar(255);--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "short_description" text;--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "goal" text;--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "scenario_text" text;--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "expected_outcome" text;--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "difficulty" varchar(20);--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "estimated_time" varchar(100);--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "thumbnail_url" text;--> statement-breakpoint
ALTER TABLE "use_cases" ADD COLUMN "hero_image_url" text;--> statement-breakpoint
ALTER TABLE "ai_assets" ADD CONSTRAINT "ai_assets_provider_id_ai_assets_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."ai_assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_assets" ADD CONSTRAINT "ai_assets_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_tags" ADD CONSTRAINT "asset_tags_asset_id_ai_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."ai_assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_tags" ADD CONSTRAINT "asset_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_case_assets" ADD CONSTRAINT "use_case_assets_use_case_id_use_cases_id_fk" FOREIGN KEY ("use_case_id") REFERENCES "public"."use_cases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_case_assets" ADD CONSTRAINT "use_case_assets_asset_id_ai_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."ai_assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_case_links" ADD CONSTRAINT "use_case_links_use_case_id_use_cases_id_fk" FOREIGN KEY ("use_case_id") REFERENCES "public"."use_cases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_case_steps" ADD CONSTRAINT "use_case_steps_use_case_id_use_cases_id_fk" FOREIGN KEY ("use_case_id") REFERENCES "public"."use_cases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_case_tags" ADD CONSTRAINT "use_case_tags_use_case_id_use_cases_id_fk" FOREIGN KEY ("use_case_id") REFERENCES "public"."use_cases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_case_tags" ADD CONSTRAINT "use_case_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_cases" ADD CONSTRAINT "use_cases_slug_unique" UNIQUE("slug");