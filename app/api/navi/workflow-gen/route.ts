import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { generateWorkflow } from '@/lib/agents/workflow-generation-agent';

/**
 * ワークフロー生成APIエンドポイント
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const body = await request.json();
    const { context } = body;

    if (!context) {
      return NextResponse.json(
        { error: 'コンテキストが必要です' },
        { status: 400 }
      );
    }

    console.log('=== Workflow Generation API ===');
    console.log('Context received:', JSON.stringify(context, null, 2));
    console.log('==============================');

    // AIでワークフローを生成
    const workflow = await generateWorkflow(context);

    return NextResponse.json({ workflow });
  } catch (error: any) {
    console.error('Workflow Generation API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

