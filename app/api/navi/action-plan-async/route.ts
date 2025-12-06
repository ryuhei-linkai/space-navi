import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { addActionPlanGenerationJob } from '@/lib/queue';

/**
 * 非同期アクションプラン生成APIエンドポイント
 * 
 * AI活用提案が完了した後、ワークフローとAI活用提案を元に
 * 3つのアクションプランを非同期生成します。
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const body = await request.json();
    const { workflowId, workflowNodes, aiSuggestions, hearingResponses } = body;

    if (!workflowId || !workflowNodes || !aiSuggestions) {
      return NextResponse.json(
        { error: '必要なパラメータが不足しています' },
        { status: 400 }
      );
    }

    // ワークフローの存在確認と所有権チェック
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
      return NextResponse.json(
        { error: 'ワークフローが見つかりません' },
        { status: 404 }
      );
    }

    // AI活用提案が完了していることを確認
    if (workflow.aiSuggestionsStatus !== 'completed') {
      return NextResponse.json(
        { error: 'AI活用提案が完了していません' },
        { status: 400 }
      );
    }

    // アクションプラン生成状態を更新
    await db
      .update(savedWorkflows)
      .set({
        actionPlanStatus: 'generating',
        actionPlanErrorMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(savedWorkflows.id, workflowId));

    // BullMQジョブを追加（バックグラウンド実行）
    await addActionPlanGenerationJob({
      workflowId,
      userId: user.id,
      workflowNodes,
      aiSuggestions,
      hearingResponses: hearingResponses || {},
    });

    console.log(`[ActionPlanAPI] Job queued for workflow ${workflowId}`);

    return NextResponse.json({
      success: true,
      workflowId,
      message: 'アクションプラン生成を開始しました'
    });
  } catch (error: any) {
    console.error('Action Plan Generation API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}


