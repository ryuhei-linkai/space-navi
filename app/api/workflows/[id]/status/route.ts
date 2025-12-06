import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { getWorkflowJobStatus } from '@/lib/queue';

/**
 * ワークフロー生成ステータス確認APIエンドポイント
 * 
 * ポーリング用: フロントエンドから定期的に呼び出される
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const { id } = await params;
    const workflowId = parseInt(id);
    
    if (isNaN(workflowId)) {
      return NextResponse.json({ error: '無効なワークフローIDです' }, { status: 400 });
    }

    // DBからワークフローを取得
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

    // ジョブのステータスも確認（オプション）
    const jobStatus = await getWorkflowJobStatus(workflowId);

    return NextResponse.json({
      workflowId: workflow.id,
      status: workflow.status, // 'generating', 'completed', 'failed'
      isUnread: workflow.isUnread,
      errorMessage: workflow.errorMessage,
      title: workflow.title,
      jobStatus: jobStatus ? {
        state: jobStatus.state,
        progress: jobStatus.progress,
      } : null,
    });
  } catch (error: any) {
    console.error('Workflow Status API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

