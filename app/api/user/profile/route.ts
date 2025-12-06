import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { userAiProfiles } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// GET /api/user/profile - ユーザーのAIプロファイルを取得
export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [profile] = await db
      .select()
      .from(userAiProfiles)
      .where(eq(userAiProfiles.userId, user.id))
      .limit(1);

    if (!profile) {
      // プロファイルが存在しない場合は作成
      const [newProfile] = await db
        .insert(userAiProfiles)
        .values({ userId: user.id })
        .returning();
      return NextResponse.json(newProfile);
    }

    return NextResponse.json(profile);
  } catch (error) {
    console.error('Get profile error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT /api/user/profile - ユーザーのAIプロファイルを更新
export async function PUT(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      industry,
      jobCategories,
      jobDescription,
      aiTools,
      aiToolsOther,
      interests,
      interestsOther,
      purpose,
    } = body;

    // 既存のプロファイルを確認
    const [existingProfile] = await db
      .select()
      .from(userAiProfiles)
      .where(eq(userAiProfiles.userId, user.id))
      .limit(1);

    if (existingProfile) {
      // 更新
      const [updatedProfile] = await db
        .update(userAiProfiles)
        .set({
          industry,
          jobCategories,
          jobDescription,
          aiTools,
          aiToolsOther,
          interests,
          interestsOther,
          purpose,
          updatedAt: new Date(),
        })
        .where(eq(userAiProfiles.userId, user.id))
        .returning();

      return NextResponse.json(updatedProfile);
    } else {
      // 新規作成
      const [newProfile] = await db
        .insert(userAiProfiles)
        .values({
          userId: user.id,
          industry,
          jobCategories,
          jobDescription,
          aiTools,
          aiToolsOther,
          interests,
          interestsOther,
          purpose,
        })
        .returning();

      return NextResponse.json(newProfile);
    }
  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

