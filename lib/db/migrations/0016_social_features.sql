-- ソーシャル機能とリレーションテーブルの追加

-- user_ai_profilesテーブルに業界フィールドを追加
ALTER TABLE "user_ai_profiles" ADD COLUMN "industry" varchar(50);

-- curated_contentsテーブルにEmbeddingカラムを追加（RAG検索用）
ALTER TABLE "curated_contents" ADD COLUMN IF NOT EXISTS "embedding" vector(1536);

-- いいね機能テーブル
CREATE TABLE IF NOT EXISTS "likes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"target_type" varchar(20) NOT NULL,
	"target_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

-- コメント機能テーブル
CREATE TABLE IF NOT EXISTS "comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"target_type" varchar(20) NOT NULL,
	"target_id" integer NOT NULL,
	"content" text NOT NULL,
	"is_public" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

-- ブックマーク機能テーブル
CREATE TABLE IF NOT EXISTS "bookmarks" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"target_type" varchar(20) NOT NULL,
	"target_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

-- 「自分も使っている」機能テーブル
CREATE TABLE IF NOT EXISTS "user_tool_usage" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"tool_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

-- 評価機能テーブル
CREATE TABLE IF NOT EXISTS "ratings" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"target_type" varchar(20) NOT NULL,
	"target_id" integer NOT NULL,
	"rating" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ratings_rating_check" CHECK ("rating" >= 1 AND "rating" <= 5)
);

-- 記事 × ツールのリレーションテーブル
CREATE TABLE IF NOT EXISTS "article_assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"article_id" integer NOT NULL,
	"asset_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

-- 記事 × ユースケースのリレーションテーブル
CREATE TABLE IF NOT EXISTS "article_use_cases" (
	"id" serial PRIMARY KEY NOT NULL,
	"article_id" integer NOT NULL,
	"use_case_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

-- 外部キー制約の追加
DO $$ BEGIN
 ALTER TABLE "likes" ADD CONSTRAINT "likes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "user_tool_usage" ADD CONSTRAINT "user_tool_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "user_tool_usage" ADD CONSTRAINT "user_tool_usage_tool_id_ai_assets_id_fk" FOREIGN KEY ("tool_id") REFERENCES "public"."ai_assets"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "ratings" ADD CONSTRAINT "ratings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "article_assets" ADD CONSTRAINT "article_assets_article_id_curated_contents_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."curated_contents"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "article_assets" ADD CONSTRAINT "article_assets_asset_id_ai_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."ai_assets"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "article_use_cases" ADD CONSTRAINT "article_use_cases_article_id_curated_contents_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."curated_contents"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "article_use_cases" ADD CONSTRAINT "article_use_cases_use_case_id_use_cases_id_fk" FOREIGN KEY ("use_case_id") REFERENCES "public"."use_cases"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

-- インデックスの作成
CREATE INDEX IF NOT EXISTS "idx_likes_target" ON "likes" USING btree ("target_type","target_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_likes_user_target" ON "likes" USING btree ("user_id","target_type","target_id");

CREATE INDEX IF NOT EXISTS "idx_comments_target" ON "comments" USING btree ("target_type","target_id");

CREATE INDEX IF NOT EXISTS "idx_bookmarks_user" ON "bookmarks" USING btree ("user_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_bookmarks_user_target" ON "bookmarks" USING btree ("user_id","target_type","target_id");

CREATE INDEX IF NOT EXISTS "idx_user_tool_usage_tool" ON "user_tool_usage" USING btree ("tool_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_user_tool_usage_user_tool" ON "user_tool_usage" USING btree ("user_id","tool_id");

CREATE INDEX IF NOT EXISTS "idx_ratings_target" ON "ratings" USING btree ("target_type","target_id");
CREATE UNIQUE INDEX IF NOT EXISTS "idx_ratings_user_target" ON "ratings" USING btree ("user_id","target_type","target_id");

CREATE INDEX IF NOT EXISTS "idx_article_assets_article" ON "article_assets" USING btree ("article_id");
CREATE INDEX IF NOT EXISTS "idx_article_assets_asset" ON "article_assets" USING btree ("asset_id");

CREATE INDEX IF NOT EXISTS "idx_article_use_cases_article" ON "article_use_cases" USING btree ("article_id");
CREATE INDEX IF NOT EXISTS "idx_article_use_cases_use_case" ON "article_use_cases" USING btree ("use_case_id");

