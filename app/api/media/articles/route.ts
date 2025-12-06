import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db/drizzle';
import { curatedContents, feedSources } from '@/lib/db/schema';
import { eq, and, desc, isNull } from 'drizzle-orm';
import { getTeamForUser } from '@/lib/db/queries';

// 記事一覧取得 (GET)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'internal'; // 'internal' | 'rss'

    // 条件に応じてクエリ全体を構築
    const articles = await db
      .select()
      .from(curatedContents)
      .where(
        and(
          eq(curatedContents.sourceType, type === 'internal' ? 'internal' : 'rss'),
          eq(curatedContents.isActive, true)
        )
      )
      .orderBy(desc(curatedContents.publishedAt))
      .limit(50);

    return NextResponse.json({ articles });
  } catch (error) {
    console.error('Get articles error:', error);
    return NextResponse.json({ error: 'Failed to fetch articles' }, { status: 500 });
  }
}

// 記事投稿 (POST) - 管理者のみ
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const team = await getTeamForUser();
    const teamMembers = (team as any)?.teamMembers;
    const currentMember = teamMembers?.find((m: any) => m.userId === session.user.id);
    const isTeamAdmin = currentMember?.role === 'owner' || currentMember?.role === 'admin';

    // 本来はシステム管理者権限チェックが必要だが、今回はチーム管理者ならOKとする
    if (!isTeamAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { title, content, thumbnailUrl, tags } = await request.json();

    if (!title || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 内部記事のURLを生成（記事IDベース）
    const articleUrl = `/media/articles/internal-${Date.now()}`;

    const [newArticle] = await db
      .insert(curatedContents)
      .values({
        title,
        summary: content.slice(0, 200) + '...', // 一覧表示用の簡易要約
        url: articleUrl, // 必須フィールド
        originalContent: content, // 本文（Markdown/HTML）
        thumbnailUrl,
        source: 'Official',
        sourceType: 'internal',
        category: 'news', // デフォルト
        aiRelevanceTags: tags, // AI提案タグを保存
        publishedAt: new Date(),
        isActive: true,
        processingStatus: 'completed',
      })
      .returning();

    return NextResponse.json({ article: newArticle });
  } catch (error) {
    console.error('Create article error:', error);
    return NextResponse.json({ error: 'Failed to create article' }, { status: 500 });
  }
}

