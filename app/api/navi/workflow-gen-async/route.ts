import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { addWorkflowGenerationJob } from '@/lib/queue';

/**
 * 非同期ワークフロー生成APIエンドポイント
 * 
 * ワークフローのプレースホルダーを作成し、バックグラウンドジョブを開始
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

    console.log('=== Async Workflow Generation API ===');
    console.log('User ID:', user.id);
    console.log('Context received:', JSON.stringify(context, null, 2));
    console.log('=====================================');

    // ワークフローのプレースホルダーをDBに作成
    const [newWorkflow] = await db
      .insert(savedWorkflows)
      .values({
        userId: user.id,
        title: '生成中のワークフロー...',
        description: context.role || '役職情報なし',
        workflowData: null, // まだ生成されていない
        pyramidData: null,
        status: 'generating', // ステータスを生成中に設定
        isUnread: false, // 生成中は未読フラグを立てない
        context: context, // コンテキストを保存
      })
      .returning();

    console.log('Created workflow placeholder:', newWorkflow.id);

    // BullMQジョブを追加
    await addWorkflowGenerationJob({
      workflowId: newWorkflow.id,
      userId: user.id,
      context,
    });

    console.log('Background job added for workflow:', newWorkflow.id);

    return NextResponse.json({ 
      workflowId: newWorkflow.id,
      status: 'generating',
      message: 'ワークフローの生成を開始しました'
    });
  } catch (error: any) {
    console.error('Async Workflow Generation API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

