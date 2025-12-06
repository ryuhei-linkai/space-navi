import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { useCases, useCaseAssets } from '@/lib/db/schema';
import { getTeamForUser, getUser } from '@/lib/db/queries';
import { desc, eq, or, and, isNull, inArray } from 'drizzle-orm';
import { generateEmbedding, buildUseCaseText } from '@/lib/embeddings/service';

// ユースケース一覧を取得
export async function GET(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const team = await getTeamForUser();
    const teamId = (team as any)?.id;

    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'all'; // 'all', 'mine', 'public', 'pending'

    // 条件に応じたwhereConditionを構築
    let whereCondition;

    if (filter === 'mine') {
      // 自分のユースケースのみ
      whereCondition = eq(useCases.userId, user.id);
    } else if (filter === 'pending') {
       // 承認待ち（チーム管理者のみが見れる想定だが、一旦チーム内のpendingを返す）
       if (!teamId) {
         return NextResponse.json({ useCases: [] });
       }
      whereCondition = and(
         eq(useCases.teamId, teamId),
         eq(useCases.status, 'pending')
      );
    } else if (filter === 'public') {
      // システム共通 または チームで公開されているもの
      const conditions: any[] = [isNull(useCases.teamId)];
      if (teamId) {
        const teamCondition = and(eq(useCases.teamId, teamId), eq(useCases.status, 'published'));
        if (teamCondition) conditions.push(teamCondition);
      }
      whereCondition = or(...conditions);
    } else {
      // all: 自分 または (システム共通 OR チーム公開)
      // ※自分のものはstatusに関わらず見える
      const conditions: any[] = [
          eq(useCases.userId, user.id),
        isNull(useCases.teamId)
      ];
      
      if (teamId) {
        const teamCondition = and(eq(useCases.teamId, teamId), eq(useCases.status, 'published'));
        if (teamCondition) conditions.push(teamCondition);
      }

      whereCondition = or(...conditions);
    }

    // クエリを一度に構築
    const allUseCases = await db
      .select()
      .from(useCases)
      .where(whereCondition)
      .orderBy(desc(useCases.createdAt));

    // 各ユースケースの関連アセットを取得（ネストした関連も含む）
    const useCasesWithAssets = await Promise.all(
      allUseCases.map(async (useCase) => {
        // このユースケースに直接紐づくアセットを取得
        const directAssets = await db
          .select({
            id: useCaseAssets.assetId,
          })
          .from(useCaseAssets)
          .where(eq(useCaseAssets.useCaseId, useCase.id));

        if (directAssets.length === 0) {
          return { ...useCase, relatedAssetIcons: [] };
        }

        // 直接関連するアセットとその関連アセットを取得
        const directAssetIds = directAssets.map(a => a.id);
        const relatedAssetsQuery = await db.query.aiAssets.findMany({
          where: (aiAssets, { inArray, eq }) => 
            and(inArray(aiAssets.id, directAssetIds), eq(aiAssets.isActive, true)),
          with: {
            assetRelations: {
              with: {
                relatedAsset: {
                  columns: {
                    id: true,
                    name: true,
                    iconUrl: true,
                    assetType: true,
                  },
                },
              },
            },
          },
        });

        // すべてのアイコンを収集（重複排除）
        const allIcons = new Map<number, { id: number; name: string; iconUrl: string | null; assetType: string }>();
        
        relatedAssetsQuery.forEach(asset => {
          allIcons.set(asset.id, {
            id: asset.id,
            name: asset.name,
            iconUrl: asset.iconUrl,
            assetType: asset.assetType,
          });
          
          // ネストした関連アセットも追加
          asset.assetRelations?.forEach((rel: any) => {
            if (rel.relatedAsset) {
              allIcons.set(rel.relatedAsset.id, rel.relatedAsset);
            }
          });
        });

        return {
          ...useCase,
          relatedAssetIcons: Array.from(allIcons.values()).slice(0, 4), // 最大4つ
        };
      })
    );

    return NextResponse.json({ useCases: useCasesWithAssets });
  } catch (error: any) {
    console.error('Get use cases error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

// ユースケースを保存
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const team = await getTeamForUser();
    const teamMembers = (team as any)?.teamMembers;
    const currentMember = teamMembers?.find((m: any) => m.userId === user.id);
    // チーム管理者かどうか (roleが 'owner' または 'admin')
    const isTeamAdmin = currentMember?.role === 'owner' || currentMember?.role === 'admin';

    const body = await request.json();
    const { 
      title, 
      description, 
      prompt, 
      context, 
      executionMode, 
      isPublic,
      slug,
      shortDescription,
      goal,
      scenarioText,
      expectedOutcome,
      difficulty,
      estimatedTime,
      thumbnailUrl,
      heroImageUrl,
      relatedAssetIds,
    } = body;

    if (!title) {
      return NextResponse.json(
        { error: 'タイトルは必須です' },
        { status: 400 }
      );
    }

    // ステータスの決定
    // isPublic=trueの場合: 管理者ならpublished, メンバーならpending
    // isPublic=falseの場合: private
    let status = 'private';
    if (isPublic) {
      status = isTeamAdmin ? 'published' : 'pending';
    }

    const [newUseCase] = await db
      .insert(useCases)
      .values({
        userId: user.id,
        teamId: (team as any)?.id,
        title,
        slug: slug || null,
        shortDescription: shortDescription || null,
        description: description || null,
        goal: goal || null,
        scenarioText: scenarioText || null,
        expectedOutcome: expectedOutcome || null,
        difficulty: difficulty || null,
        estimatedTime: estimatedTime || null,
        thumbnailUrl: thumbnailUrl || null,
        heroImageUrl: heroImageUrl || null,
        prompt: prompt || null,
        context: context || null,
        executionMode: executionMode || null,
        isPublic: isPublic ? 1 : 0,
        status, 
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    // 関連アセットの保存
    if (relatedAssetIds && Array.isArray(relatedAssetIds) && relatedAssetIds.length > 0) {
      const assetRelations = relatedAssetIds.map((assetId: number) => ({
        useCaseId: newUseCase.id,
        assetId,
        role: null,
        isRequired: true,
        notes: null,
        createdAt: new Date(),
      }));
      await db.insert(useCaseAssets).values(assetRelations);
    }

    // 🆕 Embedding生成（非同期、バックグラウンド）
    try {
      const text = buildUseCaseText({
        title: newUseCase.title,
        shortDescription: newUseCase.shortDescription,
        goal: newUseCase.goal,
        scenarioText: newUseCase.scenarioText,
      });
      
      if (text && text.trim().length > 0) {
        const embedding = await generateEmbedding(text);
        await db
          .update(useCases)
          .set({ embedding })
          .where(eq(useCases.id, newUseCase.id));
        console.log(`✅ Embedding generated for use case: ${newUseCase.title}`);
      }
    } catch (embError: any) {
      // Embedding生成失敗はエラーにしない（ログのみ）
      console.error('Failed to generate embedding:', embError.message);
    }

    return NextResponse.json({ useCase: newUseCase });
  } catch (error: any) {
    console.error('Create use case error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

