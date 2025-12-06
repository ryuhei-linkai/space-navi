import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

/**
 * ワークフローを既読にするAPIエンドポイント
 */
export async function POST(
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

    // ワークフローを既読に更新
    await db
      .update(savedWorkflows)
      .set({
        isUnread: false,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(savedWorkflows.id, workflowId),
          eq(savedWorkflows.userId, user.id)
        )
      );

    return NextResponse.json({ success: true, message: '既読にしました' });
  } catch (error: any) {
    console.error('Mark Read API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

