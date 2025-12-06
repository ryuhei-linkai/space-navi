import { fetchLatestArticles, saveArticlesBatch, seedFeedSources } from '@/lib/curation/collector';
import { db } from '@/lib/db/drizzle';
import { curatedContents } from '@/lib/db/schema';
import { sql } from 'drizzle-orm';

async function main() {
  console.log('Starting data collection process...');

  // 1. シード (確認用)
  console.log('Checking feed sources...');
  await seedFeedSources();

  // 2. 収集
  console.log('Fetching articles from RSS feeds...');
  try {
    const articles = await fetchLatestArticles();
    console.log(`Fetched ${articles.length} articles.`);

    const { saved, skipped } = await saveArticlesBatch(articles);
    console.log(`Saved: ${saved}, Skipped: ${skipped}`);
    
    // 3. 確認
    const [count] = await db
      .select({ count: sql<number>`count(*)` })
      .from(curatedContents);
      
    console.log(`Total articles in DB: ${count.count}`);

  } catch (error) {
    console.error('Error fetching articles:', error);
  }

  process.exit(0);
}

main().catch(console.error);

