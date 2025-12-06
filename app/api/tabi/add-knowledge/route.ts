import { NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { fileStores } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { eq, and } from 'drizzle-orm';
import { addFileImportJob } from '@/lib/queue';

/**
 * POST /api/tabi/add-knowledge
 * メディア/ツール/ユースケースからFileストアへナレッジを追加
 * ジョブをキューに追加して非同期処理
 */
export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { storeId, sourceType, sourceIds } = body;

    if (!storeId || !sourceType || !sourceIds || !Array.isArray(sourceIds)) {
      return NextResponse.json(
        { error: 'storeId, sourceType, and sourceIds are required' },
        { status: 400 }
      );
    }

    // ストアの所有権確認
    const store = await db.query.fileStores.findFirst({
      where: and(
        eq(fileStores.id, parseInt(storeId)),
        eq(fileStores.userId, user.id)
      ),
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    if (!store.geminiFileStoreId) {
      return NextResponse.json(
        { error: 'Gemini File Search Store not configured' },
        { status: 400 }
      );
    }

    // BullMQジョブをキューに追加
    const job = await addFileImportJob({
      storeId: parseInt(storeId),
      sourceType,
      sourceIds: sourceIds.map((id: any) => parseInt(id)),
    });

    // ストアステータスを更新
    await db
      .update(fileStores)
      .set({ status: 'importing' })
      .where(eq(fileStores.id, parseInt(storeId)));

    return NextResponse.json({
      success: true,
      jobId: job.id,
      message: `${sourceIds.length} items queued for import`,
    });
  } catch (error: any) {
    console.error('Failed to queue file import:', error);
    return NextResponse.json(
      { error: 'Failed to queue file import' },
      { status: 500 }
    );
  }
}
