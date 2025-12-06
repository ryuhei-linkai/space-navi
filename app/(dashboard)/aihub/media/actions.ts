'use server';

import { fetchLatestArticles, saveArticlesBatch, getPendingArticles, seedFeedSources } from '@/lib/curation/collector';
import { processAndUpdateArticle } from '@/lib/curation/processor';
import { revalidatePath } from 'next/cache';

export async function seedCurationData() {
  // フィードソースを登録
  await seedFeedSources();
  
  // 記事を収集
  const articles = await fetchLatestArticles();
  const { saved, skipped } = await saveArticlesBatch(articles);
  
  // 未処理の記事をAI処理
  const pendingArticles = await getPendingArticles(5);
  for (const article of pendingArticles) {
    await processAndUpdateArticle(article);
  }
  
  revalidatePath('/media');
  
  return { saved, skipped, processed: pendingArticles.length };
}

export async function collectAndProcessArticles() {
  // フィードソースを登録（初回のみ）
  await seedFeedSources();
  
  // 記事を収集
  const articles = await fetchLatestArticles();
  const { saved, skipped } = await saveArticlesBatch(articles);
  
  // 未処理の記事をAI処理（最大10件）
  const pendingArticles = await getPendingArticles(10);
  let processed = 0;
  for (const article of pendingArticles) {
    const success = await processAndUpdateArticle(article);
    if (success) processed++;
  }
  
  revalidatePath('/media');
  
  return { 
    collected: { fetched: articles.length, saved, skipped },
    processed,
  };
}
