import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { useCases, useCaseSteps, useCaseLinks, useCaseAssets, useCaseTags, aiAssets, tags } from '@/lib/db/schema';
import { getTeamForUser, getUser } from '@/lib/db/queries';
import { eq, and, sql } from 'drizzle-orm';

// 特定のユースケースを取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const useCaseId = parseInt(id);

    const [useCase] = await db
      .select()
      .from(useCases)
      .where(eq(useCases.id, useCaseId))
      .limit(1);

    if (!useCase) {
      return NextResponse.json(
        { error: 'ユースケースが見つかりません' },
        { status: 404 }
      );
    }

    const team = await getTeamForUser();
    
    // アクセス権チェック
    // 1. 自分の作成物
    // 2. システム共通 (teamId is NULL)
    // 3. 自チームのもの (teamId一致)
    
    const isMine = useCase.userId === user.id;
    const isSystem = useCase.teamId === null;
    const isMyTeam = team && useCase.teamId === (team as any).id;

    if (!isMine && !isSystem && !isMyTeam) {
      return NextResponse.json(
        { error: 'アクセス権限がありません' },
        { status: 403 }
      );
    }

    // ステップを取得
    const steps = await db
      .select()
      .from(useCaseSteps)
      .where(eq(useCaseSteps.useCaseId, useCaseId))
      .orderBy(useCaseSteps.stepNumber);

    // リンクを取得
    const links = await db
      .select()
      .from(useCaseLinks)
      .where(eq(useCaseLinks.useCaseId, useCaseId));

    // アセットを取得
    const assetRelations = await db
      .select({
        asset: {
          id: aiAssets.id,
          name: aiAssets.name,
          slug: aiAssets.slug,
          assetType: aiAssets.assetType,
          iconUrl: aiAssets.iconUrl,
        },
        role: useCaseAssets.role,
      })
      .from(useCaseAssets)
      .innerJoin(aiAssets, eq(useCaseAssets.assetId, aiAssets.id))
      .where(eq(useCaseAssets.useCaseId, useCaseId));

    // タグを取得
    const tagRelations = await db
      .select({
        name: tags.name,
      })
      .from(useCaseTags)
      .innerJoin(tags, eq(useCaseTags.tagId, tags.id))
      .where(eq(useCaseTags.useCaseId, useCaseId));

    const useCaseWithDetails = {
      ...useCase,
      steps,
      links,
      assets: assetRelations,
      tags: tagRelations.map(t => t.name),
    };

    return NextResponse.json({ useCase: useCaseWithDetails });
  } catch (error: any) {
    console.error('Get use case error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

// ユースケースを削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const useCaseId = parseInt(id);

    const team = await getTeamForUser();
    const teamMembers = (team as any)?.teamMembers;
    const currentMember = teamMembers?.find((m: any) => m.userId === user.id);
    const isTeamAdmin = currentMember?.role === 'owner' || currentMember?.role === 'admin';

    // 削除対象の存在確認と権限チェック
    const [target] = await db
      .select()
      .from(useCases)
      .where(eq(useCases.id, useCaseId))
      .limit(1);

    if (!target) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // 削除権限:
    // 1. 自分が作成者
    // 2. チーム管理者 かつ 自チームのコンテンツ
    const canDelete = 
      target.userId === user.id || 
      (isTeamAdmin && target.teamId === (team as any)?.id);

    if (!canDelete) {
      return NextResponse.json(
        { error: '削除権限がありません' },
        { status: 403 }
      );
    }

    await db
      .delete(useCases)
      .where(eq(useCases.id, useCaseId));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete use case error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

// ユースケースを更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const useCaseId = parseInt(id);
    const updates = await request.json();
    const { relatedAssetIds, ...otherUpdates } = updates;
    
    const team = await getTeamForUser();
    const teamMembersList = (team as any)?.teamMembers;
    const currentMember = teamMembersList?.find((m: any) => m.userId === user.id);
    const isTeamAdmin = currentMember?.role === 'owner' || currentMember?.role === 'admin';

    // 更新対象の存在確認
    const [target] = await db
      .select()
      .from(useCases)
      .where(eq(useCases.id, useCaseId))
      .limit(1);

    if (!target) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // 更新権限:
    // 1. 自分が作成者
    // 2. チーム管理者 かつ 自チームのコンテンツ
    const canEdit = 
      target.userId === user.id || 
      (isTeamAdmin && target.teamId === (team as any)?.id);

    if (!canEdit) {
      return NextResponse.json(
        { error: '編集権限がありません' },
        { status: 403 }
      );
    }
    
    const safeUpdates: any = {
      updatedAt: new Date(),
    };
    
    if (otherUpdates.title) safeUpdates.title = otherUpdates.title;
    if (otherUpdates.slug !== undefined) safeUpdates.slug = otherUpdates.slug;
    if (otherUpdates.shortDescription !== undefined) safeUpdates.shortDescription = otherUpdates.shortDescription;
    if (otherUpdates.description !== undefined) safeUpdates.description = otherUpdates.description;
    if (otherUpdates.goal !== undefined) safeUpdates.goal = otherUpdates.goal;
    if (otherUpdates.scenarioText !== undefined) safeUpdates.scenarioText = otherUpdates.scenarioText;
    if (otherUpdates.expectedOutcome !== undefined) safeUpdates.expectedOutcome = otherUpdates.expectedOutcome;
    if (otherUpdates.difficulty !== undefined) safeUpdates.difficulty = otherUpdates.difficulty;
    if (otherUpdates.estimatedTime !== undefined) safeUpdates.estimatedTime = otherUpdates.estimatedTime;
    if (otherUpdates.thumbnailUrl !== undefined) safeUpdates.thumbnailUrl = otherUpdates.thumbnailUrl;
    if (otherUpdates.heroImageUrl !== undefined) safeUpdates.heroImageUrl = otherUpdates.heroImageUrl;
    if (otherUpdates.prompt !== undefined) safeUpdates.prompt = otherUpdates.prompt;
    if (otherUpdates.context !== undefined) safeUpdates.context = otherUpdates.context;
    
    // ステータスの更新権限
    if (otherUpdates.status) {
      if (isTeamAdmin) {
        // 管理者は自由にステータス変更可
        safeUpdates.status = otherUpdates.status;
      } else if (target.userId === user.id) {
        // 作成者は 'published' (自己承認) はできない
        if (otherUpdates.status === 'published') {
          safeUpdates.status = 'pending';
        } else {
          safeUpdates.status = otherUpdates.status;
        }
      }
    }

    const [updatedUseCase] = await db
      .update(useCases)
      .set(safeUpdates)
      .where(eq(useCases.id, useCaseId))
      .returning();

    // 関連アセットの更新
    if (relatedAssetIds !== undefined && Array.isArray(relatedAssetIds)) {
      // 既存の関連を削除
      await db.delete(useCaseAssets).where(eq(useCaseAssets.useCaseId, useCaseId));
      
      // 新しい関連を追加
      if (relatedAssetIds.length > 0) {
        const assetRelations = relatedAssetIds.map((assetId: number) => ({
          useCaseId,
          assetId,
          role: null,
          isRequired: true,
          notes: null,
          createdAt: new Date(),
        }));
        await db.insert(useCaseAssets).values(assetRelations);
      }
    }

    return NextResponse.json({ useCase: updatedUseCase });
  } catch (error: any) {
    console.error('Update use case error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}
