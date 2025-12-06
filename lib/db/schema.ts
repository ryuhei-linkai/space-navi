import {
  pgTable,
  serial,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  customType,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// pgvector型のカスタム定義
const vector = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return 'vector(1536)';
  },
  toDriver(value: number[]): string {
    return JSON.stringify(value);
  },
  fromDriver(value: string): number[] {
    return JSON.parse(value);
  },
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: varchar('role', { length: 20 }).notNull().default('member'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  deletedAt: timestamp('deleted_at'),
});

export const teams = pgTable('teams', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  stripeCustomerId: text('stripe_customer_id').unique(),
  stripeSubscriptionId: text('stripe_subscription_id').unique(),
  stripeProductId: text('stripe_product_id'),
  planName: varchar('plan_name', { length: 50 }),
  subscriptionStatus: varchar('subscription_status', { length: 20 }),
});

export const teamMembers = pgTable('team_members', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  teamId: integer('team_id')
    .notNull()
    .references(() => teams.id),
  role: varchar('role', { length: 50 }).notNull(),
  joinedAt: timestamp('joined_at').notNull().defaultNow(),
});

export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  teamId: integer('team_id')
    .notNull()
    .references(() => teams.id),
  userId: integer('user_id').references(() => users.id),
  action: text('action').notNull(),
  timestamp: timestamp('timestamp').notNull().defaultNow(),
  ipAddress: varchar('ip_address', { length: 45 }),
});

export const invitations = pgTable('invitations', {
  id: serial('id').primaryKey(),
  teamId: integer('team_id')
    .notNull()
    .references(() => teams.id),
  email: varchar('email', { length: 255 }).notNull(),
  role: varchar('role', { length: 50 }).notNull(),
  invitedBy: integer('invited_by')
    .notNull()
    .references(() => users.id),
  invitedAt: timestamp('invited_at').notNull().defaultNow(),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
});

export const conversations = pgTable('conversations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  teamId: integer('team_id').references(() => teams.id),
  title: varchar('title', { length: 255 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id')
    .notNull()
    .references(() => conversations.id),
  role: varchar('role', { length: 20 }).notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ユースケース管理テーブル
export const useCases = pgTable('use_cases', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  
  // 基本情報
  title: varchar('title', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).unique(),
  shortDescription: text('short_description'), // 一行説明（カード表示用）
  description: text('description'), // 詳細説明（旧フィールド、互換性のため残す）
  
  // ユースケース詳細
  goal: text('goal'), // 何を改善／達成するユースケースか
  scenarioText: text('scenario_text'), // どんな状況・背景か
  expectedOutcome: text('expected_outcome'), // 目安の成果
  
  // 難易度・所要時間
  difficulty: varchar('difficulty', { length: 20 }), // 'beginner', 'intermediate', 'advanced'
  estimatedTime: varchar('estimated_time', { length: 100 }), // '15分', '1時間', など
  
  // メディア
  thumbnailUrl: text('thumbnail_url'), // カード用サムネイル
  heroImageUrl: text('hero_image_url'), // 詳細ページ用ヒーロー画像
  
  // 旧フィールド（互換性のため残す）
  prompt: text('prompt'), // サンプルプロンプト（後でuse_case_stepsに移行）
  context: text('context'), // JSON文字列として保存
  executionMode: varchar('execution_mode', { length: 20 }), // 'chat' or 'agent'
  
  // 公開設定
  isPublic: integer('is_public').notNull().default(0), // 0: private, 1: public
  teamId: integer('team_id').references(() => teams.id), // NULL: system global, Value: team specific
  status: varchar('status', { length: 20 }).notNull().default('private'), // 'published', 'pending', 'rejected', 'private'
  
  // RAG検索用（セマンティック検索）
  embedding: vector('embedding'), // OpenAI Embedding (1536次元)
  
  // システム
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ジョブ管理テーブル（非同期実行用）
export const jobs = pgTable('jobs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  conversationId: integer('conversation_id').references(() => conversations.id),
  status: varchar('status', { length: 20 }).notNull().default('pending'), // 'pending', 'running', 'completed', 'failed'
  executionMode: varchar('execution_mode', { length: 20 }).notNull(),
  prompt: text('prompt').notNull(),
  context: text('context'), // JSON文字列として保存
  progress: integer('progress').notNull().default(0), // 0-100
  result: text('result'), // JSON文字列として保存
  error: text('error'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const curatedContents = pgTable('curated_contents', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  summary: text('summary').notNull(),
  url: text('url').notNull().unique(),
  source: varchar('source', { length: 100 }),
  category: varchar('category', { length: 50 }).notNull(), // 'news', 'tool', 'case_study', 'tutorial'
  targetAudience: jsonb('target_audience').$type<string[]>(), // e.g. ['sales', 'dev']
  publishedAt: timestamp('published_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  isActive: boolean('is_active').notNull().default(true),
  // AI分析結果（拡張フィールド）
  aiSummary: text('ai_summary'), // AI生成の要約
  aiActionPoints: jsonb('ai_action_points').$type<string[]>(), // 活用ポイントのリスト
  aiRelevanceTags: jsonb('ai_relevance_tags').$type<string[]>(), // 関連する業務タグ
  aiToolTags: jsonb('ai_tool_tags').$type<string[]>(), // 関連するAIツールタグ
  // ソース情報
  sourceType: varchar('source_type', { length: 20 }), // 'rss', 'twitter', 'api'
  sourceAccount: varchar('source_account', { length: 100 }), // Twitterの場合のアカウント名
  thumbnailUrl: text('thumbnail_url'), // サムネイル画像URL
  originalContent: text('original_content'), // 元の本文
  // エンゲージメント（X用）
  engagementScore: integer('engagement_score'),
  // 処理状態
  processedAt: timestamp('processed_at'),
  processingStatus: varchar('processing_status', { length: 20 }).default('pending'), // 'pending', 'processing', 'completed', 'failed'
  feedSourceId: integer('feed_source_id'),
  // RAG検索用（セマンティック検索）
  embedding: vector('embedding'), // OpenAI Embedding (1536次元)
});

// ユーザーのAI活用プロファイル
export const userAiProfiles = pgTable('user_ai_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id)
    .unique(),
  // 業務情報
  jobCategories: jsonb('job_categories').$type<string[]>(), // ['sales', 'marketing']
  jobDescription: text('job_description'),
  // 使用AIツール
  aiTools: jsonb('ai_tools').$type<string[]>(), // ['chatgpt', 'claude', 'gemini']
  aiToolsOther: text('ai_tools_other'), // 自由入力
  // 関心トピック
  interests: jsonb('interests').$type<string[]>(), // ['prompt_engineering', 'automation']
  interestsOther: text('interests_other'),
  // 情報収集の目的
  purpose: varchar('purpose', { length: 50 }), // 'efficiency', 'new_business', 'skill_up', 'trend'
  // 業界情報
  industry: varchar('industry', { length: 50 }), // 'manufacturing', 'it', 'finance', 'retail', 'healthcare', 'education', 'other'
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ユーザーの記事インタラクション
export const userArticleInteractions = pgTable('user_article_interactions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  articleId: integer('article_id')
    .notNull()
    .references(() => curatedContents.id),
  // インタラクション種別
  isRead: boolean('is_read').default(false),
  isSaved: boolean('is_saved').default(false),
  isHelpful: boolean('is_helpful'), // 役に立った/立たなかった
  readAt: timestamp('read_at'),
  savedAt: timestamp('saved_at'),
});

// 情報ソース管理
export const feedSources = pgTable('feed_sources', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  sourceType: varchar('source_type', { length: 20 }).notNull(), // 'rss', 'twitter', 'api'
  // RSS用
  feedUrl: text('feed_url'),
  // Twitter用
  twitterAccount: varchar('twitter_account', { length: 100 }),
  twitterKeywords: jsonb('twitter_keywords').$type<string[]>(),
  // メタ情報
  category: varchar('category', { length: 50 }), // 'news', 'tool', 'blog'
  language: varchar('language', { length: 10 }).default('en'),
  defaultRelevanceTags: jsonb('default_relevance_tags').$type<string[]>(),
  teamId: integer('team_id').references(() => teams.id), // NULL: system global, Value: team specific
  status: varchar('status', { length: 20 }).notNull().default('published'), // 'published', 'pending', 'rejected'
  isActive: boolean('is_active').notNull().default(true),
  lastFetchedAt: timestamp('last_fetched_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const savedWorkflows = pgTable('saved_workflows', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  workflowData: jsonb('workflow_data'), // ReactFlow nodes & edges (nullable during generation)
  pyramidData: jsonb('pyramid_data'), // Pyramid nodes & edges
  
  // ワークフロー生成の状態
  status: varchar('status', { length: 20 }).notNull().default('completed'), // 'generating', 'completed', 'failed'
  isUnread: boolean('is_unread').notNull().default(true), // 未読フラグ
  context: jsonb('context'), // ヒアリング結果のコンテキスト（非同期生成用）
  errorMessage: text('error_message'), // エラー時のメッセージ
  
  // ピラミッド生成の状態
  pyramidStatus: varchar('pyramid_status', { length: 20 }).notNull().default('not_started'), // 'not_started', 'generating', 'completed', 'failed'
  pyramidErrorMessage: text('pyramid_error_message'),
  
  // AI活用提案の状態
  aiSuggestionsStatus: varchar('ai_suggestions_status', { length: 20 }).notNull().default('not_started'),
  aiSuggestionsData: jsonb('ai_suggestions_data'), // 生成された提案データ
  aiSuggestionsErrorMessage: text('ai_suggestions_error_message'),
  
  // タスク紐付けの状態
  mappingStatus: varchar('mapping_status', { length: 20 }).notNull().default('not_started'),
  mappingData: jsonb('mapping_data'), // マッピング結果
  mappingErrorMessage: text('mapping_error_message'),
  
  // アクションプラン生成の状態
  actionPlanStatus: varchar('action_plan_status', { length: 20 }).notNull().default('not_started'),
  actionPlanData: jsonb('action_plan_data'), // 3つのアクションプランデータ
  actionPlanErrorMessage: text('action_plan_error_message'),
  
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const difyApps = pgTable('dify_apps', {
  id: serial('id').primaryKey(),
  teamId: integer('team_id')
    .notNull()
    .references(() => teams.id),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  mcpEndpoint: text('mcp_endpoint'),
  tags: jsonb('tags').$type<string[]>(),
  createdBy: integer('created_by').references(() => users.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ============================================
// AIツール広場（AI Assets）
// ============================================

// AIアセット（Provider, Service, Model, Tool, MCP）
export const aiAssets = pgTable('ai_assets', {
  id: serial('id').primaryKey(),
  // 基本情報
  assetType: varchar('asset_type', { length: 20 }).notNull(), // 'provider', 'service', 'model', 'tool', 'mcp_tool'
  name: varchar('name', { length: 200 }).notNull(),
  slug: varchar('slug', { length: 200 }).notNull().unique(),
  shortDescription: text('short_description'),
  fullDescription: text('full_description'),
  
  // リレーション（外部キー制約はマイグレーションファイルに存在）
  providerId: integer('provider_id'), // Providerへの参照
  
  // メディア
  iconUrl: text('icon_url'),
  thumbnailUrl: text('thumbnail_url'),
  
  // リンク
  officialUrl: text('official_url'),
  documentationUrl: text('documentation_url'),
  
  // タイプ別の詳細情報（JSONB）
  typeSpecificData: jsonb('type_specific_data').$type<{
    // Provider用
    country?: string;
    
    // Service用
    requiresLogin?: boolean;
    hasApi?: boolean;
    supportedRegions?: string[];
    
    // Model用
    contextWindow?: number;
    modalities?: string[]; // ['text', 'image', 'audio', 'video']
    isApiOnly?: boolean;
    modelStatus?: string; // 'preview', 'GA', 'deprecated'
    
    // Tool用
    platforms?: string[]; // ['web', 'desktop', 'mobile', 'extension']
    hasFreePlan?: boolean;
    supportsJapanese?: boolean;
    
    // MCP Tool用
    mcpServerName?: string;
    repositoryUrl?: string;
    installCommand?: string;
  }>(),
  
  // 日付管理
  recordUpdatedAt: timestamp('record_updated_at').notNull().defaultNow(), // ハブ上での最終更新日
  sourceLastCheckedAt: timestamp('source_last_checked_at'), // 情報ソースを最後に確認した日
  officialLastUpdateDate: timestamp('official_last_update_date'), // 公式の大きなアップデート日
  
  // ステータス
  isActive: boolean('is_active').notNull().default(true),
  
  // RAG検索用（セマンティック検索）
  embedding: vector('embedding'), // OpenAI Embedding (1536次元)
  
  // システム
  createdBy: integer('created_by').references(() => users.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// タグマスター
export const tags = pgTable('tags', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  tagType: varchar('tag_type', { length: 50 }).notNull(), // 'use_case', 'role', 'tech', 'vendor', 'pricing', 'workflow_step', 'business_goal', 'industry', 'persona'
  description: text('description'),
  color: varchar('color', { length: 20 }), // UIでの表示色
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// AIアセット × タグ（多対多）
export const assetTags = pgTable('asset_tags', {
  id: serial('id').primaryKey(),
  assetId: integer('asset_id')
    .notNull()
    .references(() => aiAssets.id),
  tagId: integer('tag_id')
    .notNull()
    .references(() => tags.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// AIアセット × AIアセット（多対多リレーション）
export const assetRelations = pgTable('asset_relations', {
  id: serial('id').primaryKey(),
  assetId: integer('asset_id')
    .notNull()
    .references(() => aiAssets.id),
  relatedAssetId: integer('related_asset_id')
    .notNull()
    .references(() => aiAssets.id),
  relationType: varchar('relation_type', { length: 50 }), // 'uses', 'powered_by', 'integrates_with' など（任意）
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ============================================
// ユースケース広場（拡張版）
// ============================================

// ユースケース手順
export const useCaseSteps = pgTable('use_case_steps', {
  id: serial('id').primaryKey(),
  useCaseId: integer('use_case_id')
    .notNull()
    .references(() => useCases.id),
  stepNumber: integer('step_number').notNull(),
  stepTitle: varchar('step_title', { length: 200 }).notNull(),
  bodyText: text('body_text').notNull(),
  samplePrompt: text('sample_prompt'),
  inputExample: text('input_example'),
  outputSampleUrl: text('output_sample_url'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ユースケースリンク（外部リソース）
export const useCaseLinks = pgTable('use_case_links', {
  id: serial('id').primaryKey(),
  useCaseId: integer('use_case_id')
    .notNull()
    .references(() => useCases.id),
  label: varchar('label', { length: 200 }).notNull(),
  url: text('url').notNull(),
  linkType: varchar('link_type', { length: 50 }), // 'template', 'demo', 'video', 'doc'
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ユースケース × AIアセット（多対多）
export const useCaseAssets = pgTable('use_case_assets', {
  id: serial('id').primaryKey(),
  useCaseId: integer('use_case_id')
    .notNull()
    .references(() => useCases.id),
  assetId: integer('asset_id')
    .notNull()
    .references(() => aiAssets.id),
  role: varchar('role', { length: 100 }), // 'primary_model', 'orchestrator_service', 'editor_tool', 'mcp_tool'
  isRequired: boolean('is_required').notNull().default(true),
  notes: text('notes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ユースケース × タグ（多対多）
export const useCaseTags = pgTable('use_case_tags', {
  id: serial('id').primaryKey(),
  useCaseId: integer('use_case_id')
    .notNull()
    .references(() => useCases.id),
  tagId: integer('tag_id')
    .notNull()
    .references(() => tags.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ============================================
// ソーシャル機能テーブル
// ============================================

// いいね機能
export const likes = pgTable('likes', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  targetType: varchar('target_type', { length: 20 }).notNull(), // 'article', 'tool', 'use_case', 'comment'
  targetId: integer('target_id').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// コメント機能
export const comments = pgTable('comments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  targetType: varchar('target_type', { length: 20 }).notNull(), // 'article', 'tool', 'use_case'
  targetId: integer('target_id').notNull(),
  content: text('content').notNull(),
  isPublic: boolean('is_public').notNull().default(true), // 全体公開 or チーム内のみ
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ブックマーク機能
export const bookmarks = pgTable('bookmarks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  targetType: varchar('target_type', { length: 20 }).notNull(), // 'article', 'tool', 'use_case'
  targetId: integer('target_id').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// 「自分も使っている」機能
export const userToolUsage = pgTable('user_tool_usage', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  toolId: integer('tool_id')
    .notNull()
    .references(() => aiAssets.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// 評価機能
export const ratings = pgTable('ratings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  targetType: varchar('target_type', { length: 20 }).notNull(), // 'tool', 'use_case'
  targetId: integer('target_id').notNull(),
  rating: integer('rating').notNull(), // 1-5
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ============================================
// リレーションテーブル（記事 × ツール × ユースケース）
// ============================================

// 記事 × ツール
export const articleAssets = pgTable('article_assets', {
  id: serial('id').primaryKey(),
  articleId: integer('article_id')
    .notNull()
    .references(() => curatedContents.id),
  assetId: integer('asset_id')
    .notNull()
    .references(() => aiAssets.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// 記事 × ユースケース
export const articleUseCases = pgTable('article_use_cases', {
  id: serial('id').primaryKey(),
  articleId: integer('article_id')
    .notNull()
    .references(() => curatedContents.id),
  useCaseId: integer('use_case_id')
    .notNull()
    .references(() => useCases.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const teamsRelations = relations(teams, ({ many }) => ({
  teamMembers: many(teamMembers),
  activityLogs: many(activityLogs),
  invitations: many(invitations),
  difyApps: many(difyApps),
}));

export const usersRelations = relations(users, ({ many }) => ({
  teamMembers: many(teamMembers),
  invitationsSent: many(invitations),
}));

export const invitationsRelations = relations(invitations, ({ one }) => ({
  team: one(teams, {
    fields: [invitations.teamId],
    references: [teams.id],
  }),
  invitedBy: one(users, {
    fields: [invitations.invitedBy],
    references: [users.id],
  }),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  user: one(users, {
    fields: [teamMembers.userId],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [teamMembers.teamId],
    references: [teams.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  team: one(teams, {
    fields: [activityLogs.teamId],
    references: [teams.id],
  }),
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  user: one(users, {
    fields: [conversations.userId],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [conversations.teamId],
    references: [teams.id],
  }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
}));

export const useCasesRelations = relations(useCases, ({ one, many }) => ({
  user: one(users, {
    fields: [useCases.userId],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [useCases.teamId],
    references: [teams.id],
  }),
  steps: many(useCaseSteps),
  links: many(useCaseLinks),
  useCaseAssets: many(useCaseAssets),
  useCaseTags: many(useCaseTags),
  articleUseCases: many(articleUseCases),
}));

export const jobsRelations = relations(jobs, ({ one }) => ({
  user: one(users, {
    fields: [jobs.userId],
    references: [users.id],
  }),
  conversation: one(conversations, {
    fields: [jobs.conversationId],
    references: [conversations.id],
  }),
}));

export const difyAppsRelations = relations(difyApps, ({ one }) => ({
  team: one(teams, {
    fields: [difyApps.teamId],
    references: [teams.id],
  }),
  creator: one(users, {
    fields: [difyApps.createdBy],
    references: [users.id],
  }),
}));

export const userAiProfilesRelations = relations(userAiProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userAiProfiles.userId],
    references: [users.id],
  }),
}));

export const userArticleInteractionsRelations = relations(userArticleInteractions, ({ one }) => ({
  user: one(users, {
    fields: [userArticleInteractions.userId],
    references: [users.id],
  }),
  article: one(curatedContents, {
    fields: [userArticleInteractions.articleId],
    references: [curatedContents.id],
  }),
}));

export const feedSourcesRelations = relations(feedSources, ({ many, one }) => ({
  contents: many(curatedContents),
  team: one(teams, {
    fields: [feedSources.teamId],
    references: [teams.id],
  }),
}));

export const curatedContentsRelations = relations(curatedContents, ({ one, many }) => ({
  feedSource: one(feedSources, {
    fields: [curatedContents.feedSourceId],
    references: [feedSources.id],
  }),
  interactions: many(userArticleInteractions),
  articleAssets: many(articleAssets),
  articleUseCases: many(articleUseCases),
}));

export const savedWorkflowsRelations = relations(savedWorkflows, ({ one }) => ({
  user: one(users, {
    fields: [savedWorkflows.userId],
    references: [users.id],
  }),
}));

export const aiAssetsRelations = relations(aiAssets, ({ one, many }) => ({
  provider: one(aiAssets, {
    fields: [aiAssets.providerId],
    references: [aiAssets.id],
  }),
  assetTags: many(assetTags),
  useCaseAssets: many(useCaseAssets),
  articleAssets: many(articleAssets),
  userToolUsage: many(userToolUsage),
  assetRelations: many(assetRelations, { relationName: 'assetRelations' }),
  relatedToAssets: many(assetRelations, { relationName: 'relatedToAssets' }),
  creator: one(users, {
    fields: [aiAssets.createdBy],
    references: [users.id],
  }),
}));

export const assetRelationsRelations = relations(assetRelations, ({ one }) => ({
  asset: one(aiAssets, {
    fields: [assetRelations.assetId],
    references: [aiAssets.id],
    relationName: 'assetRelations',
  }),
  relatedAsset: one(aiAssets, {
    fields: [assetRelations.relatedAssetId],
    references: [aiAssets.id],
    relationName: 'relatedToAssets',
  }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  assetTags: many(assetTags),
  useCaseTags: many(useCaseTags),
}));

export const assetTagsRelations = relations(assetTags, ({ one }) => ({
  asset: one(aiAssets, {
    fields: [assetTags.assetId],
    references: [aiAssets.id],
  }),
  tag: one(tags, {
    fields: [assetTags.tagId],
    references: [tags.id],
  }),
}));

export const useCaseStepsRelations = relations(useCaseSteps, ({ one }) => ({
  useCase: one(useCases, {
    fields: [useCaseSteps.useCaseId],
    references: [useCases.id],
  }),
}));

export const useCaseLinksRelations = relations(useCaseLinks, ({ one }) => ({
  useCase: one(useCases, {
    fields: [useCaseLinks.useCaseId],
    references: [useCases.id],
  }),
}));

export const useCaseAssetsRelations = relations(useCaseAssets, ({ one }) => ({
  useCase: one(useCases, {
    fields: [useCaseAssets.useCaseId],
    references: [useCases.id],
  }),
  asset: one(aiAssets, {
    fields: [useCaseAssets.assetId],
    references: [aiAssets.id],
  }),
}));

export const useCaseTagsRelations = relations(useCaseTags, ({ one }) => ({
  useCase: one(useCases, {
    fields: [useCaseTags.useCaseId],
    references: [useCases.id],
  }),
  tag: one(tags, {
    fields: [useCaseTags.tagId],
    references: [tags.id],
  }),
}));

// ソーシャル機能のリレーション
export const likesRelations = relations(likes, ({ one }) => ({
  user: one(users, {
    fields: [likes.userId],
    references: [users.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
}));

export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  user: one(users, {
    fields: [bookmarks.userId],
    references: [users.id],
  }),
}));

export const userToolUsageRelations = relations(userToolUsage, ({ one }) => ({
  user: one(users, {
    fields: [userToolUsage.userId],
    references: [users.id],
  }),
  tool: one(aiAssets, {
    fields: [userToolUsage.toolId],
    references: [aiAssets.id],
  }),
}));

export const ratingsRelations = relations(ratings, ({ one }) => ({
  user: one(users, {
    fields: [ratings.userId],
    references: [users.id],
  }),
}));

export const articleAssetsRelations = relations(articleAssets, ({ one }) => ({
  article: one(curatedContents, {
    fields: [articleAssets.articleId],
    references: [curatedContents.id],
  }),
  asset: one(aiAssets, {
    fields: [articleAssets.assetId],
    references: [aiAssets.id],
  }),
}));

export const articleUseCasesRelations = relations(articleUseCases, ({ one }) => ({
  article: one(curatedContents, {
    fields: [articleUseCases.articleId],
    references: [curatedContents.id],
  }),
  useCase: one(useCases, {
    fields: [articleUseCases.useCaseId],
    references: [useCases.id],
  }),
}));

// ============================================
// TABI機能（Fileストア）
// ============================================

// Fileストア（NotebookLM形式のナレッジカード）
export const fileStores = pgTable('file_stores', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id),
  teamId: integer('team_id').references(() => teams.id),
  
  // 基本情報
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  thumbnailUrl: text('thumbnail_url'),
  
  // Gemini File Store ID
  geminiFileStoreId: text('gemini_file_store_id'),
  
  // ステータス
  status: varchar('status', { length: 20 }).notNull().default('active'), // 'active', 'archived'
  
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// Fileストアにアップロードされたファイル
export const storeFiles = pgTable('store_files', {
  id: serial('id').primaryKey(),
  storeId: integer('store_id')
    .notNull()
    .references(() => fileStores.id, { onDelete: 'cascade' }),
  
  // ファイル情報
  fileName: varchar('file_name', { length: 255 }).notNull(),
  fileUrl: text('file_url'), // ローカル保存先URL（オプション）
  fileType: varchar('file_type', { length: 50 }).notNull(), // 'pdf', 'docx', 'txt', 'pptx', 'xlsx'
  fileSize: integer('file_size').notNull(), // バイト数
  
  // Gemini File ID
  geminiFileId: text('gemini_file_id'),
  
  uploadedAt: timestamp('uploaded_at').notNull().defaultNow(),
});

// Fileストアの個別エージェント
export const storeAgents = pgTable('store_agents', {
  id: serial('id').primaryKey(),
  storeId: integer('store_id')
    .notNull()
    .references(() => fileStores.id, { onDelete: 'cascade' }),
  
  // エージェント情報
  agentType: varchar('agent_type', { length: 50 }).notNull(), // 'slide', 'infographic', 'quiz', 'summary', 'report'
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  
  // 設定（JSON）
  config: jsonb('config').$type<{
    outputFormat?: string;
    language?: string;
    detailLevel?: string;
  }>(),
  
  // 実行統計
  executionCount: integer('execution_count').notNull().default(0),
  lastExecutedAt: timestamp('last_executed_at'),
  
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// メディア/ツールからTABIに追加されたナレッジ
export const storeAddedItems = pgTable('store_added_items', {
  id: serial('id').primaryKey(),
  storeId: integer('store_id')
    .notNull()
    .references(() => fileStores.id, { onDelete: 'cascade' }),
  
  // ソース情報
  sourceType: varchar('source_type', { length: 20 }).notNull(), // 'article', 'tool', 'use_case'
  sourceId: integer('source_id').notNull(),
  
  // 追加時に生成されたファイルID
  generatedFileId: integer('generated_file_id').references(() => storeFiles.id),
  
  addedAt: timestamp('added_at').notNull().defaultNow(),
});

// リレーション定義
export const fileStoresRelations = relations(fileStores, ({ one, many }) => ({
  user: one(users, {
    fields: [fileStores.userId],
    references: [users.id],
  }),
  team: one(teams, {
    fields: [fileStores.teamId],
    references: [teams.id],
  }),
  files: many(storeFiles),
  agents: many(storeAgents),
  addedItems: many(storeAddedItems),
}));

export const storeFilesRelations = relations(storeFiles, ({ one }) => ({
  store: one(fileStores, {
    fields: [storeFiles.storeId],
    references: [fileStores.id],
  }),
}));

export const storeAgentsRelations = relations(storeAgents, ({ one }) => ({
  store: one(fileStores, {
    fields: [storeAgents.storeId],
    references: [fileStores.id],
  }),
}));

export const storeAddedItemsRelations = relations(storeAddedItems, ({ one }) => ({
  store: one(fileStores, {
    fields: [storeAddedItems.storeId],
    references: [fileStores.id],
  }),
  generatedFile: one(storeFiles, {
    fields: [storeAddedItems.generatedFileId],
    references: [storeFiles.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Team = typeof teams.$inferSelect;
export type NewTeam = typeof teams.$inferInsert;
export type TeamMember = typeof teamMembers.$inferSelect;
export type NewTeamMember = typeof teamMembers.$inferInsert;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type NewActivityLog = typeof activityLogs.$inferInsert;
export type Invitation = typeof invitations.$inferSelect;
export type NewInvitation = typeof invitations.$inferInsert;
export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
export type UseCase = typeof useCases.$inferSelect;
export type NewUseCase = typeof useCases.$inferInsert;
export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
export type CuratedContent = typeof curatedContents.$inferSelect;
export type NewCuratedContent = typeof curatedContents.$inferInsert;
export type DifyApp = typeof difyApps.$inferSelect;
export type NewDifyApp = typeof difyApps.$inferInsert;
export type UserAiProfile = typeof userAiProfiles.$inferSelect;
export type NewUserAiProfile = typeof userAiProfiles.$inferInsert;
export type UserArticleInteraction = typeof userArticleInteractions.$inferSelect;
export type NewUserArticleInteraction = typeof userArticleInteractions.$inferInsert;
export type FeedSource = typeof feedSources.$inferSelect;
export type NewFeedSource = typeof feedSources.$inferInsert;
export type SavedWorkflow = typeof savedWorkflows.$inferSelect;
export type NewSavedWorkflow = typeof savedWorkflows.$inferInsert;
export type AiAsset = typeof aiAssets.$inferSelect;
export type NewAiAsset = typeof aiAssets.$inferInsert;
export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;
export type AssetTag = typeof assetTags.$inferSelect;
export type NewAssetTag = typeof assetTags.$inferInsert;
export type UseCaseStep = typeof useCaseSteps.$inferSelect;
export type NewUseCaseStep = typeof useCaseSteps.$inferInsert;
export type UseCaseLink = typeof useCaseLinks.$inferSelect;
export type NewUseCaseLink = typeof useCaseLinks.$inferInsert;
export type UseCaseAsset = typeof useCaseAssets.$inferSelect;
export type NewUseCaseAsset = typeof useCaseAssets.$inferInsert;
export type UseCaseTag = typeof useCaseTags.$inferSelect;
export type NewUseCaseTag = typeof useCaseTags.$inferInsert;
export type AssetRelation = typeof assetRelations.$inferSelect;
export type NewAssetRelation = typeof assetRelations.$inferInsert;
export type Like = typeof likes.$inferSelect;
export type NewLike = typeof likes.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;
export type Bookmark = typeof bookmarks.$inferSelect;
export type NewBookmark = typeof bookmarks.$inferInsert;
export type UserToolUsage = typeof userToolUsage.$inferSelect;
export type NewUserToolUsage = typeof userToolUsage.$inferInsert;
export type Rating = typeof ratings.$inferSelect;
export type NewRating = typeof ratings.$inferInsert;
export type ArticleAsset = typeof articleAssets.$inferSelect;
export type NewArticleAsset = typeof articleAssets.$inferInsert;
export type ArticleUseCase = typeof articleUseCases.$inferSelect;
export type NewArticleUseCase = typeof articleUseCases.$inferInsert;
export type FileStore = typeof fileStores.$inferSelect;
export type NewFileStore = typeof fileStores.$inferInsert;
export type StoreFile = typeof storeFiles.$inferSelect;
export type NewStoreFile = typeof storeFiles.$inferInsert;
export type StoreAgent = typeof storeAgents.$inferSelect;
export type NewStoreAgent = typeof storeAgents.$inferInsert;
export type StoreAddedItem = typeof storeAddedItems.$inferSelect;
export type NewStoreAddedItem = typeof storeAddedItems.$inferInsert;
export type TeamDataWithMembers = Team & {
  teamMembers: (TeamMember & {
    user: Pick<User, 'id' | 'name' | 'email'>;
  })[];
};

export enum ActivityType {
  SIGN_UP = 'SIGN_UP',
  SIGN_IN = 'SIGN_IN',
  SIGN_OUT = 'SIGN_OUT',
  UPDATE_PASSWORD = 'UPDATE_PASSWORD',
  DELETE_ACCOUNT = 'DELETE_ACCOUNT',
  UPDATE_ACCOUNT = 'UPDATE_ACCOUNT',
  CREATE_TEAM = 'CREATE_TEAM',
  REMOVE_TEAM_MEMBER = 'REMOVE_TEAM_MEMBER',
  INVITE_TEAM_MEMBER = 'INVITE_TEAM_MEMBER',
  ACCEPT_INVITATION = 'ACCEPT_INVITATION',
}
