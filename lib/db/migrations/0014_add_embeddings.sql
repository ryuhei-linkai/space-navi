-- マイグレーション: Embedding列の追加とpgvector有効化
-- 作成日: 2025-12-03
-- 目的: ハイブリッドRAG検索（セマンティック + キーワード）

-- pgvector拡張を有効化
CREATE EXTENSION IF NOT EXISTS vector;

-- use_casesテーブルにembeddingカラムを追加
ALTER TABLE use_cases 
ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- ai_assetsテーブルにembeddingカラムを追加
ALTER TABLE ai_assets 
ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- use_casesのIVFFlatインデックス作成（コサイン類似度）
CREATE INDEX IF NOT EXISTS use_cases_embedding_idx 
ON use_cases 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- ai_assetsのIVFFlatインデックス作成（コサイン類似度）
CREATE INDEX IF NOT EXISTS ai_assets_embedding_idx 
ON ai_assets 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- 全文検索用のGINインデックス作成（キーワード検索用）
CREATE INDEX IF NOT EXISTS use_cases_search_idx 
ON use_cases 
USING gin(to_tsvector('english', 
  COALESCE(title, '') || ' ' || 
  COALESCE(short_description, '') || ' ' || 
  COALESCE(goal, '')
));

CREATE INDEX IF NOT EXISTS ai_assets_search_idx 
ON ai_assets 
USING gin(to_tsvector('english', 
  COALESCE(name, '') || ' ' || 
  COALESCE(short_description, '') || ' ' || 
  COALESCE(full_description, '')
));

-- コメント追加
COMMENT ON COLUMN use_cases.embedding IS 'OpenAI Embedding vector (1536次元) for semantic search';
COMMENT ON COLUMN ai_assets.embedding IS 'OpenAI Embedding vector (1536次元) for semantic search';


