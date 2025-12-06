import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { mapWorkflowToPyramid } from '@/lib/agents/workflow-mapping-agent';

/**
 * ワークフロー紐付けAPIエンドポイント
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const body = await request.json();
    const { pyramid, workflowTasks } = body;

    if (!pyramid || !workflowTasks) {
      return NextResponse.json(
        { error: 'ピラミッドとワークフロータスクが必要です' },
        { status: 400 }
      );
    }

    console.log('=== Workflow Mapping API ===');
    console.log('Pyramid nodes:', pyramid.nodes?.length || 0);
    console.log('Workflow tasks:', workflowTasks.length);
    console.log('============================');

    // AIでワークフローを紐付け
    const mappingResult = await mapWorkflowToPyramid({
      pyramid,
      workflowTasks,
    });

    return NextResponse.json({ mappingResult });
  } catch (error: any) {
    console.error('Workflow Mapping API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

