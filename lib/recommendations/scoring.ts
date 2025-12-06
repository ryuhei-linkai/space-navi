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
import type { TargetType } from './service';

export interface BehaviorScore {
  id: number;
  name: string;
  score: number;
  likesCount: number;
  bookmarksCount: number;
  usageCount?: number;
  averageRating?: number;
  data?: any;
}

/**
 * 行動ベーススコアを計算
 * スコア = いいね数 × 0.3 + ブックマーク数 × 0.2 + 使用者数 × 0.3 + 平均評価 × 0.2
 */
export async function getBehaviorScores(
  targetType: TargetType,
  industry?: string | null
): Promise<BehaviorScore[]> {
  try {
    // 業界フィルタ用のユーザーIDリストを取得
    let industryUserIds: number[] | null = null;
    if (industry) {
      const industryUsers = await db
        .select({ userId: userAiProfiles.userId })
        .from(userAiProfiles)
        .where(eq(userAiProfiles.industry, industry));
      industryUserIds = industryUsers.map((u) => u.userId);

      if (industryUserIds.length === 0) {
        // 該当する業界のユーザーがいない場合は空配列を返す
        return [];
      }
    }

    if (targetType === 'tool') {
      return await getToolBehaviorScores(industryUserIds);
    } else if (targetType === 'article') {
      return await getArticleBehaviorScores(industryUserIds);
    } else if (targetType === 'use_case') {
      return await getUseCaseBehaviorScores(industryUserIds);
    }

    return [];
  } catch (error) {
    console.error('Get behavior scores error:', error);
    return [];
  }
}

/**
 * ツールの行動スコアを取得
 */
async function getToolBehaviorScores(
  industryUserIds: number[] | null
): Promise<BehaviorScore[]> {
  try {
    const query = sql`
      SELECT 
        a.id,
        a.name,
        COUNT(DISTINCT l.user_id) as likes_count,
        COUNT(DISTINCT b.user_id) as bookmarks_count,
        COUNT(DISTINCT u.user_id) as usage_count,
        COALESCE(AVG(r.rating), 0) as avg_rating,
        (
          COUNT(DISTINCT l.user_id) * 0.3 +
          COUNT(DISTINCT b.user_id) * 0.2 +
          COUNT(DISTINCT u.user_id) * 0.3 +
          COALESCE(AVG(r.rating), 0) * 0.2
        ) as behavior_score
      FROM ai_assets a
      LEFT JOIN likes l ON l.target_type = 'tool' AND l.target_id = a.id
        ${industryUserIds ? sql`AND l.user_id = ANY(${industryUserIds})` : sql``}
      LEFT JOIN bookmarks b ON b.target_type = 'tool' AND b.target_id = a.id
        ${industryUserIds ? sql`AND b.user_id = ANY(${industryUserIds})` : sql``}
      LEFT JOIN user_tool_usage u ON u.tool_id = a.id
        ${industryUserIds ? sql`AND u.user_id = ANY(${industryUserIds})` : sql``}
      LEFT JOIN ratings r ON r.target_type = 'tool' AND r.target_id = a.id
        ${industryUserIds ? sql`AND r.user_id = ANY(${industryUserIds})` : sql``}
      GROUP BY a.id, a.name
      HAVING COUNT(DISTINCT l.user_id) > 0 OR COUNT(DISTINCT b.user_id) > 0 OR COUNT(DISTINCT u.user_id) > 0
      ORDER BY behavior_score DESC
    `;

    const results = await db.execute(query);

    return (results as any[]).map((row) => ({
      id: row.id,
      name: row.name,
      score: parseFloat(row.behavior_score) || 0,
      likesCount: parseInt(row.likes_count) || 0,
      bookmarksCount: parseInt(row.bookmarks_count) || 0,
      usageCount: parseInt(row.usage_count) || 0,
      averageRating: parseFloat(row.avg_rating) || 0,
    }));
  } catch (error) {
    console.error('Get tool behavior scores error:', error);
    return [];
  }
}

/**
 * 記事の行動スコアを取得
 */
async function getArticleBehaviorScores(
  industryUserIds: number[] | null
): Promise<BehaviorScore[]> {
  try {
    const query = sql`
      SELECT 
        c.id,
        c.title as name,
        COUNT(DISTINCT l.user_id) as likes_count,
        COUNT(DISTINCT b.user_id) as bookmarks_count,
        0 as usage_count,
        0 as avg_rating,
        (
          COUNT(DISTINCT l.user_id) * 0.5 +
          COUNT(DISTINCT b.user_id) * 0.5
        ) as behavior_score
      FROM curated_contents c
      LEFT JOIN likes l ON l.target_type = 'article' AND l.target_id = c.id
        ${industryUserIds ? sql`AND l.user_id = ANY(${industryUserIds})` : sql``}
      LEFT JOIN bookmarks b ON b.target_type = 'article' AND b.target_id = c.id
        ${industryUserIds ? sql`AND b.user_id = ANY(${industryUserIds})` : sql``}
      GROUP BY c.id, c.title
      HAVING COUNT(DISTINCT l.user_id) > 0 OR COUNT(DISTINCT b.user_id) > 0
      ORDER BY behavior_score DESC
    `;

    const results = await db.execute(query);

    return (results as any[]).map((row) => ({
      id: row.id,
      name: row.name,
      score: parseFloat(row.behavior_score) || 0,
      likesCount: parseInt(row.likes_count) || 0,
      bookmarksCount: parseInt(row.bookmarks_count) || 0,
    }));
  } catch (error) {
    console.error('Get article behavior scores error:', error);
    return [];
  }
}

/**
 * ユースケースの行動スコアを取得
 */
async function getUseCaseBehaviorScores(
  industryUserIds: number[] | null
): Promise<BehaviorScore[]> {
  try {
    const query = sql`
      SELECT 
        uc.id,
        uc.title as name,
        COUNT(DISTINCT l.user_id) as likes_count,
        COUNT(DISTINCT b.user_id) as bookmarks_count,
        0 as usage_count,
        COALESCE(AVG(r.rating), 0) as avg_rating,
        (
          COUNT(DISTINCT l.user_id) * 0.3 +
          COUNT(DISTINCT b.user_id) * 0.3 +
          COALESCE(AVG(r.rating), 0) * 0.4
        ) as behavior_score
      FROM use_cases uc
      LEFT JOIN likes l ON l.target_type = 'use_case' AND l.target_id = uc.id
        ${industryUserIds ? sql`AND l.user_id = ANY(${industryUserIds})` : sql``}
      LEFT JOIN bookmarks b ON b.target_type = 'use_case' AND b.target_id = uc.id
        ${industryUserIds ? sql`AND b.user_id = ANY(${industryUserIds})` : sql``}
      LEFT JOIN ratings r ON r.target_type = 'use_case' AND r.target_id = uc.id
        ${industryUserIds ? sql`AND r.user_id = ANY(${industryUserIds})` : sql``}
      GROUP BY uc.id, uc.title
      HAVING COUNT(DISTINCT l.user_id) > 0 OR COUNT(DISTINCT b.user_id) > 0
      ORDER BY behavior_score DESC
    `;

    const results = await db.execute(query);

    return (results as any[]).map((row) => ({
      id: row.id,
      name: row.name,
      score: parseFloat(row.behavior_score) || 0,
      likesCount: parseInt(row.likes_count) || 0,
      bookmarksCount: parseInt(row.bookmarks_count) || 0,
      averageRating: parseFloat(row.avg_rating) || 0,
    }));
  } catch (error) {
    console.error('Get use case behavior scores error:', error);
    return [];
  }
}

