import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { comments, users, teams, teamMembers, userAiProfiles } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';

// GET /api/social/comments - コメント一覧を取得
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

    // ユーザーのチームIDを取得
    const userTeams = await db
      .select({ teamId: teamMembers.teamId })
      .from(teamMembers)
      .where(eq(teamMembers.userId, user.id));

    const userTeamIds = userTeams.map((t) => t.teamId);

    // コメントを取得（公開コメント + 自分のチームのコメント + 業界情報）
    const allComments = await db
      .select({
        id: comments.id,
        content: comments.content,
        isPublic: comments.isPublic,
        createdAt: comments.createdAt,
        updatedAt: comments.updatedAt,
        userId: comments.userId,
        userName: users.name,
        userIndustry: userAiProfiles.industry,
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .leftJoin(userAiProfiles, eq(users.id, userAiProfiles.userId))
      .where(
        and(
          eq(comments.targetType, targetType),
          eq(comments.targetId, targetIdNum)
        )
      )
      .orderBy(desc(comments.createdAt));

    // フィルタリング: 公開コメント or 自分のコメント or 同じチームのコメント
    const filteredComments = await Promise.all(
      allComments.map(async (comment) => {
        // 公開コメント or 自分のコメント
        if (comment.isPublic || comment.userId === user.id) {
          return comment;
        }

        // コメント投稿者が同じチームに所属しているか確認
        const commentUserTeams = await db
          .select({ teamId: teamMembers.teamId })
          .from(teamMembers)
          .where(eq(teamMembers.userId, comment.userId));

        const commentUserTeamIds = commentUserTeams.map((t) => t.teamId);
        const hasCommonTeam = userTeamIds.some((teamId) =>
          commentUserTeamIds.includes(teamId)
        );

        return hasCommonTeam ? comment : null;
      })
    );

    const visibleComments = filteredComments.filter((c) => c !== null);

    return NextResponse.json({ comments: visibleComments });
  } catch (error) {
    console.error('Get comments error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/social/comments - コメントを削除
export async function DELETE(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('id');

    if (!commentId) {
      return NextResponse.json({ error: 'Missing comment ID' }, { status: 400 });
    }

    const commentIdNum = parseInt(commentId);

    // コメントの所有者確認
    const [comment] = await db
      .select()
      .from(comments)
      .where(eq(comments.id, commentIdNum))
      .limit(1);

    if (!comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    if (comment.userId !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // コメントを削除
    await db.delete(comments).where(eq(comments.id, commentIdNum));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete comment error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

