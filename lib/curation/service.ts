import { db } from '@/lib/db/drizzle';
import { 
  curatedContents, 
  userAiProfiles, 
  userArticleInteractions,
  feedSources,
  NewCuratedContent, 
  NewUserAiProfile,
  CuratedContent,
  UserAiProfile,
} from '@/lib/db/schema';
import { and, desc, eq, sql, inArray, isNull, or } from 'drizzle-orm';
import { calculateRelevanceScore } from './processor';

// ========================================
// フィード取得
// ========================================

export async function getCuratedContents(
  category?: string,
  targetAudience?: string
) {
  const conditions = [
    eq(curatedContents.isActive, true),
    // processingStatusに関わらず表示する（AI処理待ち/失敗でもRSS内容は表示可能）
  ];

  if (category) {
    conditions.push(eq(curatedContents.category, category));
  }
  
  const query = db
    .select()
    .from(curatedContents)
    .where(and(...conditions))
    .orderBy(desc(curatedContents.publishedAt))
    .limit(50);

  const results = await query;
  
  if (targetAudience) {
    return results.filter(item => 
      Array.isArray(item.targetAudience) && 
      (item.targetAudience as string[]).includes(targetAudience)
    );
  }

  return results;
}

export async function getAllContents(category?: string, teamId?: number, page: number = 1, pageSize: number = 20) {
  const conditions = [
    eq(curatedContents.isActive, true),
    eq(curatedContents.sourceType, 'rss') // RSSニュースのみ
  ];

  if (category) {
    conditions.push(eq(curatedContents.category, category));
  }
  
  // チームフィルタリング
  const teamConditions = [];
  if (teamId) {
    // チームIDがある場合: システム共通 OR (自チーム かつ 公開済み) OR ソースなし(手動)
    teamConditions.push(
      or(
        isNull(feedSources.teamId),
        and(eq(feedSources.teamId, teamId), eq(feedSources.status, 'published')),
        isNull(curatedContents.feedSourceId)
      )
    );
  } else {
    // チームIDがない場合: システム共通 OR ソースなし
    teamConditions.push(
      or(isNull(feedSources.teamId), isNull(curatedContents.feedSourceId))
    );
  }

  const offset = (page - 1) * pageSize;

  const results = await db
    .select({ curatedContents: curatedContents })
    .from(curatedContents)
    .leftJoin(feedSources, eq(curatedContents.feedSourceId, feedSources.id))
    .where(and(...conditions, ...teamConditions))
    .orderBy(desc(curatedContents.publishedAt))
    .limit(pageSize)
    .offset(offset);
    
  return results.map(r => r.curatedContents);
}

/**
 * パーソナライズされたフィードを取得
 */
export async function getPersonalizedFeed(
  userId: number,
  options?: {
    category?: string;
    toolFilter?: string[];
    limit?: number;
    page?: number;
    teamId?: number;
  }
) {
  const limit = options?.limit || 20;
  const page = options?.page || 1;
  const offset = (page - 1) * limit;
  
  // ユーザープロファイルを取得
  const [userProfile] = await db
    .select()
    .from(userAiProfiles)
    .where(eq(userAiProfiles.userId, userId))
    .limit(1);

  // 基本クエリ
  const conditions = [
    eq(curatedContents.isActive, true),
    eq(curatedContents.sourceType, 'rss'), // RSSニュースのみ
    // processingStatusに関わらず表示
  ];

  if (options?.category) {
    conditions.push(eq(curatedContents.category, options.category));
  }

  // チームフィルタリング
  const teamConditions = [];
  const teamId = options?.teamId;
  
  if (teamId) {
    teamConditions.push(
      or(
        isNull(feedSources.teamId),
        and(eq(feedSources.teamId, teamId), eq(feedSources.status, 'published')),
        isNull(curatedContents.feedSourceId)
      )
    );
  } else {
    teamConditions.push(
      or(isNull(feedSources.teamId), isNull(curatedContents.feedSourceId))
    );
  }

  const results = await db
    .select({ curatedContents: curatedContents })
    .from(curatedContents)
    .leftJoin(feedSources, eq(curatedContents.feedSourceId, feedSources.id))
    .where(and(...conditions, ...teamConditions))
    .orderBy(desc(curatedContents.publishedAt))
    .limit(limit * 5) // ページサイズの5倍を取得してスコアでソート
    .offset(offset);

  const articles = results.map(r => r.curatedContents);

  // ツールフィルター
  let filteredArticles = articles;
  if (options?.toolFilter && options.toolFilter.length > 0) {
    filteredArticles = articles.filter(article => {
      const tools = article.aiToolTags as string[] || [];
      return options.toolFilter!.some(filter => 
        tools.some(tool => tool.toLowerCase().includes(filter.toLowerCase()))
      );
    });
  }

  // パーソナライズスコアを計算してソート
  if (userProfile) {
    const scoredArticles = filteredArticles.map(article => ({
      ...article,
      relevanceScore: calculateRelevanceScore(article, userProfile),
    }));
    
    scoredArticles.sort((a, b) => b.relevanceScore - a.relevanceScore);
    return scoredArticles.slice(0, limit);
  }

  // プロファイルがない場合は新しい順
  return filteredArticles.slice(0, limit).map(article => ({
    ...article,
    relevanceScore: 0,
  }));
}

/**
 * 保存した記事を取得
 */
export async function getSavedArticles(userId: number) {
  const interactions = await db
    .select({
      article: curatedContents,
    })
    .from(userArticleInteractions)
    .innerJoin(curatedContents, eq(userArticleInteractions.articleId, curatedContents.id))
    .where(
      and(
        eq(userArticleInteractions.userId, userId),
        eq(userArticleInteractions.isSaved, true)
      )
    )
    .orderBy(desc(userArticleInteractions.savedAt));

  return interactions.map(i => i.article);
}

export async function getCuratedContentById(id: number) {
  const [result] = await db
    .select()
    .from(curatedContents)
    .where(eq(curatedContents.id, id));
  return result;
}

export async function addCuratedContent(content: NewCuratedContent) {
  const [newContent] = await db
    .insert(curatedContents)
    .values(content)
    .returning();
  return newContent;
}

export async function updateCuratedContent(id: number, updates: Partial<NewCuratedContent>) {
  const [updatedContent] = await db
    .update(curatedContents)
    .set(updates)
    .where(eq(curatedContents.id, id))
    .returning();
  return updatedContent;
}

// ========================================
// ユーザープロファイル管理
// ========================================

export async function getUserAiProfile(userId: number): Promise<UserAiProfile | null> {
  const [profile] = await db
    .select()
    .from(userAiProfiles)
    .where(eq(userAiProfiles.userId, userId))
    .limit(1);
  return profile || null;
}

export async function createOrUpdateUserAiProfile(
  userId: number,
  data: Omit<NewUserAiProfile, 'userId' | 'id' | 'createdAt' | 'updatedAt'>
): Promise<UserAiProfile> {
  const existing = await getUserAiProfile(userId);
  
  if (existing) {
    const [updated] = await db
      .update(userAiProfiles)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(userAiProfiles.userId, userId))
      .returning();
    return updated;
  }
  
  const [created] = await db
    .insert(userAiProfiles)
    .values({
      userId,
      ...data,
    })
    .returning();
  return created;
}

// ========================================
// ユーザーインタラクション管理
// ========================================

export async function getArticleInteraction(userId: number, articleId: number) {
  const [interaction] = await db
    .select()
    .from(userArticleInteractions)
    .where(
      and(
        eq(userArticleInteractions.userId, userId),
        eq(userArticleInteractions.articleId, articleId)
      )
    )
    .limit(1);
  return interaction || null;
}

export async function markArticleAsRead(userId: number, articleId: number) {
  const existing = await getArticleInteraction(userId, articleId);
  
  if (existing) {
    return db
      .update(userArticleInteractions)
      .set({
        isRead: true,
        readAt: new Date(),
      })
      .where(eq(userArticleInteractions.id, existing.id))
      .returning();
  }
  
  return db
    .insert(userArticleInteractions)
    .values({
      userId,
      articleId,
      isRead: true,
      readAt: new Date(),
    })
    .returning();
}

export async function toggleSaveArticle(userId: number, articleId: number): Promise<boolean> {
  const existing = await getArticleInteraction(userId, articleId);
  
  if (existing) {
    const newSavedState = !existing.isSaved;
    await db
      .update(userArticleInteractions)
      .set({
        isSaved: newSavedState,
        savedAt: newSavedState ? new Date() : null,
      })
      .where(eq(userArticleInteractions.id, existing.id));
    return newSavedState;
  }
  
  await db
    .insert(userArticleInteractions)
    .values({
      userId,
      articleId,
      isSaved: true,
      savedAt: new Date(),
    });
  return true;
}

export async function rateArticle(userId: number, articleId: number, isHelpful: boolean) {
  const existing = await getArticleInteraction(userId, articleId);
  
  if (existing) {
    return db
      .update(userArticleInteractions)
      .set({ isHelpful })
      .where(eq(userArticleInteractions.id, existing.id))
      .returning();
  }
  
  return db
    .insert(userArticleInteractions)
    .values({
      userId,
      articleId,
      isHelpful,
    })
    .returning();
}

export async function getUserInteractionsForArticles(userId: number, articleIds: number[]) {
  if (articleIds.length === 0) return [];
  
  return db
    .select()
    .from(userArticleInteractions)
    .where(
      and(
        eq(userArticleInteractions.userId, userId),
        inArray(userArticleInteractions.articleId, articleIds)
      )
    );
}

// ========================================
// フィードソース管理
// ========================================

export async function getFeedSources(teamId?: number) {
  const conditions = [];
  if (teamId) {
    conditions.push(or(isNull(feedSources.teamId), eq(feedSources.teamId, teamId)));
  } else {
    conditions.push(isNull(feedSources.teamId));
  }

  return db.select()
    .from(feedSources)
    .where(and(...conditions))
    .orderBy(feedSources.name);
}

export async function getActiveFeedSources(teamId?: number) {
  const conditions: any[] = [eq(feedSources.isActive, true)];
  
  if (teamId) {
    // チームIDがある場合: システム共通 または (チーム専用 かつ 公開済み)
    const orCondition = or(
      isNull(feedSources.teamId),
      and(eq(feedSources.teamId, teamId), eq(feedSources.status, 'published'))
    );
    if (orCondition) conditions.push(orCondition);
  } else {
    // チームIDがない場合: システム共通のみ
    conditions.push(isNull(feedSources.teamId));
  }

  return db
    .select()
    .from(feedSources)
    .where(and(...conditions))
    .orderBy(feedSources.name);
}

// ========================================
// 統計
// ========================================

export async function getMediaStats(userId?: number) {
  const totalArticles = await db
    .select({ count: sql<number>`count(*)` })
    .from(curatedContents)
    .where(eq(curatedContents.isActive, true));

  const byCategory = await db
    .select({
      category: curatedContents.category,
      count: sql<number>`count(*)`,
    })
    .from(curatedContents)
    .where(eq(curatedContents.isActive, true))
    .groupBy(curatedContents.category);

  let savedCount = 0;
  if (userId) {
    const [saved] = await db
      .select({ count: sql<number>`count(*)` })
      .from(userArticleInteractions)
      .where(
        and(
          eq(userArticleInteractions.userId, userId),
          eq(userArticleInteractions.isSaved, true)
        )
      );
    savedCount = saved?.count || 0;
  }

  return {
    total: totalArticles[0]?.count || 0,
    byCategory,
    savedCount,
  };
}
