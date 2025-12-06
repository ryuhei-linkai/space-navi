import Parser from 'rss-parser';
import { load } from 'cheerio';
import { db } from '@/lib/db/drizzle';
import { feedSources, curatedContents, FeedSource, NewCuratedContent } from '@/lib/db/schema';
import { eq, and, isNull } from 'drizzle-orm';

export interface ArticleSource {
  title: string;
  url: string;
  content: string; // 本文またはスニペット
  summary?: string; // クリーニング済みの要約
  thumbnailUrl?: string; // サムネイル画像URL
  source: string;
  publishedAt: Date;
  feedSourceId?: number;
}

export interface RSSItem {
  title?: string;
  link?: string;
  content?: string;
  contentSnippet?: string;
  pubDate?: string;
  isoDate?: string;
  creator?: string;
  'content:encoded'?: string;
  enclosure?: { url: string };
}

const parser = new Parser<unknown, RSSItem>({
  customFields: {
    item: ['content:encoded'],
  },
});

/**
 * HTMLからテキストと画像を抽出する
 */
function extractImageAndText(html: string): { text: string; imageUrl?: string } {
  if (!html) return { text: '' };

  const $ = load(html);
  
  // 画像の抽出
  let imageUrl = $('img').first().attr('src');
  
  // テキストの抽出 (スクリプトやスタイルを除去)
  $('script').remove();
  $('style').remove();
  const text = $.text().trim().replace(/\s+/g, ' '); // 余分な空白を除去

  return { text, imageUrl };
}

/**
 * 初期RSSソースを登録する
 */
export async function seedFeedSources() {
  const sources = [
    // 英語ソース
    {
      name: 'TechCrunch AI',
      sourceType: 'rss',
      feedUrl: 'https://techcrunch.com/category/artificial-intelligence/feed/',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['general', 'business'],
    },
    {
      name: 'The Verge AI',
      sourceType: 'rss',
      feedUrl: 'https://www.theverge.com/ai-artificial-intelligence/rss/index.xml',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['general', 'consumer'],
    },
    {
      name: 'OpenAI Blog',
      sourceType: 'rss',
      feedUrl: 'https://openai.com/blog/rss/',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['chatgpt', 'openai'],
    },
    {
      name: 'MIT Technology Review AI',
      sourceType: 'rss',
      feedUrl: 'https://www.technologyreview.com/topic/artificial-intelligence/feed',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['research', 'technology'],
    },
    {
      name: 'Ars Technica AI',
      sourceType: 'rss',
      feedUrl: 'https://feeds.arstechnica.com/arstechnica/technology-lab',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['technology', 'developer'],
    },
    // 日本語ソース
    {
      name: 'AI-SCHOLAR',
      sourceType: 'rss',
      feedUrl: 'https://ai-scholar.tech/feed',
      category: 'news',
      language: 'ja',
      defaultRelevanceTags: ['research', 'japanese'],
    },
    {
      name: 'note #AI',
      sourceType: 'rss',
      feedUrl: 'https://note.com/hashtag/AI/rss',
      category: 'blog',
      language: 'ja',
      defaultRelevanceTags: ['japanese', 'tips'],
    },
    {
      name: 'Qiita AI',
      sourceType: 'rss',
      feedUrl: 'https://qiita.com/tags/ai/feed',
      category: 'blog',
      language: 'ja',
      defaultRelevanceTags: ['developer', 'japanese'],
    },
  ];

  for (const source of sources) {
    // 既存チェック
    const existing = await db
      .select()
      .from(feedSources)
      .where(eq(feedSources.feedUrl, source.feedUrl!))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(feedSources).values(source);
    }
  }

  return sources.length;
}

/**
 * アクティブなフィードソースを取得
 */
export async function getActiveFeedSources(): Promise<FeedSource[]> {
  return db
    .select()
    .from(feedSources)
    .where(eq(feedSources.isActive, true));
}

/**
 * 単一のRSSフィードを取得
 */
export async function fetchRSSFeed(feedUrl: string): Promise<RSSItem[]> {
  try {
    const feed = await parser.parseURL(feedUrl);
    return feed.items || [];
  } catch (error) {
    console.error(`Error fetching RSS feed: ${feedUrl}`, error);
    return [];
  }
}

/**
 * フィードソースから記事を取得
 */
export async function fetchArticlesFromSource(source: FeedSource): Promise<ArticleSource[]> {
  if (source.sourceType !== 'rss' || !source.feedUrl) {
    return [];
  }

  const items = await fetchRSSFeed(source.feedUrl);
  
  return items.map((item) => {
    const rawContent = item['content:encoded'] || item.content || item.contentSnippet || '';
    const { text, imageUrl } = extractImageAndText(rawContent);
    
    // enclosure属性も確認
    const enclosureUrl = item.enclosure?.url;
    const finalImageUrl = enclosureUrl || imageUrl;

    return {
    title: item.title || 'Untitled',
    url: item.link || '',
      content: rawContent, // 元のHTMLも保持（AI分析用）
      summary: text.slice(0, 500), // クリーニング済みテキスト
      thumbnailUrl: finalImageUrl,
    source: source.name,
    publishedAt: item.isoDate ? new Date(item.isoDate) : new Date(),
    feedSourceId: source.id,
    };
  }).filter((article) => article.url);
}

/**
 * 全てのアクティブなソースから記事を取得
 */
export async function fetchAllLatestArticles(): Promise<ArticleSource[]> {
  const sources = await getActiveFeedSources();
  const allArticles: ArticleSource[] = [];

  for (const source of sources) {
    const articles = await fetchArticlesFromSource(source);
    allArticles.push(...articles);
    
    // 最終取得時刻を更新
    await db
      .update(feedSources)
      .set({ lastFetchedAt: new Date() })
      .where(eq(feedSources.id, source.id));
  }

  return allArticles;
}

/**
 * 記事をDBに保存（重複チェック付き）
 */
export async function saveArticle(article: ArticleSource): Promise<{ saved: boolean; id?: number }> {
  // URLで重複チェック
  const existing = await db
    .select({ id: curatedContents.id })
    .from(curatedContents)
    .where(eq(curatedContents.url, article.url))
    .limit(1);

  if (existing.length > 0) {
    return { saved: false, id: existing[0].id };
  }

  const newContent: NewCuratedContent = {
    title: article.title,
    summary: article.summary || article.content.slice(0, 500),
    url: article.url,
    source: article.source,
    category: 'news', // デフォルト、AI処理で更新
    publishedAt: article.publishedAt,
    originalContent: article.content,
    thumbnailUrl: article.thumbnailUrl,
    sourceType: 'rss',
    processingStatus: 'pending',
    feedSourceId: article.feedSourceId,
    isActive: true,
  };

  const [result] = await db
    .insert(curatedContents)
    .values(newContent)
    .returning({ id: curatedContents.id });

  return { saved: true, id: result.id };
}

/**
 * 記事を一括保存
 */
export async function saveArticlesBatch(articles: ArticleSource[]): Promise<{ saved: number; skipped: number }> {
  let saved = 0;
  let skipped = 0;

  for (const article of articles) {
    const result = await saveArticle(article);
    if (result.saved) {
      saved++;
    } else {
      skipped++;
    }
  }

  return { saved, skipped };
}

/**
 * 未処理の記事を取得
 */
export async function getPendingArticles(limit = 10) {
  return db
    .select()
    .from(curatedContents)
    .where(
      and(
        eq(curatedContents.processingStatus, 'pending'),
        eq(curatedContents.isActive, true)
      )
    )
    .limit(limit);
}

/**
 * 記事の処理状態を更新
 */
export async function updateArticleProcessingStatus(
  id: number,
  status: 'pending' | 'processing' | 'completed' | 'failed'
) {
  return db
    .update(curatedContents)
    .set({
      processingStatus: status,
      processedAt: status === 'completed' ? new Date() : undefined,
    })
    .where(eq(curatedContents.id, id));
}

/**
 * 外部ソースから最新記事を取得する
 * 既存のモック機能との互換性のため維持
 */
export async function fetchLatestArticles(): Promise<ArticleSource[]> {
  // まずフィードソースがあるか確認
  const sources = await getActiveFeedSources();
  
  if (sources.length === 0) {
    // フィードソースがない場合はシードを実行
    await seedFeedSources();
  }
  
  // 実際のRSSフィードから取得
  return fetchAllLatestArticles();
}
