import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { likes, comments, bookmarks, userToolUsage, ratings } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

// POST /api/social - ソーシャルアクションの処理
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, targetType, targetId, content, rating, isPublic } = body;

    switch (action) {
      case 'like':
        return await handleLike(user.id, targetType, targetId);
      
      case 'comment':
        return await handleComment(user.id, targetType, targetId, content, isPublic);
      
      case 'bookmark':
        return await handleBookmark(user.id, targetType, targetId);
      
      case 'usage':
        return await handleToolUsage(user.id, targetId);
      
      case 'rating':
        return await handleRating(user.id, targetType, targetId, rating);
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Social action error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/social - ユーザーのソーシャルデータを取得
export async function GET(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('targetType');
    const targetId = searchParams.get('targetId');

    if (!targetType || !targetId) {
      return NextResponse.json(
        { error: 'Missing targetType or targetId' },
        { status: 400 }
      );
    }

    const targetIdNum = parseInt(targetId);

    // ユーザーのインタラクション状態を取得
    const [userLike] = await db
      .select()
      .from(likes)
      .where(
        and(
          eq(likes.userId, user.id),
          eq(likes.targetType, targetType),
          eq(likes.targetId, targetIdNum)
        )
      )
      .limit(1);

    const [userBookmark] = await db
      .select()
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, user.id),
          eq(bookmarks.targetType, targetType),
          eq(bookmarks.targetId, targetIdNum)
        )
      )
      .limit(1);

    let userUsage = null;
    if (targetType === 'tool') {
      [userUsage] = await db
        .select()
        .from(userToolUsage)
        .where(
          and(
            eq(userToolUsage.userId, user.id),
            eq(userToolUsage.toolId, targetIdNum)
          )
        )
        .limit(1);
    }

    let userRating = null;
    if (targetType === 'tool' || targetType === 'use_case') {
      [userRating] = await db
        .select()
        .from(ratings)
        .where(
          and(
            eq(ratings.userId, user.id),
            eq(ratings.targetType, targetType),
            eq(ratings.targetId, targetIdNum)
          )
        )
        .limit(1);
    }

    return NextResponse.json({
      hasLiked: !!userLike,
      hasBookmarked: !!userBookmark,
      isUsing: !!userUsage,
      userRating: userRating?.rating || null,
    });
  } catch (error) {
    console.error('Get social data error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// いいね機能のトグル処理
async function handleLike(
  userId: number,
  targetType: string,
  targetId: number
) {
  const existing = await db
    .select()
    .from(likes)
    .where(
      and(
        eq(likes.userId, userId),
        eq(likes.targetType, targetType),
        eq(likes.targetId, targetId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    // 既にいいね済み → 削除
    await db
      .delete(likes)
      .where(
        and(
          eq(likes.userId, userId),
          eq(likes.targetType, targetType),
          eq(likes.targetId, targetId)
        )
      );
    return NextResponse.json({ liked: false });
  } else {
    // いいねを追加
    await db.insert(likes).values({
      userId,
      targetType,
      targetId,
    });
    return NextResponse.json({ liked: true });
  }
}

// コメント投稿処理
async function handleComment(
  userId: number,
  targetType: string,
  targetId: number,
  content: string,
  isPublic: boolean = true
) {
  if (!content || content.trim().length === 0) {
    return NextResponse.json({ error: 'Content is required' }, { status: 400 });
  }

  const [comment] = await db
    .insert(comments)
    .values({
      userId,
      targetType,
      targetId,
      content: content.trim(),
      isPublic,
    })
    .returning();

  return NextResponse.json({ comment });
}

// ブックマーク機能のトグル処理
async function handleBookmark(
  userId: number,
  targetType: string,
  targetId: number
) {
  const existing = await db
    .select()
    .from(bookmarks)
    .where(
      and(
        eq(bookmarks.userId, userId),
        eq(bookmarks.targetType, targetType),
        eq(bookmarks.targetId, targetId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    // 既にブックマーク済み → 削除
    await db
      .delete(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, userId),
          eq(bookmarks.targetType, targetType),
          eq(bookmarks.targetId, targetId)
        )
      );
    return NextResponse.json({ bookmarked: false });
  } else {
    // ブックマークを追加
    await db.insert(bookmarks).values({
      userId,
      targetType,
      targetId,
    });
    return NextResponse.json({ bookmarked: true });
  }
}

// 「自分も使っている」機能のトグル処理
async function handleToolUsage(userId: number, toolId: number) {
  const existing = await db
    .select()
    .from(userToolUsage)
    .where(and(eq(userToolUsage.userId, userId), eq(userToolUsage.toolId, toolId)))
    .limit(1);

  if (existing.length > 0) {
    // 既に使用中 → 削除
    await db
      .delete(userToolUsage)
      .where(
        and(eq(userToolUsage.userId, userId), eq(userToolUsage.toolId, toolId))
      );
    return NextResponse.json({ using: false });
  } else {
    // 使用中を追加
    await db.insert(userToolUsage).values({
      userId,
      toolId,
    });
    return NextResponse.json({ using: true });
  }
}

// 評価機能の追加・更新処理
async function handleRating(
  userId: number,
  targetType: string,
  targetId: number,
  rating: number
) {
  if (!rating || rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: 'Rating must be between 1 and 5' },
      { status: 400 }
    );
  }

  const existing = await db
    .select()
    .from(ratings)
    .where(
      and(
        eq(ratings.userId, userId),
        eq(ratings.targetType, targetType),
        eq(ratings.targetId, targetId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    // 既に評価済み → 更新
    await db
      .update(ratings)
      .set({ rating, updatedAt: new Date() })
      .where(
        and(
          eq(ratings.userId, userId),
          eq(ratings.targetType, targetType),
          eq(ratings.targetId, targetId)
        )
      );
  } else {
    // 新規評価
    await db.insert(ratings).values({
      userId,
      targetType,
      targetId,
      rating,
    });
  }

  return NextResponse.json({ rating });
}

