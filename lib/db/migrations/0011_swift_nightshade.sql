CREATE TABLE "asset_relations" (
	"id" serial PRIMARY KEY NOT NULL,
	"asset_id" integer NOT NULL,
	"related_asset_id" integer NOT NULL,
	"relation_type" varchar(50),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "asset_relations" ADD CONSTRAINT "asset_relations_asset_id_ai_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."ai_assets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_relations" ADD CONSTRAINT "asset_relations_related_asset_id_ai_assets_id_fk" FOREIGN KEY ("related_asset_id") REFERENCES "public"."ai_assets"("id") ON DELETE no action ON UPDATE no action;