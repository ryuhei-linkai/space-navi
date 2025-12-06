import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { 
  fetchLatestArticles, 
  saveArticlesBatch, 
  getPendingArticles,
  seedFeedSources,
} from '@/lib/curation/collector';
import { processAndUpdateArticle } from '@/lib/curation/processor';

/**
 * RSS収集・AI処理をトリガーするAPI
 * 
 * クエリパラメータ:
 * - action: 'collect' | 'process' | 'seed' | 'all'
 *   - collect: RSSフィードから記事を収集
 *   - process: 未処理の記事をAI処理
 *   - seed: 初期フィードソースを登録
 *   - all: 全て実行
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    
    // 認証チェック（本番環境ではcron専用トークンなどでも認証可能に）
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'all';

    const results: Record<string, unknown> = {};

    // フィードソースのシード
    if (action === 'seed' || action === 'all') {
      const count = await seedFeedSources();
      results.seed = { sourcesCount: count };
    }

    // 記事収集
    if (action === 'collect' || action === 'all') {
      const articles = await fetchLatestArticles();
      const { saved, skipped } = await saveArticlesBatch(articles);
      results.collect = { 
        fetched: articles.length, 
        saved, 
        skipped 
      };
    }

    // AI処理（一時的に無効化: API制限回避のため）
    /*
    if (action === 'process' || action === 'all') {
      const pendingArticles = await getPendingArticles(10);
      let processed = 0;
      let aiRelated = 0;

      for (const article of pendingArticles) {
        const isRelevant = await processAndUpdateArticle(article);
        processed++;
        if (isRelevant) aiRelated++;
      }

      results.process = { 
        processed, 
        aiRelated,
        remaining: pendingArticles.length - processed,
      };
    }
    */
    results.process = { status: 'disabled' };

    return NextResponse.json({ 
      success: true, 
      action,
      results,
    });
  } catch (error) {
    console.error('Error in collect API:', error);
    return NextResponse.json(
      { error: 'Failed to execute collection', details: String(error) },
      { status: 500 }
    );
  }
}

// Vercel Cron用のGETエンドポイント
export async function GET(request: NextRequest) {
  try {
    // Vercel Cronからの呼び出しを検証
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    // CRON_SECRETが設定されている場合は検証
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 収集とAI処理を実行
    const articles = await fetchLatestArticles();
    const { saved, skipped } = await saveArticlesBatch(articles);
    
    // AI処理は一時的に無効化
    /*
    const pendingArticles = await getPendingArticles(5);
    let processed = 0;

    for (const article of pendingArticles) {
      await processAndUpdateArticle(article);
      processed++;
    }
    */
    let processed = 0;

    return NextResponse.json({ 
      success: true,
      collected: { fetched: articles.length, saved, skipped },
      processed,
    });
  } catch (error) {
    console.error('Error in cron collection:', error);
    return NextResponse.json(
      { error: 'Failed to execute cron collection' },
      { status: 500 }
    );
  }
}


