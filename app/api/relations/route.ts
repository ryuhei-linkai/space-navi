import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  articleAssets,
  articleUseCases,
  curatedContents,
  aiAssets,
  useCases,
  assetRelations,
} from '@/lib/db/schema';
import { eq, inArray } from 'drizzle-orm';

// GET /api/relations - リレーション情報を取得
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'tool-articles', 'tool-use-cases', 'article-tools', 'article-use-cases'
    const id = searchParams.get('id');

    if (!type || !id) {
      return NextResponse.json(
        { error: 'Missing type or id parameter' },
        { status: 400 }
      );
    }

    const itemId = parseInt(id);

    switch (type) {
      case 'tool-articles':
        return await getToolArticles(itemId);
      
      case 'tool-use-cases':
        return await getToolUseCases(itemId);
      
      case 'article-tools':
        return await getArticleTools(itemId);
      
      case 'article-use-cases':
        return await getArticleUseCases(itemId);
      
      case 'use-case-articles':
        return await getUseCaseArticles(itemId);
      
      default:
        return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }
  } catch (error) {
    console.error('Get relations error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// ツールに関連する記事を取得
async function getToolArticles(toolId: number) {
  const relations = await db
    .select({
      articleId: articleAssets.articleId,
    })
    .from(articleAssets)
    .where(eq(articleAssets.assetId, toolId));

  if (relations.length === 0) {
    return NextResponse.json({ articles: [] });
  }

  const articleIds = relations.map((r) => r.articleId);
  const articles = await db
    .select()
    .from(curatedContents)
    .where(inArray(curatedContents.id, articleIds));

  return NextResponse.json({ articles });
}

// ツールに関連するユースケースを取得
async function getToolUseCases(toolId: number) {
  // use_case_assets テーブルから取得
  const useCaseAssetsRelations = await db.query.useCaseAssets.findMany({
    where: (useCaseAssets, { eq }) => eq(useCaseAssets.assetId, toolId),
    with: {
      useCase: true,
    },
  });

  const useCasesData = useCaseAssetsRelations.map((r) => r.useCase);

  return NextResponse.json({ useCases: useCasesData });
}

// 記事に関連するツールを取得（ネスト関連も含む）
async function getArticleTools(articleId: number) {
  const relations = await db
    .select({
      assetId: articleAssets.assetId,
    })
    .from(articleAssets)
    .where(eq(articleAssets.articleId, articleId));

  if (relations.length === 0) {
    return NextResponse.json({ tools: [] });
  }

  const assetIds = relations.map((r) => r.assetId);
  const tools = await db
    .select()
    .from(aiAssets)
    .where(inArray(aiAssets.id, assetIds));

  // ネストした関連アセット（Provider, Modelなど）も取得
  const toolsWithRelations = await Promise.all(
    tools.map(async (tool) => {
      const relatedAssets = await db
        .select({
          relatedAssetId: assetRelations.relatedAssetId,
        })
        .from(assetRelations)
        .where(eq(assetRelations.assetId, tool.id));

      if (relatedAssets.length === 0) {
        return { ...tool, relatedAssets: [] };
      }

      const relatedAssetIds = relatedAssets.map((r) => r.relatedAssetId);
      const relatedAssetsData = await db
        .select()
        .from(aiAssets)
        .where(inArray(aiAssets.id, relatedAssetIds));

      return { ...tool, relatedAssets: relatedAssetsData };
    })
  );

  return NextResponse.json({ tools: toolsWithRelations });
}

// 記事に関連するユースケースを取得
async function getArticleUseCases(articleId: number) {
  const relations = await db
    .select({
      useCaseId: articleUseCases.useCaseId,
    })
    .from(articleUseCases)
    .where(eq(articleUseCases.articleId, articleId));

  if (relations.length === 0) {
    return NextResponse.json({ useCases: [] });
  }

  const useCaseIds = relations.map((r) => r.useCaseId);
  const useCasesData = await db
    .select()
    .from(useCases)
    .where(inArray(useCases.id, useCaseIds));

  return NextResponse.json({ useCases: useCasesData });
}

// ユースケースに関連する記事を取得
async function getUseCaseArticles(useCaseId: number) {
  const relations = await db
    .select({
      articleId: articleUseCases.articleId,
    })
    .from(articleUseCases)
    .where(eq(articleUseCases.useCaseId, useCaseId));

  if (relations.length === 0) {
    return NextResponse.json({ articles: [] });
  }

  const articleIds = relations.map((r) => r.articleId);
  const articles = await db
    .select()
    .from(curatedContents)
    .where(inArray(curatedContents.id, articleIds));

  return NextResponse.json({ articles });
}

// POST /api/relations - リレーションを作成
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, sourceId, targetIds } = body;

    if (!type || !sourceId || !targetIds || !Array.isArray(targetIds)) {
      return NextResponse.json(
        { error: 'Missing or invalid parameters' },
        { status: 400 }
      );
    }

    switch (type) {
      case 'article-tools':
        // 既存のリレーションを削除
        await db.delete(articleAssets).where(eq(articleAssets.articleId, sourceId));
        // 新しいリレーションを追加
        if (targetIds.length > 0) {
          await db.insert(articleAssets).values(
            targetIds.map((assetId: number) => ({
              articleId: sourceId,
              assetId,
            }))
          );
        }
        return NextResponse.json({ success: true });
      
      case 'article-use-cases':
        // 既存のリレーションを削除
        await db.delete(articleUseCases).where(eq(articleUseCases.articleId, sourceId));
        // 新しいリレーションを追加
        if (targetIds.length > 0) {
          await db.insert(articleUseCases).values(
            targetIds.map((useCaseId: number) => ({
              articleId: sourceId,
              useCaseId,
            }))
          );
        }
        return NextResponse.json({ success: true });
      
      default:
        return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }
  } catch (error) {
    console.error('Create relations error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}


