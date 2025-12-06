import { NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { fileStores } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { eq, and, desc } from 'drizzle-orm';
import { createFileSearchStore } from '@/lib/gemini/file-store-client';

/**
 * GET /api/tabi/stores
 * Fileストア一覧を取得
 */
export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const stores = await db.query.fileStores.findMany({
      where: eq(fileStores.userId, user.id),
      orderBy: [desc(fileStores.updatedAt)],
      with: {
        files: true,
      },
    });

    return NextResponse.json({ stores });
  } catch (error: any) {
    console.error('Failed to fetch file stores:', error);
    return NextResponse.json(
      { error: 'Failed to fetch file stores' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tabi/stores
 * 新規Fileストアを作成
 */
export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, thumbnailUrl } = body;

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      );
    }

    // Gemini File Search Storeを作成
    let geminiStoreName: string | null = null;
    try {
      const geminiStore = await createFileSearchStore(title);
      geminiStoreName = geminiStore.name;
    } catch (error) {
      console.error('Failed to create Gemini store:', error);
      // Gemini作成失敗してもローカルストアは作成
    }

    // データベースにFileストアを作成
    const [store] = await db
      .insert(fileStores)
      .values({
        userId: user.id,
        title,
        description: description || null,
        thumbnailUrl: thumbnailUrl || null,
        geminiFileStoreId: geminiStoreName,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return NextResponse.json({ store }, { status: 201 });
  } catch (error: any) {
    console.error('Failed to create file store:', error);
    return NextResponse.json(
      { error: 'Failed to create file store' },
      { status: 500 }
    );
  }
}

