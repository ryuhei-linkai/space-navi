import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { curatedContents } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// GET /api/media/articles/[id] - 記事の詳細を取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const articleId = parseInt(id);

    const [article] = await db
      .select()
      .from(curatedContents)
      .where(eq(curatedContents.id, articleId))
      .limit(1);

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    return NextResponse.json(article);
  } catch (error) {
    console.error('Get article error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
