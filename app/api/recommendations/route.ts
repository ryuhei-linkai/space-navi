import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { getRecommendationsWithFallback } from '@/lib/recommendations/service';
import type { TargetType } from '@/lib/recommendations/service';

export async function GET(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') as TargetType | null;
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : 10;

    if (!type || !['tool', 'article', 'use_case'].includes(type)) {
      return NextResponse.json(
        { error: 'type パラメータが必要です (tool, article, use_case)' },
        { status: 400 }
      );
    }

    // レコメンドを取得（パーソナライズ + フォールバック付き）
    const recommendations = await getRecommendationsWithFallback(
      user.id,
      type,
      undefined, // currentItemId は指定しない（全体的なレコメンド）
      limit
    );

    return NextResponse.json({ recommendations });
  } catch (error: any) {
    console.error('Get recommendations error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}


