import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { addMappingJob } from '@/lib/queue';

/**
 * 非同期タスク紐付けAPIエンドポイント
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const body = await request.json();
    const { workflowId, pyramid, workflowTasks } = body;

    if (!workflowId || !pyramid || !workflowTasks) {
      return NextResponse.json(
        { error: '必要な情報が不足しています' },
        { status: 400 }
      );
    }

    console.log('=== Async Workflow Mapping API ===');
    console.log('Workflow ID:', workflowId);
    console.log('Tasks count:', workflowTasks.length);
    console.log('==================================');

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

    // タスク紐付け状態を更新
    await db
      .update(savedWorkflows)
      .set({
        mappingStatus: 'generating',
        mappingErrorMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(savedWorkflows.id, workflowId));

    // BullMQジョブを追加
    await addMappingJob({
      workflowId,
      userId: user.id,
      pyramid,
      workflowTasks,
    });

    console.log('Mapping job added for workflow:', workflowId);

    return NextResponse.json({ 
      workflowId,
      status: 'generating',
      message: 'タスク紐付けを開始しました'
    });
  } catch (error: any) {
    console.error('Async Workflow Mapping API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

