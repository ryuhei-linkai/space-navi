-- AIメディア機能用のテーブルとカラム追加

-- curated_contents テーブルにカラム追加
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS ai_summary TEXT;
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS ai_action_points JSONB;
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS ai_relevance_tags JSONB;
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS ai_tool_tags JSONB;
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS source_type VARCHAR(20);
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS source_account VARCHAR(100);
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS original_content TEXT;
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS engagement_score INTEGER;
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS processed_at TIMESTAMP;
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS processing_status VARCHAR(20) DEFAULT 'pending';
ALTER TABLE curated_contents ADD COLUMN IF NOT EXISTS feed_source_id INTEGER;

-- URLにユニーク制約を追加（重複防止）
ALTER TABLE curated_contents DROP CONSTRAINT IF EXISTS curated_contents_url_unique;
ALTER TABLE curated_contents ADD CONSTRAINT curated_contents_url_unique UNIQUE (url);

-- ユーザーAIプロファイルテーブル
CREATE TABLE IF NOT EXISTS user_ai_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) UNIQUE,
  job_categories JSONB,
  job_description TEXT,
  ai_tools JSONB,
  ai_tools_other TEXT,
  interests JSONB,
  interests_other TEXT,
  purpose VARCHAR(50),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ユーザー記事インタラクションテーブル
CREATE TABLE IF NOT EXISTS user_article_interactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  article_id INTEGER NOT NULL REFERENCES curated_contents(id),
  is_read BOOLEAN DEFAULT FALSE,
  is_saved BOOLEAN DEFAULT FALSE,
  is_helpful BOOLEAN,
  read_at TIMESTAMP,
  saved_at TIMESTAMP,
  UNIQUE(user_id, article_id)
);

-- フィードソース管理テーブル
CREATE TABLE IF NOT EXISTS feed_sources (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  source_type VARCHAR(20) NOT NULL,
  feed_url TEXT,
  twitter_account VARCHAR(100),
  twitter_keywords JSONB,
  category VARCHAR(50),
  language VARCHAR(10) DEFAULT 'en',
  default_relevance_tags JSONB,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_fetched_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- feed_source_idの外部キー制約
DO $$ BEGIN
  ALTER TABLE curated_contents ADD CONSTRAINT fk_feed_source 
  FOREIGN KEY (feed_source_id) REFERENCES feed_sources(id);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- インデックス追加
CREATE INDEX IF NOT EXISTS idx_user_ai_profiles_user_id ON user_ai_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_article_interactions_user_id ON user_article_interactions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_article_interactions_article_id ON user_article_interactions(article_id);
CREATE INDEX IF NOT EXISTS idx_curated_contents_processing_status ON curated_contents(processing_status);
CREATE INDEX IF NOT EXISTS idx_curated_contents_published_at ON curated_contents(published_at);
CREATE INDEX IF NOT EXISTS idx_feed_sources_is_active ON feed_sources(is_active);


