ALTER TABLE "use_cases" ADD COLUMN IF NOT EXISTS "team_id" integer;
ALTER TABLE "use_cases" ADD COLUMN IF NOT EXISTS "status" varchar(20) DEFAULT 'private' NOT NULL;

DO $$ BEGIN
 ALTER TABLE "use_cases" ADD CONSTRAINT "use_cases_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "feed_sources" ADD COLUMN IF NOT EXISTS "team_id" integer;
ALTER TABLE "feed_sources" ADD COLUMN IF NOT EXISTS "status" varchar(20) DEFAULT 'published' NOT NULL;

DO $$ BEGIN
 ALTER TABLE "feed_sources" ADD CONSTRAINT "feed_sources_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
