import { NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { fileStores, storeFiles } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { eq, and } from 'drizzle-orm';
import { deleteFileFromGemini } from '@/lib/gemini/file-store-client';

/**
 * GET /api/tabi/stores/[id]
 * Fileストア詳細を取得
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const store = await db.query.fileStores.findFirst({
      where: and(
        eq(fileStores.id, parseInt(id)),
        eq(fileStores.userId, user.id)
      ),
      with: {
        files: true,
        agents: true,
        addedItems: true,
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    return NextResponse.json({ store });
  } catch (error: any) {
    console.error('Failed to fetch file store:', error);
    return NextResponse.json(
      { error: 'Failed to fetch file store' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/tabi/stores/[id]
 * Fileストアを更新
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, thumbnailUrl, status } = body;

    // 既存ストアの確認
    const existingStore = await db.query.fileStores.findFirst({
      where: and(
        eq(fileStores.id, parseInt(id)),
        eq(fileStores.userId, user.id)
      ),
    });

    if (!existingStore) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    // ストア更新
    const [updatedStore] = await db
      .update(fileStores)
      .set({
        title: title !== undefined ? title : existingStore.title,
        description: description !== undefined ? description : existingStore.description,
        thumbnailUrl: thumbnailUrl !== undefined ? thumbnailUrl : existingStore.thumbnailUrl,
        status: status !== undefined ? status : existingStore.status,
        updatedAt: new Date(),
      })
      .where(eq(fileStores.id, parseInt(id)))
      .returning();

    return NextResponse.json({ store: updatedStore });
  } catch (error: any) {
    console.error('Failed to update file store:', error);
    return NextResponse.json(
      { error: 'Failed to update file store' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/tabi/stores/[id]
 * Fileストアを削除
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 既存ストアの確認
    const existingStore = await db.query.fileStores.findFirst({
      where: and(
        eq(fileStores.id, parseInt(id)),
        eq(fileStores.userId, user.id)
      ),
      with: {
        files: true,
      },
    });

    if (!existingStore) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    // Gemini APIからファイルを削除
    for (const file of existingStore.files) {
      if (file.geminiFileId) {
        try {
          await deleteFileFromGemini(file.geminiFileId);
        } catch (error) {
          console.error(`Failed to delete file ${file.geminiFileId} from Gemini:`, error);
          // 続行（Geminiでの削除に失敗してもローカルDBからは削除）
        }
      }
    }

    // データベースからストアを削除（カスケード削除により関連ファイルも削除）
    await db.delete(fileStores).where(eq(fileStores.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Failed to delete file store:', error);
    return NextResponse.json(
      { error: 'Failed to delete file store' },
      { status: 500 }
    );
  }
}

