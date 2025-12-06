import { db } from '@/lib/db/drizzle';
import { curatedContents } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import * as cheerio from 'cheerio';

/**
 * HTMLからテキストと画像を抽出する（collector.tsと同じロジック）
 */
function extractImageAndText(html: string): { text: string; imageUrl?: string } {
  if (!html) return { text: '' };

  const $ = cheerio.load(html);
  
  // 画像の抽出
  let imageUrl = $('img').first().attr('src');
  
  // テキストの抽出 (スクリプトやスタイルを除去)
  $('script').remove();
  $('style').remove();
  const text = $.text().trim().replace(/\s+/g, ' '); // 余分な空白を除去

  return { text, imageUrl };
}

async function main() {
  console.log('Starting to clean existing articles...');

  const articles = await db.select().from(curatedContents);
  console.log(`Found ${articles.length} articles to process.`);

  let updatedCount = 0;
  let errorCount = 0;

  for (const article of articles) {
    try {
      // originalContentがある場合はそこから、なければsummaryから（summaryもHTML汚染されているため）
      const contentToProcess = article.originalContent || article.summary;
      
      if (!contentToProcess) continue;

      const { text, imageUrl } = extractImageAndText(contentToProcess);
      const cleanSummary = text.slice(0, 500);
      
      // 更新が必要かチェック（画像がない場合や、summaryがHTMLっぽい場合）
      const needsUpdate = 
        (!article.thumbnailUrl && imageUrl) || 
        (article.summary !== cleanSummary);

      if (needsUpdate) {
        await db
          .update(curatedContents)
          .set({
            summary: cleanSummary,
            thumbnailUrl: imageUrl || article.thumbnailUrl, // 既存があれば維持、なければ新規
            // AI要約もHTMLタグが含まれている可能性があるので、本来は再生成すべきだが
            // ここでは一旦summaryのクリーニングを優先
          })
          .where(eq(curatedContents.id, article.id));
        
        updatedCount++;
        if (updatedCount % 100 === 0) {
          console.log(`Processed ${updatedCount} articles...`);
        }
      }
    } catch (error) {
      console.error(`Error processing article ${article.id}:`, error);
      errorCount++;
    }
  }

  console.log(`Finished! Updated: ${updatedCount}, Errors: ${errorCount}`);
  process.exit(0);
}

main().catch(console.error);

