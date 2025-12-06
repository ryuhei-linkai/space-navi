import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { addAIUsageGenerationJob } from '@/lib/queue';

/**
 * 非同期AI活用提案生成APIエンドポイント
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const body = await request.json();
    const { workflowId, workflowNodes, hearingResponses } = body;

    if (!workflowId || !workflowNodes || !hearingResponses) {
      return NextResponse.json(
        { error: '必要な情報が不足しています' },
        { status: 400 }
      );
    }

    console.log('=== Async AI Usage Generation API ===');
    console.log('Workflow ID:', workflowId);
    console.log('Nodes count:', workflowNodes.length);
    console.log('=====================================');

    // ワークフローが存在し、ユーザーのものか確認
    const [workflow] = await db
      .select()
      .from(savedWorkflows)
      .where(
        and(
          eq(savedWorkflows.id, workflowId),
          eq(savedWorkflows.userId, user.id)
        )
      )
      .limit(1);

    if (!workflow) {
      return NextResponse.json({ error: 'ワークフローが見つかりません' }, { status: 404 });
    }

    // AI活用提案生成状態を更新
    await db
      .update(savedWorkflows)
      .set({
        aiSuggestionsStatus: 'generating',
        aiSuggestionsErrorMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(savedWorkflows.id, workflowId));

    // BullMQジョブを追加
    await addAIUsageGenerationJob({
      workflowId,
      userId: user.id,
      workflowNodes,
      hearingResponses,
    });

    console.log('AI usage generation job added for workflow:', workflowId);

    return NextResponse.json({ 
      workflowId,
      status: 'generating',
      message: 'AI活用提案の生成を開始しました'
    });
  } catch (error: any) {
    console.error('Async AI Usage Generation API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

