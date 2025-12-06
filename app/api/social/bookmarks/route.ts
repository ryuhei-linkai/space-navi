import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { bookmarks, curatedContents, aiAssets, useCases } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';

// GET /api/social/bookmarks - ユーザーのブックマーク一覧を取得
export async function GET(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('type'); // 'article', 'tool', 'use_case', or null for all

    let query = db
      .select({
        id: bookmarks.id,
        targetType: bookmarks.targetType,
        targetId: bookmarks.targetId,
        createdAt: bookmarks.createdAt,
      })
      .from(bookmarks)
      .where(eq(bookmarks.userId, user.id))
      .orderBy(desc(bookmarks.createdAt));

    const userBookmarks = await query;

    // 各ブックマークの詳細情報を取得
    const bookmarksWithDetails = await Promise.all(
      userBookmarks
        .filter((b) => !targetType || b.targetType === targetType)
        .map(async (bookmark) => {
          let details = null;

          if (bookmark.targetType === 'article') {
            const [article] = await db
              .select()
              .from(curatedContents)
              .where(eq(curatedContents.id, bookmark.targetId))
              .limit(1);
            details = article;
          } else if (bookmark.targetType === 'tool') {
            const [tool] = await db
              .select()
              .from(aiAssets)
              .where(eq(aiAssets.id, bookmark.targetId))
              .limit(1);
            details = tool;
          } else if (bookmark.targetType === 'use_case') {
            const [useCase] = await db
              .select()
              .from(useCases)
              .where(eq(useCases.id, bookmark.targetId))
              .limit(1);
            details = useCase;
          }

          return {
            ...bookmark,
            details,
          };
        })
    );

    return NextResponse.json({ bookmarks: bookmarksWithDetails });
  } catch (error) {
    console.error('Get bookmarks error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

