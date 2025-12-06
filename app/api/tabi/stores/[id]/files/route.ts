import { NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { fileStores, storeFiles } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { eq, and } from 'drizzle-orm';
import { uploadFileToGemini } from '@/lib/gemini/file-store-client';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';

/**
 * GET /api/tabi/stores/[id]/files
 * ストア内のファイル一覧を取得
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

    // ストアの所有権確認
    const store = await db.query.fileStores.findFirst({
      where: and(
        eq(fileStores.id, parseInt(id)),
        eq(fileStores.userId, user.id)
      ),
      with: {
        files: true,
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    return NextResponse.json({ files: store.files });
  } catch (error: any) {
    console.error('Failed to fetch files:', error);
    return NextResponse.json(
      { error: 'Failed to fetch files' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tabi/stores/[id]/files
 * ファイルをアップロード
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // ファイルサイズチェック（50MB制限）
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size exceeds 50MB limit' },
        { status: 400 }
      );
    }

    // ファイルを一時保存
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'tabi', id);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    const timestamp = Date.now();
    const sanitizedFilename = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filename = `${timestamp}_${sanitizedFilename}`;
    const filepath = path.join(uploadDir, filename);
    
    await writeFile(filepath, buffer);

    // Gemini File Search StoreにアップGemini File Search StoreにアップロードGemini File Search Storeにアップロード
    let geminiFileId: string | null = null;

    if (store.geminiFileStoreId) {
      try {
        const result = await uploadFileToGemini(
          filepath,
          file.name,
          file.type || 'application/octet-stream',
          store.geminiFileStoreId
        );
        
        if (result.success) {
          geminiFileId = result.documentName || null;
        }
      } catch (error) {
        console.error('Failed to upload to Gemini:', error);
        // Geminiへのアップロードに失敗してもローカル保存は成功しているので続行
      }
    }

    // データベースに記録
    const fileUrl = `/uploads/tabi/${id}/${filename}`;
    const [uploadedFile] = await db
      .insert(storeFiles)
      .values({
        storeId: parseInt(id),
        fileName: file.name,
        fileUrl,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        geminiFileId,
        uploadedAt: new Date(),
      })
      .returning();

    // ストアの更新日時を更新
    // 最初のファイルの場合、タイトルも更新
    const updateData: any = { updatedAt: new Date() };
    
    if (store.files.length === 0 && store.title.startsWith('ナレッジ -')) {
      // デフォルトタイトルの場合、ファイル名ベースに変更
      const baseTitle = file.name.replace(/\.[^/.]+$/, ''); // 拡張子削除
      updateData.title = baseTitle.length > 50 ? baseTitle.substring(0, 50) + '...' : baseTitle;
    }
    
    await db
      .update(fileStores)
      .set(updateData)
      .where(eq(fileStores.id, parseInt(id)));

    return NextResponse.json({ file: uploadedFile }, { status: 201 });
  } catch (error: any) {
    console.error('Failed to upload file:', error);
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}

