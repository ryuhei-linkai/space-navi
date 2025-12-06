import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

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

    const [workflow] = await db
      .select()
      .from(savedWorkflows)
      .where(and(
        eq(savedWorkflows.id, workflowId),
        eq(savedWorkflows.userId, user.id)
      ));

    if (!workflow) {
      return NextResponse.json({ error: 'ワークフローが見つかりません' }, { status: 404 });
    }

    return NextResponse.json({ workflow });
  } catch (error: any) {
    console.error('Fetch workflow error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

export async function PUT(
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
    const body = await request.json();
    const { title, description, workflowData, pyramidData } = body;

    const [updatedWorkflow] = await db
      .update(savedWorkflows)
      .set({
        title,
        description,
        workflowData,
        pyramidData,
        updatedAt: new Date(),
      })
      .where(and(
        eq(savedWorkflows.id, workflowId),
        eq(savedWorkflows.userId, user.id)
      ))
      .returning();

    if (!updatedWorkflow) {
      return NextResponse.json({ error: 'ワークフローが見つかりません' }, { status: 404 });
    }

    return NextResponse.json({ workflow: updatedWorkflow });
  } catch (error: any) {
    console.error('Update workflow error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    const [deletedWorkflow] = await db
      .delete(savedWorkflows)
      .where(and(
        eq(savedWorkflows.id, workflowId),
        eq(savedWorkflows.userId, user.id)
      ))
      .returning();

    if (!deletedWorkflow) {
      return NextResponse.json({ error: 'ワークフローが見つかりません' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete workflow error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

