import { db } from '@/lib/db/drizzle';
import { curatedContents } from '@/lib/db/schema';
import { fetchLatestArticles, saveArticlesBatch, seedFeedSources } from '@/lib/curation/collector';
import { sql } from 'drizzle-orm';

async function main() {
  console.log('Resetting curated contents...');

  // 1. 既存データの削除
  try {
    await db.delete(curatedContents);
    console.log('Deleted all existing articles.');
  } catch (error) {
    console.error('Error deleting articles:', error);
  }

  // 2. 再収集
  console.log('Fetching new articles...');
  await seedFeedSources();
  const articles = await fetchLatestArticles();
  console.log(`Fetched ${articles.length} articles.`);

  const { saved, skipped } = await saveArticlesBatch(articles);
  console.log(`Saved: ${saved}, Skipped: ${skipped}`);

  process.exit(0);
}

main().catch(console.error);

