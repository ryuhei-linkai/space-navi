import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';

// ワークフロー一覧取得
export async function GET(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const workflows = await db
      .select()
      .from(savedWorkflows)
      .where(eq(savedWorkflows.userId, user.id))
      .orderBy(desc(savedWorkflows.updatedAt));

    return NextResponse.json({ workflows });
  } catch (error: any) {
    console.error('Fetch workflows error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

// ワークフロー保存
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, workflowData, pyramidData } = body;

    if (!title || !workflowData) {
      return NextResponse.json(
        { error: 'タイトルとワークフローデータは必須です' },
        { status: 400 }
      );
    }

    const [newWorkflow] = await db
      .insert(savedWorkflows)
      .values({
        userId: user.id,
        title,
        description,
        workflowData,
        pyramidData,
      })
      .returning();

    return NextResponse.json({ workflow: newWorkflow });
  } catch (error: any) {
    console.error('Save workflow error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

