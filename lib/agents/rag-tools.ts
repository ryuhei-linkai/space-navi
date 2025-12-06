/**
 * RAG検索ツール（Function Calling用）
 * ハイブリッド検索: セマンティック検索 + キーワード検索
 */
import { tool } from '@openai/agents';
import { z } from 'zod';
import { db } from '@/lib/db/drizzle';
import { useCases, aiAssets, useCaseSteps, useCaseAssets } from '@/lib/db/schema';
import { eq, sql, and } from 'drizzle-orm';
import { generateEmbedding } from '@/lib/embeddings/service';

// ============================================
// ユースケース検索ツール
// ============================================

export const searchUseCasesTool = tool({
  name: 'search_use_cases',
  description: `
ユースケース広場から関連する事例を検索します。
セマンティック検索（意味ベース）とキーワード検索を組み合わせたハイブリッド検索で、
タスクの種類、業務内容、目的などから最適な事例を見つけます。

【使用タイミング】
- ユーザーのタスクに類似した事例を探したいとき
- 具体的な活用手順やプロンプト例を参考にしたいとき
- 特定の業務や職種に関連する事例を探したいとき
  `,
  parameters: z.object({
    query: z.string().describe('検索クエリ（自然文OK、例: 営業資料を作成する、コードレビューを効率化する）'),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).nullable().optional()
      .describe('難易度フィルター（オプション）'),
    limit: z.number().default(5).describe('取得件数（デフォルト: 5）'),
  }),
  
  async execute({ query, difficulty, limit }: { 
    query: string; 
    difficulty?: 'beginner' | 'intermediate' | 'advanced';
    limit?: number;
  }) {
    try {
      console.log(`[RAG] Searching use cases: "${query}"`);
      
      // 1. クエリをベクトル化
      const queryEmbedding = await generateEmbedding(query);
      const embeddingStr = `[${queryEmbedding.join(',')}]`;
      
      // 2. 難易度フィルター
      let difficultyFilter = '';
      if (difficulty) {
        difficultyFilter = `AND difficulty = '${difficulty}'`;
      }
      
      // 3. ハイブリッド検索（セマンティック + キーワード）
      const results = await db.execute(sql`
        WITH semantic AS (
          SELECT 
            id,
            (1 - (embedding <=> ${embeddingStr}::vector)) as semantic_score
          FROM use_cases
          WHERE embedding IS NOT NULL
            AND is_public = 1
            ${sql.raw(difficultyFilter)}
        ),
        keyword AS (
          SELECT 
            id,
            ts_rank(
              to_tsvector('english', 
                COALESCE(title, '') || ' ' || 
                COALESCE(short_description, '') || ' ' || 
                COALESCE(goal, '')
              ),
              plainto_tsquery('english', ${query})
            ) as keyword_score
          FROM use_cases
          WHERE is_public = 1
            ${sql.raw(difficultyFilter)}
        )
        SELECT 
          uc.id,
          uc.title,
          uc.short_description,
          uc.goal,
          uc.scenario_text,
          uc.expected_outcome,
          uc.difficulty,
          uc.estimated_time,
          COALESCE(s.semantic_score, 0) * 0.7 + COALESCE(k.keyword_score, 0) * 0.3 as combined_score
        FROM use_cases uc
        LEFT JOIN semantic s ON uc.id = s.id
        LEFT JOIN keyword k ON uc.id = k.id
        WHERE uc.is_public = 1
          ${sql.raw(difficultyFilter)}
          AND (s.semantic_score > 0.2 OR k.keyword_score > 0)
        ORDER BY combined_score DESC
        LIMIT ${limit || 5}
      `);
      
      // 4. 各ユースケースの詳細情報を取得
      const enrichedResults = await Promise.all(
        (results as any[]).map(async (row) => {
          // ステップを取得
          const steps = await db
            .select({
              stepNumber: useCaseSteps.stepNumber,
              stepTitle: useCaseSteps.stepTitle,
              bodyText: useCaseSteps.bodyText,
              samplePrompt: useCaseSteps.samplePrompt,
            })
            .from(useCaseSteps)
            .where(eq(useCaseSteps.useCaseId, row.id))
            .orderBy(useCaseSteps.stepNumber)
            .limit(3); // 最初の3ステップ
          
          // 関連ツールを取得
          const relatedAssets = await db
            .select({
              id: aiAssets.id,
              name: aiAssets.name,
              assetType: aiAssets.assetType,
              iconUrl: aiAssets.iconUrl,
            })
            .from(useCaseAssets)
            .innerJoin(aiAssets, eq(useCaseAssets.assetId, aiAssets.id))
            .where(eq(useCaseAssets.useCaseId, row.id))
            .limit(5);
          
          return {
            id: row.id,
            title: row.title,
            shortDescription: row.short_description,
            goal: row.goal,
            scenarioText: row.scenario_text,
            expectedOutcome: row.expected_outcome,
            difficulty: row.difficulty,
            estimatedTime: row.estimated_time,
            relevanceScore: Math.round(row.combined_score * 100) / 100,
            steps: steps.map(s => ({
              stepNumber: s.stepNumber,
              title: s.stepTitle,
              bodyText: s.bodyText,
              samplePrompt: s.samplePrompt,
            })),
            relatedTools: relatedAssets.map(a => ({
              id: a.id,
              name: a.name,
              assetType: a.assetType,
              iconUrl: a.iconUrl,
            })),
          };
        })
      );
      
      console.log(`[RAG] Found ${enrichedResults.length} use cases`);
      return JSON.stringify(enrichedResults);
    } catch (error: any) {
      console.error('[RAG] Use case search error:', error);
      throw new Error(`ユースケース検索に失敗しました: ${error.message}`);
    }
  },
});

// ============================================
// AIツール検索ツール
// ============================================

export const searchAiToolsTool = tool({
  name: 'search_ai_tools',
  description: `
AIツール広場から関連するツール・サービス・モデルを検索します。
セマンティック検索とキーワード検索のハイブリッド検索で、
タスクに最適なAIツールを見つけます。

【使用タイミング】
- タスクに適したAIツールを探したいとき
- 特定の機能を持つツールを探したいとき
- ユースケースで使われているツールの詳細を知りたいとき
  `,
  parameters: z.object({
    query: z.string().describe('検索クエリ（自然文OK、例: 文章を生成する、画像を作る、コードを書く）'),
    assetType: z.enum(['provider', 'service', 'model', 'tool', 'mcp_tool']).nullable().optional()
      .describe('アセットタイプフィルター（オプション）'),
    limit: z.number().default(8).describe('取得件数（デフォルト: 8）'),
  }),
  
  async execute({ query, assetType, limit }: {
    query: string;
    assetType?: 'provider' | 'service' | 'model' | 'tool' | 'mcp_tool';
    limit?: number;
  }) {
    try {
      console.log(`[RAG] Searching AI tools: "${query}"`);
      
      // 1. クエリをベクトル化
      const queryEmbedding = await generateEmbedding(query);
      const embeddingStr = `[${queryEmbedding.join(',')}]`;
      
      // 2. アセットタイプフィルター
      let assetTypeFilter = '';
      if (assetType) {
        assetTypeFilter = `AND asset_type = '${assetType}'`;
      }
      
      // 3. ハイブリッド検索
      const results = await db.execute(sql`
        WITH semantic AS (
          SELECT 
            id,
            (1 - (embedding <=> ${embeddingStr}::vector)) as semantic_score
          FROM ai_assets
          WHERE embedding IS NOT NULL
            AND is_active = true
            ${sql.raw(assetTypeFilter)}
        ),
        keyword AS (
          SELECT 
            id,
            ts_rank(
              to_tsvector('english', 
                COALESCE(name, '') || ' ' || 
                COALESCE(short_description, '') || ' ' || 
                COALESCE(full_description, '')
              ),
              plainto_tsquery('english', ${query})
            ) as keyword_score
          FROM ai_assets
          WHERE is_active = true
            ${sql.raw(assetTypeFilter)}
        )
        SELECT 
          a.id,
          a.name,
          a.asset_type,
          a.short_description,
          a.full_description,
          a.icon_url,
          a.official_url,
          a.documentation_url,
          COALESCE(s.semantic_score, 0) * 0.7 + COALESCE(k.keyword_score, 0) * 0.3 as combined_score
        FROM ai_assets a
        LEFT JOIN semantic s ON a.id = s.id
        LEFT JOIN keyword k ON a.id = k.id
        WHERE a.is_active = true
          ${sql.raw(assetTypeFilter)}
          AND (s.semantic_score > 0.2 OR k.keyword_score > 0)
        ORDER BY combined_score DESC
        LIMIT ${limit || 8}
      `);
      
      const enrichedResults = (results as any[]).map(row => ({
        id: row.id,
        name: row.name,
        assetType: row.asset_type,
        shortDescription: row.short_description,
        fullDescription: row.full_description,
        iconUrl: row.icon_url,
        officialUrl: row.official_url,
        documentationUrl: row.documentation_url,
        relevanceScore: Math.round(row.combined_score * 100) / 100,
      }));
      
      console.log(`[RAG] Found ${enrichedResults.length} AI tools`);
      return JSON.stringify(enrichedResults);
    } catch (error: any) {
      console.error('[RAG] AI tool search error:', error);
      throw new Error(`AIツール検索に失敗しました: ${error.message}`);
    }
  },
});

