import { db } from '@/lib/db/drizzle';
import {
  aiAssets,
  curatedContents,
  useCases,
  likes,
  bookmarks,
  userToolUsage,
  ratings,
  userAiProfiles,
} from '@/lib/db/schema';
import { eq, sql, inArray, and } from 'drizzle-orm';
import { getBehaviorScores } from './scoring';
import { getCachedData, setCachedData } from './cache';

export type TargetType = 'tool' | 'article' | 'use_case';

export interface RecommendationResult {
  id: number;
  name?: string;
  title?: string;
  finalScore: number;
  contentSimilarity: number;
  behaviorScore: number;
  data: any;
}

/**
 * ハイブリッドレコメンド（コンテンツベース30% + 行動ベース70%）
 */
export async function getHybridRecommendations(
  userId: number,
  targetType: TargetType,
  currentItemId?: number,
  limit: number = 10
): Promise<RecommendationResult[]> {
  try {
    // ユーザープロファイルを取得
    const [userProfile] = await db
      .select()
      .from(userAiProfiles)
      .where(eq(userAiProfiles.userId, userId))
      .limit(1);

    const industry = userProfile?.industry || null;

    // キャッシュキーを生成
    const cacheKey = `recommendations:${targetType}:${currentItemId || 'general'}:${industry || 'all'}:${limit}`;
    
    // キャッシュをチェック
    const cached = await getCachedData<RecommendationResult[]>(cacheKey);
    if (cached) {
      return cached;
    }

    let recommendations: RecommendationResult[] = [];

    if (currentItemId) {
      // コンテンツベース類似度を取得（pgvector）
      recommendations = await getContentBasedRecommendations(
        targetType,
        currentItemId,
        limit * 5 // より多くの候補を取得
      );
    } else {
      // currentItemIdがない場合は全てを候補に
      recommendations = await getAllItems(targetType, limit * 5);
    }

    // 行動スコアを取得
    const behaviorScores = await getBehaviorScores(targetType, industry);

    // ハイブリッドスコアを計算
    const finalRecommendations = recommendations.map((item) => {
      const behaviorScore =
        behaviorScores.find((b) => b.id === item.id)?.score || 0;
      const contentSimilarity = item.contentSimilarity || 0;
      const finalScore = contentSimilarity * 0.3 + behaviorScore * 0.7;

      return {
        ...item,
        behaviorScore,
        finalScore,
      };
    });

    // スコア順にソート
    const sortedRecommendations = finalRecommendations
      .sort((a, b) => b.finalScore - a.finalScore)
      .slice(0, limit);

    // キャッシュに保存（10分）
    await setCachedData(cacheKey, sortedRecommendations, 600);

    return sortedRecommendations;
  } catch (error) {
    console.error('Hybrid recommendations error:', error);
    return [];
  }
}

/**
 * コンテンツベース類似度を取得（pgvector）
 */
export async function getContentBasedRecommendations(
  targetType: TargetType,
  currentItemId: number,
  limit: number = 50
): Promise<RecommendationResult[]> {
  try {
    if (targetType === 'tool') {
      const results = await db.execute(sql`
        SELECT 
          id, 
          name,
          short_description,
          icon_url,
          1 - (embedding <=> (SELECT embedding FROM ai_assets WHERE id = ${currentItemId})) as content_similarity
        FROM ai_assets
        WHERE id != ${currentItemId} AND embedding IS NOT NULL
        ORDER BY content_similarity DESC
        LIMIT ${limit}
      `);

      return (results as any[]).map((row) => ({
        id: row.id,
        name: row.name,
        contentSimilarity: row.content_similarity || 0,
        behaviorScore: 0,
        finalScore: 0,
        data: row,
      }));
    } else if (targetType === 'article') {
      const results = await db.execute(sql`
        SELECT 
          id, 
          title,
          summary,
          thumbnail_url,
          1 - (embedding <=> (SELECT embedding FROM curated_contents WHERE id = ${currentItemId})) as content_similarity
        FROM curated_contents
        WHERE id != ${currentItemId} AND embedding IS NOT NULL
        ORDER BY content_similarity DESC
        LIMIT ${limit}
      `);

      return (results as any[]).map((row) => ({
        id: row.id,
        title: row.title,
        contentSimilarity: row.content_similarity || 0,
        behaviorScore: 0,
        finalScore: 0,
        data: row,
      }));
    } else if (targetType === 'use_case') {
      const results = await db.execute(sql`
        SELECT 
          id, 
          title,
          short_description,
          thumbnail_url,
          1 - (embedding <=> (SELECT embedding FROM use_cases WHERE id = ${currentItemId})) as content_similarity
        FROM use_cases
        WHERE id != ${currentItemId} AND embedding IS NOT NULL
        ORDER BY content_similarity DESC
        LIMIT ${limit}
      `);

      return (results as any[]).map((row) => ({
        id: row.id,
        title: row.title,
        contentSimilarity: row.content_similarity || 0,
        behaviorScore: 0,
        finalScore: 0,
        data: row,
      }));
    }

    return [];
  } catch (error) {
    console.error('Content-based recommendations error:', error);
    return [];
  }
}

/**
 * 全てのアイテムを取得（currentItemIdがない場合）
 */
async function getAllItems(
  targetType: TargetType,
  limit: number
): Promise<RecommendationResult[]> {
  try {
    if (targetType === 'tool') {
      const tools = await db.select().from(aiAssets).limit(limit);
      return tools.map((tool) => ({
        id: tool.id,
        name: tool.name,
        contentSimilarity: 0,
        behaviorScore: 0,
        finalScore: 0,
        data: tool,
      }));
    } else if (targetType === 'article') {
      const articles = await db.select().from(curatedContents).limit(limit);
      return articles.map((article) => ({
        id: article.id,
        title: article.title,
        contentSimilarity: 0,
        behaviorScore: 0,
        finalScore: 0,
        data: article,
      }));
    } else if (targetType === 'use_case') {
      const cases = await db.select().from(useCases).limit(limit);
      return cases.map((useCase) => ({
        id: useCase.id,
        title: useCase.title,
        contentSimilarity: 0,
        behaviorScore: 0,
        finalScore: 0,
        data: useCase,
      }));
    }

    return [];
  } catch (error) {
    console.error('Get all items error:', error);
    return [];
  }
}

/**
 * 人気アイテムを取得（コールドスタート対策）
 */
export async function getPopularItems(
  targetType: TargetType,
  limit: number = 10,
  industry?: string | null
): Promise<RecommendationResult[]> {
  try {
    const behaviorScores = await getBehaviorScores(targetType, industry);
    
    return behaviorScores
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((item) => ({
        id: item.id,
        name: item.name,
        title: item.name,
        contentSimilarity: 0,
        behaviorScore: item.score,
        finalScore: item.score,
        data: item.data,
      }));
  } catch (error) {
    console.error('Get popular items error:', error);
    return [];
  }
}

/**
 * コールドスタート対策付きレコメンド
 */
export async function getRecommendationsWithFallback(
  userId: number,
  targetType: TargetType,
  currentItemId?: number,
  limit: number = 10
): Promise<RecommendationResult[]> {
  try {
    // 1. ハイブリッドレコメンドを試す
    let recommendations = await getHybridRecommendations(
      userId,
      targetType,
      currentItemId,
      limit
    );

    // 2. 結果が少ない場合は人気順をフォールバック
    if (recommendations.length < limit / 2) {
      const [userProfile] = await db
        .select()
        .from(userAiProfiles)
        .where(eq(userAiProfiles.userId, userId))
        .limit(1);

      const popular = await getPopularItems(
        targetType,
        limit,
        userProfile?.industry
      );
      
      // 重複を避けて追加
      const existingIds = new Set(recommendations.map((r) => r.id));
      const newPopular = popular.filter((p) => !existingIds.has(p.id));
      recommendations = [...recommendations, ...newPopular].slice(0, limit);
    }

    // 3. それでも少ない場合はコンテンツベースのみ
    if (recommendations.length < limit / 2 && currentItemId) {
      const contentBased = await getContentBasedRecommendations(
        targetType,
        currentItemId,
        limit
      );
      
      const existingIds = new Set(recommendations.map((r) => r.id));
      const newContentBased = contentBased.filter((c) => !existingIds.has(c.id));
      recommendations = [...recommendations, ...newContentBased].slice(0, limit);
    }

    return recommendations;
  } catch (error) {
    console.error('Recommendations with fallback error:', error);
    return [];
  }
}

