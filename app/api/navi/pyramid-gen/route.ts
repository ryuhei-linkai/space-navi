import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { generatePyramid } from '@/lib/agents/pyramid-generation-agent';

/**
 * ピラミッドビュー生成APIエンドポイント
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const body = await request.json();
    const { objective, outcomes, role } = body;

    if (!objective || !outcomes || !role) {
      return NextResponse.json(
        { error: '目的、成果、役職が必要です' },
        { status: 400 }
      );
    }

    console.log('=== Pyramid Generation API ===');
    console.log('Objective:', objective);
    console.log('Outcomes:', outcomes);
    console.log('Role:', role);
    console.log('===============================');

    // AIでピラミッドを生成
    const pyramid = await generatePyramid({
      objective,
      outcomes,
      role,
    });

    return NextResponse.json({ pyramid });
  } catch (error: any) {
    console.error('Pyramid Generation API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

