CREATE TABLE "file_stores" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"team_id" integer,
	"title" varchar(255) NOT NULL,
	"description" text,
	"thumbnail_url" text,
	"gemini_file_store_id" text,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store_added_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"store_id" integer NOT NULL,
	"source_type" varchar(20) NOT NULL,
	"source_id" integer NOT NULL,
	"generated_file_id" integer,
	"added_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store_agents" (
	"id" serial PRIMARY KEY NOT NULL,
	"store_id" integer NOT NULL,
	"agent_type" varchar(50) NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"config" jsonb,
	"execution_count" integer DEFAULT 0 NOT NULL,
	"last_executed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store_files" (
	"id" serial PRIMARY KEY NOT NULL,
	"store_id" integer NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"file_url" text,
	"file_type" varchar(50) NOT NULL,
	"file_size" integer NOT NULL,
	"gemini_file_id" text,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "file_stores" ADD CONSTRAINT "file_stores_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_stores" ADD CONSTRAINT "file_stores_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_added_items" ADD CONSTRAINT "store_added_items_store_id_file_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."file_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_added_items" ADD CONSTRAINT "store_added_items_generated_file_id_store_files_id_fk" FOREIGN KEY ("generated_file_id") REFERENCES "public"."store_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_agents" ADD CONSTRAINT "store_agents_store_id_file_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."file_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_files" ADD CONSTRAINT "store_files_store_id_file_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."file_stores"("id") ON DELETE cascade ON UPDATE no action;