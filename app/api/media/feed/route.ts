import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { getTeamForUser } from '@/lib/db/queries';
import { getPersonalizedFeed, getAllContents, getSavedArticles } from '@/lib/curation/service';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    const { searchParams } = new URL(request.url);
    
    const category = searchParams.get('category') || undefined;
    const toolFilter = searchParams.get('tools')?.split(',').filter(Boolean);
    const saved = searchParams.get('saved') === 'true';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    // チーム情報の取得
    const team = await getTeamForUser();
    const teamId = (team as any)?.id;

    // 保存した記事を取得
    if (saved && session?.user?.id) {
      const articles = await getSavedArticles(session.user.id);
      return NextResponse.json({ articles, personalized: false });
    }

    // ログインしている場合はパーソナライズフィード
    if (session?.user?.id) {
      const articles = await getPersonalizedFeed(session.user.id, {
        category,
        toolFilter,
        limit,
        page,
        teamId,
      });
      return NextResponse.json({ articles, personalized: true });
    }

    // 未ログインの場合は全記事（新しい順）
    // ※未ログイン = システム共通のみ
    const articles = await getAllContents(category, undefined, page, limit); 
    return NextResponse.json({ articles, personalized: false });
  } catch (error) {
    console.error('Error fetching feed:', error);
    return NextResponse.json(
      { error: 'Failed to fetch feed' },
      { status: 500 }
    );
  }
}


