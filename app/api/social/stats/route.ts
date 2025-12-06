import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  likes,
  comments,
  bookmarks,
  userToolUsage,
  ratings,
  userAiProfiles,
} from '@/lib/db/schema';
import { eq, and, sql, inArray } from 'drizzle-orm';

// GET /api/social/stats - 統計情報を取得
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('targetType');
    const targetId = searchParams.get('targetId');
    const industry = searchParams.get('industry'); // 業界フィルタ（オプション）

    if (!targetType || !targetId) {
      return NextResponse.json(
        { error: 'Missing targetType or targetId' },
        { status: 400 }
      );
    }

    const targetIdNum = parseInt(targetId);

    // 業界フィルタ用のユーザーIDリストを取得
    let industryUserIds: number[] | null = null;
    if (industry) {
      const industryUsers = await db
        .select({ userId: userAiProfiles.userId })
        .from(userAiProfiles)
        .where(eq(userAiProfiles.industry, industry));
      industryUserIds = industryUsers.map((u) => u.userId);
    }

    // いいね数を取得
    const likesCountQuery = db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(likes)
      .where(
        and(
          eq(likes.targetType, targetType),
          eq(likes.targetId, targetIdNum),
          industryUserIds ? inArray(likes.userId, industryUserIds) : undefined
        )
      );
    const [{ count: likesCount }] = await likesCountQuery;

    // コメント数を取得
    const commentsCountQuery = db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(comments)
      .where(
        and(
          eq(comments.targetType, targetType),
          eq(comments.targetId, targetIdNum),
          industryUserIds ? inArray(comments.userId, industryUserIds) : undefined
        )
      );
    const [{ count: commentsCount }] = await commentsCountQuery;

    // ブックマーク数を取得
    const bookmarksCountQuery = db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.targetType, targetType),
          eq(bookmarks.targetId, targetIdNum),
          industryUserIds ? inArray(bookmarks.userId, industryUserIds) : undefined
        )
      );
    const [{ count: bookmarksCount }] = await bookmarksCountQuery;

    // 使用者数を取得（ツールのみ）
    let usageCount = 0;
    if (targetType === 'tool') {
      const usageCountQuery = db
        .select({ count: sql<number>`cast(count(*) as integer)` })
        .from(userToolUsage)
        .where(
          and(
            eq(userToolUsage.toolId, targetIdNum),
            industryUserIds ? inArray(userToolUsage.userId, industryUserIds) : undefined
          )
        );
      [{ count: usageCount }] = await usageCountQuery;
    }

    // 平均評価を取得（ツール・ユースケースのみ）
    let averageRating: number | null = null;
    let ratingsCount = 0;
    if (targetType === 'tool' || targetType === 'use_case') {
      const ratingStatsQuery = db
        .select({
          avg: sql<number>`cast(avg(${ratings.rating}) as real)`,
          count: sql<number>`cast(count(*) as integer)`,
        })
        .from(ratings)
        .where(
          and(
            eq(ratings.targetType, targetType),
            eq(ratings.targetId, targetIdNum),
            industryUserIds ? inArray(ratings.userId, industryUserIds) : undefined
          )
        );
      const [{ avg, count }] = await ratingStatsQuery;
      averageRating = avg || null;
      ratingsCount = count || 0;
    }

    return NextResponse.json({
      likesCount: likesCount || 0,
      commentsCount: commentsCount || 0,
      bookmarksCount: bookmarksCount || 0,
      usageCount: usageCount || 0,
      averageRating: averageRating ? Math.round(averageRating * 10) / 10 : null,
      ratingsCount: ratingsCount || 0,
      industry: industry || 'all',
    });
  } catch (error) {
    console.error('Get stats error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}


