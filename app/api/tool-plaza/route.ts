import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { aiAssets, NewAiAsset } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { getAiAssets, saveAssetRelations } from '@/lib/tool-plaza/service';
import { generateEmbedding, buildAiAssetText } from '@/lib/embeddings/service';
import { eq } from 'drizzle-orm';

// AIアセット一覧を取得
export async function GET(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const assetType = searchParams.get('assetType') || undefined;
    const search = searchParams.get('search') || undefined;

    const assets = await getAiAssets({ assetType, search });

    return NextResponse.json({ assets });
  } catch (error: any) {
    console.error('Get AI assets error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

// AIアセットを作成
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      assetType,
      name,
      slug,
      shortDescription,
      fullDescription,
      providerId,
      iconUrl,
      thumbnailUrl,
      officialUrl,
      documentationUrl,
      typeSpecificData,
    } = body;

    if (!assetType || !name || !slug) {
      return NextResponse.json(
        { error: '必須項目が不足しています' },
        { status: 400 }
      );
    }

    const newAsset: NewAiAsset = {
      assetType,
      name,
      slug,
      shortDescription: shortDescription || null,
      fullDescription: fullDescription || null,
      providerId: providerId || null,
      iconUrl: iconUrl || null,
      thumbnailUrl: thumbnailUrl || null,
      officialUrl: officialUrl || null,
      documentationUrl: documentationUrl || null,
      typeSpecificData: typeSpecificData || null,
      createdBy: user.id,
      recordUpdatedAt: new Date(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const [asset] = await db
      .insert(aiAssets)
      .values(newAsset)
      .returning();

    // 関連アセットの保存
    if (body.relatedAssetIds && Array.isArray(body.relatedAssetIds)) {
      await saveAssetRelations(asset.id, body.relatedAssetIds);
    }

    // 🆕 Embedding生成（非同期、バックグラウンド）
    try {
      const text = buildAiAssetText({
        name: asset.name,
        shortDescription: asset.shortDescription,
        fullDescription: asset.fullDescription,
      });
      
      if (text && text.trim().length > 0) {
        const embedding = await generateEmbedding(text);
        await db
          .update(aiAssets)
          .set({ embedding })
          .where(eq(aiAssets.id, asset.id));
        console.log(`✅ Embedding generated for AI asset: ${asset.name}`);
      }
    } catch (embError: any) {
      // Embedding生成失敗はエラーにしない（ログのみ）
      console.error('Failed to generate embedding:', embError.message);
    }

    return NextResponse.json({ asset });
  } catch (error: any) {
    console.error('Create AI asset error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

