/**
 * Embeddingバッチ生成スクリプト
 * 既存のユースケースとAIアセットのEmbeddingを生成
 * 
 * 実行方法:
 *   npx tsx scripts/generate-embeddings.ts
 */
import { db } from '../lib/db/drizzle';
import { useCases, aiAssets, curatedContents } from '../lib/db/schema';
import { eq, isNull } from 'drizzle-orm';
import {
  generateEmbedding,
  buildUseCaseText,
  buildAiAssetText,
  buildArticleText,
} from '../lib/embeddings/service';

async function generateUseCaseEmbeddings() {
  console.log('📝 Generating embeddings for use cases...');
  
  // Embeddingが未生成のユースケースを取得
  const cases = await db
    .select()
    .from(useCases)
    .where(isNull(useCases.embedding));
  
  console.log(`Found ${cases.length} use cases without embeddings`);
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const useCase of cases) {
    try {
      // テキスト生成
      const text = buildUseCaseText(useCase);
      
      if (!text || text.trim().length === 0) {
        console.warn(`⚠️  Skipping use case ${useCase.id}: empty text`);
        continue;
      }
      
      // Embedding生成
      const embedding = await generateEmbedding(text);
      
      // DB更新
      await db
        .update(useCases)
        .set({ embedding })
        .where(eq(useCases.id, useCase.id));
      
      successCount++;
      console.log(`✅ [${successCount}/${cases.length}] Use case: ${useCase.title}`);
      
      // レート制限対策（100ms待機）
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error: any) {
      errorCount++;
      console.error(`❌ Failed to generate embedding for use case ${useCase.id}:`, error.message);
    }
  }
  
  console.log(`\n📊 Use Cases Summary:`);
  console.log(`   Success: ${successCount}`);
  console.log(`   Errors: ${errorCount}`);
  console.log(`   Total: ${cases.length}`);
}

async function generateAiAssetEmbeddings() {
  console.log('\n🛠️  Generating embeddings for AI assets...');
  
  // Embeddingが未生成のAIアセットを取得
  const assets = await db
    .select()
    .from(aiAssets)
    .where(isNull(aiAssets.embedding));
  
  console.log(`Found ${assets.length} AI assets without embeddings`);
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const asset of assets) {
    try {
      // テキスト生成
      const text = buildAiAssetText(asset);
      
      if (!text || text.trim().length === 0) {
        console.warn(`⚠️  Skipping asset ${asset.id}: empty text`);
        continue;
      }
      
      // Embedding生成
      const embedding = await generateEmbedding(text);
      
      // DB更新
      await db
        .update(aiAssets)
        .set({ embedding })
        .where(eq(aiAssets.id, asset.id));
      
      successCount++;
      console.log(`✅ [${successCount}/${assets.length}] Asset: ${asset.name}`);
      
      // レート制限対策（100ms待機）
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error: any) {
      errorCount++;
      console.error(`❌ Failed to generate embedding for asset ${asset.id}:`, error.message);
    }
  }
  
  console.log(`\n📊 AI Assets Summary:`);
  console.log(`   Success: ${successCount}`);
  console.log(`   Errors: ${errorCount}`);
  console.log(`   Total: ${assets.length}`);
}

async function generateArticleEmbeddings() {
  console.log('\n📰 Generating embeddings for articles...');
  
  // Embeddingが未生成の記事を取得
  const articles = await db
    .select()
    .from(curatedContents)
    .where(isNull(curatedContents.embedding));
  
  console.log(`Found ${articles.length} articles without embeddings`);
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const article of articles) {
    try {
      // テキスト生成
      const text = buildArticleText(article);
      
      if (!text || text.trim().length === 0) {
        console.warn(`⚠️  Skipping article ${article.id}: empty text`);
        continue;
      }
      
      // Embedding生成
      const embedding = await generateEmbedding(text);
      
      // DB更新
      await db
        .update(curatedContents)
        .set({ embedding })
        .where(eq(curatedContents.id, article.id));
      
      successCount++;
      console.log(`✅ [${successCount}/${articles.length}] Article: ${article.title}`);
      
      // レート制限対策（100ms待機）
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error: any) {
      errorCount++;
      console.error(`❌ Failed to generate embedding for article ${article.id}:`, error.message);
    }
  }
  
  console.log(`\n📊 Articles Summary:`);
  console.log(`   Success: ${successCount}`);
  console.log(`   Errors: ${errorCount}`);
  console.log(`   Total: ${articles.length}`);
}

async function main() {
  console.log('🚀 Starting Embedding Generation...\n');
  
  try {
    // ユースケースのEmbedding生成
    await generateUseCaseEmbeddings();
    
    // AIアセットのEmbedding生成
    await generateAiAssetEmbeddings();
    
    // 記事のEmbedding生成
    await generateArticleEmbeddings();
    
    console.log('\n✨ All embeddings generated successfully!');
    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ Fatal error:', error);
    process.exit(1);
  }
}

// スクリプト実行
main();

