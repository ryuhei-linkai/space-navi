import { NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { fileStores, storeFiles } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { eq, and } from 'drizzle-orm';
import { deleteFileFromGemini } from '@/lib/gemini/file-store-client';
import { unlink } from 'fs/promises';
import path from 'path';

/**
 * DELETE /api/tabi/stores/[id]/files/[fileId]
 * ファイルを削除
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; fileId: string }> }
) {
  try {
    const { id, fileId } = await params;
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ストアの所有権確認
    const store = await db.query.fileStores.findFirst({
      where: and(
        eq(fileStores.id, parseInt(id)),
        eq(fileStores.userId, user.id)
      ),
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    // ファイル情報を取得
    const [file] = await db
      .select()
      .from(storeFiles)
      .where(
        and(
          eq(storeFiles.id, parseInt(fileId)),
          eq(storeFiles.storeId, parseInt(id))
        )
      );

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Gemini APIからファイルを削除
    if (file.geminiFileId) {
      try {
        await deleteFileFromGemini(file.geminiFileId);
      } catch (error) {
        console.error('Failed to delete file from Gemini:', error);
        // 続行（Geminiでの削除に失敗してもローカルからは削除）
      }
    }

    // ローカルファイルを削除
    if (file.fileUrl) {
      try {
        const filepath = path.join(process.cwd(), 'public', file.fileUrl);
        await unlink(filepath);
      } catch (error) {
        console.error('Failed to delete local file:', error);
        // 続行
      }
    }

    // データベースからファイル情報を削除
    await db.delete(storeFiles).where(eq(storeFiles.id, parseInt(fileId)));

    // ストアの更新日時を更新
    await db
      .update(fileStores)
      .set({ updatedAt: new Date() })
      .where(eq(fileStores.id, parseInt(id)));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Failed to delete file:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    );
  }
}

