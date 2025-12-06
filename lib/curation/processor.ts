import { openai } from '@ai-sdk/openai';
import { generateObject } from 'ai';
import { z } from 'zod';
import { db } from '@/lib/db/drizzle';
import { curatedContents, CuratedContent, UserAiProfile } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// 基本的な記事分析スキーマ
const ArticleAnalysisSchema = z.object({
  isAiRelated: z.boolean().describe('この記事がAI/LLM/機械学習に関連しているかどうか'),
  summary: z.string().describe('記事の要約（3行程度の箇条書きで、ビジネスインパクトを中心に、初心者にもわかりやすく）'),
  category: z.enum(['news', 'tool', 'case_study', 'tutorial']).describe('記事のカテゴリ'),
  targetAudience: z.array(z.string()).describe('対象読者（例: sales, developer, marketing, executive, hr, manager）'),
  relatedTools: z.array(z.string()).describe('関連するAIツール（例: chatgpt, claude, gemini, copilot, midjourney, dall-e, stable-diffusion）'),
  actionPoints: z.array(z.string()).describe('この情報をどう活用できるか、具体的な活用ポイント（2-3個）'),
});

export type ArticleAnalysis = z.infer<typeof ArticleAnalysisSchema>;

// パーソナライズ示唆スキーマ
const PersonalizedSuggestionSchema = z.object({
  relevanceScore: z.number().min(1).max(10).describe('このユーザーにとっての関連度（1-10）'),
  personalizedSuggestion: z.string().describe('このユーザーの業務にどう活用できるか（50-100文字程度）'),
  quickActions: z.array(z.string()).describe('すぐに試せるアクション（2-3個）'),
});

export type PersonalizedSuggestion = z.infer<typeof PersonalizedSuggestionSchema>;

/**
 * 記事を分析し、メタデータを生成
 */
export async function analyzeArticle(title: string, content: string): Promise<ArticleAnalysis> {
  const { object } = await generateObject({
    model: openai('gpt-4o-mini'),
    schema: ArticleAnalysisSchema,
    prompt: `
    あなたはAI情報キュレーターです。以下の記事を分析し、**AI初心者や非エンジニアのビジネスパーソンにもわかるように**JSON形式で結果を返してください。

記事タイトル: ${title}
記事内容:
${content.slice(0, 10000)}

    分析要件:
1. この記事がAI/LLM/機械学習に関連しているかどうか判定
    2. ビジネスパーソン向けの要約を作成（3行程度、専門用語を避けて「なぜ重要か」を含める）
3. 適切なカテゴリを選択
    4. どのような職種・業務の人に役立つか判定（例: Sales, Marketing, HR, Engineer, Manager, Executive, All）
    5. 関連するAIツールをタグ付け（正式名称で）
    6. 具体的な業務活用ポイントを提案（「明日からこう使える」という具体的なアクション）
    `,
  });

  return object as ArticleAnalysis;
}

/**
 * 記事を処理してDBを更新
 */
export async function processAndUpdateArticle(article: CuratedContent): Promise<boolean> {
  try {
    // 処理中に更新
    await db
      .update(curatedContents)
      .set({ processingStatus: 'processing' })
      .where(eq(curatedContents.id, article.id));

    const content = article.originalContent || article.summary;
    const analysis = await analyzeArticle(article.title, content);

    // AI関連でない場合は非アクティブに
    if (!analysis.isAiRelated) {
      await db
        .update(curatedContents)
        .set({
          isActive: false,
          processingStatus: 'completed',
          processedAt: new Date(),
        })
        .where(eq(curatedContents.id, article.id));
      return false;
    }

    // 分析結果でDB更新
    await db
      .update(curatedContents)
      .set({
        aiSummary: analysis.summary,
        category: analysis.category,
        targetAudience: analysis.targetAudience,
        aiToolTags: analysis.relatedTools,
        aiActionPoints: analysis.actionPoints,
        aiRelevanceTags: analysis.targetAudience, // 業務タグとして使用
        processingStatus: 'completed',
        processedAt: new Date(),
      })
      .where(eq(curatedContents.id, article.id));

    return true;
  } catch (error) {
    console.error(`Error processing article ${article.id}:`, error);
    
    await db
      .update(curatedContents)
      .set({ processingStatus: 'failed' })
      .where(eq(curatedContents.id, article.id));
    
    return false;
  }
}

/**
 * パーソナライズされた示唆を生成
 */
export async function generatePersonalizedSuggestion(
  article: CuratedContent,
  userProfile: UserAiProfile
): Promise<PersonalizedSuggestion> {
  const { object } = await generateObject({
    model: openai('gpt-4o-mini'),
    schema: PersonalizedSuggestionSchema,
    prompt: `
あなたはビジネスAIアドバイザーです。

ユーザー情報:
- 業務: ${(userProfile.jobCategories as string[] || []).join(', ') || '未設定'}
- 詳細: ${userProfile.jobDescription || '未設定'}
- 使用AIツール: ${(userProfile.aiTools as string[] || []).join(', ') || '未設定'}
- 関心: ${(userProfile.interests as string[] || []).join(', ') || '未設定'}
- 目的: ${userProfile.purpose || '未設定'}

以下の記事について、このユーザーの業務にどう活用できるか、具体的な示唆を提供してください。

記事タイトル: ${article.title}
記事要約: ${article.aiSummary || article.summary}
関連ツール: ${(article.aiToolTags as string[] || []).join(', ')}
活用ポイント: ${(article.aiActionPoints as string[] || []).join(', ')}

回答形式:
1. このユーザーにとっての関連度（1-10）
    2. 具体的な活用方法（50-100文字程度、初心者に優しく）
3. すぐに試せるアクション（2-3個の箇条書き）
    `,
  });

  return object as PersonalizedSuggestion;
}

/**
 * パーソナライズスコアを計算（簡易版）
 */
export function calculateRelevanceScore(
  article: CuratedContent,
  userProfile: UserAiProfile
): number {
  let score = 0;
  
  const userTools = (userProfile.aiTools as string[] || []).map(t => t.toLowerCase());
  const articleTools = (article.aiToolTags as string[] || []).map(t => t.toLowerCase());
  
  const userJobs = (userProfile.jobCategories as string[] || []).map(j => j.toLowerCase());
  const articleJobs = (article.targetAudience as string[] || []).map(j => j.toLowerCase());
  
  const userInterests = (userProfile.interests as string[] || []).map(i => i.toLowerCase());
  
  // ツールマッチ (40点満点)
  const toolMatch = userTools.filter(t => 
    articleTools.some(at => at.includes(t) || t.includes(at))
  ).length;
  score += Math.min(toolMatch * 15, 40);
  
  // 業務マッチ (30点満点)
  const jobMatch = userJobs.filter(j => 
    articleJobs.some(aj => aj.includes(j) || j.includes(aj))
  ).length;
  score += Math.min(jobMatch * 15, 30);
  
  // 関心マッチ (20点満点)
  const articleContent = `${article.title} ${article.summary}`.toLowerCase();
  const interestMatch = userInterests.filter(i => articleContent.includes(i)).length;
  score += Math.min(interestMatch * 10, 20);
  
  // 新しさ (10点満点)
  if (article.publishedAt) {
    const hoursSincePublished = (Date.now() - new Date(article.publishedAt).getTime()) / (1000 * 60 * 60);
    if (hoursSincePublished < 24) {
      score += 10;
    } else if (hoursSincePublished < 48) {
      score += 7;
    } else if (hoursSincePublished < 168) { // 1週間
      score += 3;
    }
  }
  
  return Math.min(score, 100);
}

// 後方互換性のため維持
export type ProcessedArticle = ArticleAnalysis;

export async function processArticle(title: string, content: string): Promise<ProcessedArticle> {
  return analyzeArticle(title, content);
}
