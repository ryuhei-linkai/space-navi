import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { getAssetsByType } from '@/lib/tool-plaza/service';

// タイプ別にアセット一覧を取得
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
    const types = searchParams.get('types')?.split(',') || [];

    if (types.length === 0) {
      return NextResponse.json({ assets: [] });
    }

    // 各タイプのアセットを取得
    const allAssets = await Promise.all(
      types.map(type => getAssetsByType(type))
    );

    // フラット化
    const assets = allAssets.flat();

    return NextResponse.json({ assets });
  } catch (error: any) {
    console.error('Get assets by type error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

