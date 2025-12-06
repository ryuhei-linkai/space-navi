import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { getAiAssetBySlug, getAssetRelations, saveAssetRelations } from '@/lib/tool-plaza/service';
import { db } from '@/lib/db/drizzle';
import { aiAssets, useCaseAssets, useCases } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// スラッグでAIアセットを取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { slug } = await params;
    const asset = await getAiAssetBySlug(slug);

    if (!asset) {
      return NextResponse.json(
        { error: 'アセットが見つかりません' },
        { status: 404 }
      );
    }

    // 関連アセットを取得
    const relations = await getAssetRelations(asset.asset.id);

    // このアセットを使用しているユースケースを取得
    const relatedUseCases = await db
      .select({
        id: useCases.id,
        title: useCases.title,
        slug: useCases.slug,
        thumbnailUrl: useCases.thumbnailUrl,
        shortDescription: useCases.shortDescription,
        difficulty: useCases.difficulty,
        estimatedTime: useCases.estimatedTime,
      })
      .from(useCaseAssets)
      .innerJoin(useCases, eq(useCaseAssets.useCaseId, useCases.id))
      .where(eq(useCaseAssets.assetId, asset.asset.id));

    return NextResponse.json({ 
      asset,
      relations: relations.map(r => ({
        id: r.id,
        relatedAssetId: r.relatedAssetId,
        assetType: r.asset.assetType,
        name: r.asset.name,
        slug: r.asset.slug,
        iconUrl: r.asset.iconUrl,
      })),
      useCases: relatedUseCases,
    });
  } catch (error: any) {
    console.error('Get AI asset error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

// AIアセットを更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { slug } = await params;
    const updates = await request.json();

    // 既存のアセットを取得
    const [existingAsset] = await db
      .select()
      .from(aiAssets)
      .where(eq(aiAssets.slug, slug))
      .limit(1);

    if (!existingAsset) {
      return NextResponse.json(
        { error: 'アセットが見つかりません' },
        { status: 404 }
      );
    }

    // 更新データを準備
    const updateData: any = {
      updatedAt: new Date(),
      recordUpdatedAt: new Date(),
    };

    if (updates.name) updateData.name = updates.name;
    if (updates.assetType) updateData.assetType = updates.assetType;
    if (updates.shortDescription !== undefined) updateData.shortDescription = updates.shortDescription;
    if (updates.fullDescription !== undefined) updateData.fullDescription = updates.fullDescription;
    if (updates.iconUrl !== undefined) updateData.iconUrl = updates.iconUrl;
    if (updates.thumbnailUrl !== undefined) updateData.thumbnailUrl = updates.thumbnailUrl;
    if (updates.officialUrl !== undefined) updateData.officialUrl = updates.officialUrl;
    if (updates.documentationUrl !== undefined) updateData.documentationUrl = updates.documentationUrl;
    if (updates.providerId !== undefined) updateData.providerId = updates.providerId;
    if (updates.typeSpecificData !== undefined) updateData.typeSpecificData = updates.typeSpecificData;
    if (updates.sourceLastCheckedAt !== undefined) updateData.sourceLastCheckedAt = updates.sourceLastCheckedAt;
    if (updates.officialLastUpdateDate !== undefined) updateData.officialLastUpdateDate = updates.officialLastUpdateDate;
    if (updates.isActive !== undefined) updateData.isActive = updates.isActive;

    const [updatedAsset] = await db
      .update(aiAssets)
      .set(updateData)
      .where(eq(aiAssets.slug, slug))
      .returning();

    // 関連アセットの更新
    if (updates.relatedAssetIds !== undefined) {
      await saveAssetRelations(existingAsset.id, updates.relatedAssetIds);
    }

    return NextResponse.json({ asset: updatedAsset });
  } catch (error: any) {
    console.error('Update AI asset error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

// AIアセットを削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { slug } = await params;

    // 既存のアセットを取得
    const [existingAsset] = await db
      .select()
      .from(aiAssets)
      .where(eq(aiAssets.slug, slug))
      .limit(1);

    if (!existingAsset) {
      return NextResponse.json(
        { error: 'アセットが見つかりません' },
        { status: 404 }
      );
    }

    await db.delete(aiAssets).where(eq(aiAssets.slug, slug));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete AI asset error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

