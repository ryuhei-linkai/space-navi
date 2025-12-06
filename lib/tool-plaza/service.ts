import { db } from '@/lib/db/drizzle';
import { aiAssets, assetTags, tags, assetRelations, NewAiAsset, NewAssetRelation } from '@/lib/db/schema';
import { desc, eq, and, inArray, sql } from 'drizzle-orm';
import { getUser } from '@/lib/db/queries';

export async function getAiAssets(filters?: {
  assetType?: string;
  tagIds?: number[];
  search?: string;
}) {
  const user = await getUser();
  if (!user) return [];

  let query = db
    .select({
      asset: aiAssets,
      tags: sql<string[]>`
        COALESCE(
          array_agg(DISTINCT ${tags.name}) FILTER (WHERE ${tags.name} IS NOT NULL),
          ARRAY[]::text[]
        )
      `,
    })
    .from(aiAssets)
    .leftJoin(assetTags, eq(aiAssets.id, assetTags.assetId))
    .leftJoin(tags, eq(assetTags.tagId, tags.id))
    .where(eq(aiAssets.isActive, true))
    .groupBy(aiAssets.id)
    .orderBy(desc(aiAssets.recordUpdatedAt));

  // フィルター適用（TODO: 実装）

  const results = await query;
  
  // 各アセットの関連アセットを取得
  const resultsWithRelations = await Promise.all(
    results.map(async (result) => {
      const relations = await db
        .select({
          id: aiAssets.id,
          name: aiAssets.name,
          iconUrl: aiAssets.iconUrl,
          assetType: aiAssets.assetType,
        })
        .from(assetRelations)
        .innerJoin(aiAssets, eq(assetRelations.relatedAssetId, aiAssets.id))
        .where(eq(assetRelations.assetId, result.asset.id))
        .limit(4); // 最大4つ取得（表示は3つ+...）

      return {
        ...result,
        relatedAssets: relations,
      };
    })
  );

  return resultsWithRelations;
}

export async function getAiAssetBySlug(slug: string) {
  const [result] = await db
    .select({
      asset: aiAssets,
      tags: sql<string[]>`
        COALESCE(
          array_agg(DISTINCT ${tags.name}) FILTER (WHERE ${tags.name} IS NOT NULL),
          ARRAY[]::text[]
        )
      `,
    })
    .from(aiAssets)
    .leftJoin(assetTags, eq(aiAssets.id, assetTags.assetId))
    .leftJoin(tags, eq(assetTags.tagId, tags.id))
    .where(and(eq(aiAssets.slug, slug), eq(aiAssets.isActive, true)))
    .groupBy(aiAssets.id);
  return result;
}

export async function getAiAssetById(id: number) {
  const [result] = await db
    .select({
      asset: aiAssets,
      tags: sql<string[]>`
        COALESCE(
          array_agg(DISTINCT ${tags.name}) FILTER (WHERE ${tags.name} IS NOT NULL),
          ARRAY[]::text[]
        )
      `,
    })
    .from(aiAssets)
    .leftJoin(assetTags, eq(aiAssets.id, assetTags.assetId))
    .leftJoin(tags, eq(assetTags.tagId, tags.id))
    .where(eq(aiAssets.id, id))
    .groupBy(aiAssets.id);
  return result;
}

export async function addAiAsset(asset: NewAiAsset) {
  const [newAsset] = await db
    .insert(aiAssets)
    .values(asset)
    .returning();
  return newAsset;
}

export async function getTags(tagType?: string) {
  let query = db.select().from(tags);
  
  if (tagType) {
    query = query.where(eq(tags.tagType, tagType)) as any;
  }
  
  return await query;
}

// アセットの関連アセットを取得
export async function getAssetRelations(assetId: number) {
  const relations = await db
    .select({
      id: assetRelations.id,
      relatedAssetId: assetRelations.relatedAssetId,
      relationType: assetRelations.relationType,
      asset: {
        id: aiAssets.id,
        name: aiAssets.name,
        slug: aiAssets.slug,
        assetType: aiAssets.assetType,
        iconUrl: aiAssets.iconUrl,
      },
    })
    .from(assetRelations)
    .innerJoin(aiAssets, eq(assetRelations.relatedAssetId, aiAssets.id))
    .where(eq(assetRelations.assetId, assetId));

  return relations;
}

// アセットリレーションを保存
export async function saveAssetRelations(assetId: number, relatedAssetIds: number[]) {
  // 既存のリレーションを削除
  await db.delete(assetRelations).where(eq(assetRelations.assetId, assetId));

  // 新しいリレーションを追加
  if (relatedAssetIds.length > 0) {
    const newRelations: NewAssetRelation[] = relatedAssetIds.map(relatedId => ({
      assetId,
      relatedAssetId: relatedId,
      relationType: null,
      createdAt: new Date(),
    }));

    await db.insert(assetRelations).values(newRelations);
  }
}

// タイプ別にアセットを取得（リレーション選択用）
export async function getAssetsByType(assetType: string) {
  const assets = await db
    .select({
      id: aiAssets.id,
      name: aiAssets.name,
      slug: aiAssets.slug,
      assetType: aiAssets.assetType,
      iconUrl: aiAssets.iconUrl,
    })
    .from(aiAssets)
    .where(and(eq(aiAssets.assetType, assetType), eq(aiAssets.isActive, true)))
    .orderBy(aiAssets.name);

  return assets;
}

