import { Worker, Job } from 'bullmq';
import { getBullMQRedis } from '@/lib/redis';
import { db } from '@/lib/db/drizzle';
import { fileStores, storeFiles, storeAddedItems, curatedContents, aiAssets, useCases } from '@/lib/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';
import { uploadFileToGemini } from '@/lib/gemini/file-store-client';

export type FileImportJobData = {
  storeId: number;
  sourceType: 'article' | 'tool' | 'use_case';
  sourceIds: number[];
};

// ワーカーインスタンス
let fileImportWorkerInstance: Worker<FileImportJobData> | null = null;

export function getFileImportWorker(): Worker<FileImportJobData> {
  if (fileImportWorkerInstance) {
    return fileImportWorkerInstance;
  }

  fileImportWorkerInstance = new Worker<FileImportJobData>(
    'file-import',
    async (job: Job<FileImportJobData>) => {
      const { storeId, sourceType, sourceIds } = job.data;

      console.log(`[FileImportWorker] Processing job ${job.id} for store ${storeId}`);

      try {
        // ストアを取得
        const store = await db.query.fileStores.findFirst({
          where: eq(fileStores.id, storeId),
        });

        if (!store) {
          throw new Error('Store not found');
        }

        if (!store.geminiFileStoreId) {
          throw new Error('Gemini File Search Store not configured');
        }

        // ステータスを更新
        await db
          .update(fileStores)
          .set({ status: 'importing' })
          .where(eq(fileStores.id, storeId));

        // ソースデータを取得
        let sourceData: any[] = [];

        switch (sourceType) {
          case 'article':
            sourceData = await db
              .select()
              .from(curatedContents)
              .where(inArray(curatedContents.id, sourceIds));
            break;

          case 'tool':
            sourceData = await db
              .select()
              .from(aiAssets)
              .where(inArray(aiAssets.id, sourceIds));
            break;

          case 'use_case':
            sourceData = await db.query.useCases.findMany({
              where: inArray(useCases.id, sourceIds),
              with: { steps: true },
            });
            break;
        }

        const totalFiles = sourceData.length;
        let processedFiles = 0;

        // 各ソースデータをファイル化してアップロード
        for (const data of sourceData) {
          let textContent = '';
          let filename = '';

          switch (sourceType) {
            case 'article':
              filename = `article_${data.id}_${Date.now()}.txt`;
              textContent = `タイトル: ${data.title}\n\n`;
              textContent += `要約: ${data.summary || '(なし)'}\n\n`;
              textContent += `URL: ${data.url}\n\n`;
              textContent += `カテゴリ: ${data.category}\n\n`;
              if (data.aiSummary) {
                textContent += `AI要約: ${data.aiSummary}\n\n`;
              }
              if (data.originalContent) {
                textContent += `本文:\n${data.originalContent}\n`;
              }
              break;

            case 'tool':
              filename = `tool_${data.id}_${Date.now()}.txt`;
              textContent = `名前: ${data.name}\n\n`;
              textContent += `タイプ: ${data.assetType}\n\n`;
              textContent += `概要: ${data.shortDescription || '(なし)'}\n\n`;
              textContent += `詳細説明: ${data.fullDescription || '(なし)'}\n\n`;
              textContent += `公式URL: ${data.officialUrl || '(なし)'}\n\n`;
              textContent += `ドキュメントURL: ${data.documentationUrl || '(なし)'}\n`;
              break;

            case 'use_case':
              filename = `use_case_${data.id}_${Date.now()}.txt`;
              textContent = `タイトル: ${data.title}\n\n`;
              textContent += `概要: ${data.shortDescription || '(なし)'}\n\n`;
              textContent += `ゴール: ${data.goal || '(なし)'}\n\n`;
              textContent += `シナリオ: ${data.scenarioText || '(なし)'}\n\n`;
              textContent += `期待される成果: ${data.expectedOutcome || '(なし)'}\n\n`;
              textContent += `難易度: ${data.difficulty || '(なし)'}\n\n`;
              textContent += `所要時間: ${data.estimatedTime || '(なし)'}\n\n`;

              if (data.steps && data.steps.length > 0) {
                textContent += `\n実行手順:\n`;
                data.steps.forEach((step: any) => {
                  textContent += `\nステップ ${step.stepNumber}: ${step.stepTitle}\n`;
                  textContent += `${step.bodyText}\n`;
                  if (step.samplePrompt) {
                    textContent += `サンプルプロンプト: ${step.samplePrompt}\n`;
                  }
                });
              }
              break;
          }

          // テキストファイルを一時保存
          const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'tabi', storeId.toString());
          if (!existsSync(uploadDir)) {
            await mkdir(uploadDir, { recursive: true });
          }

          const filepath = path.join(uploadDir, filename);
          await writeFile(filepath, textContent, 'utf-8');

          // Gemini File Search Storeにアップロード
          let geminiFileId: string | null = null;

          try {
            const result = await uploadFileToGemini(
              filepath,
              filename,
              'text/plain',
              store.geminiFileStoreId
            );

            if (result.success) {
              geminiFileId = result.documentName || null;
            }
          } catch (error) {
            console.error('Failed to upload to Gemini:', error);
          }

          // データベースに記録
          const fileUrl = `/uploads/tabi/${storeId}/${filename}`;
          const [uploadedFile] = await db
            .insert(storeFiles)
            .values({
              storeId,
              fileName: filename,
              fileUrl,
              fileType: 'text/plain',
              fileSize: Buffer.byteLength(textContent, 'utf-8'),
              geminiFileId,
              uploadedAt: new Date(),
            })
            .returning();

          // 追加アイテム記録
          await db.insert(storeAddedItems).values({
            storeId,
            sourceType,
            sourceId: data.id,
            generatedFileId: uploadedFile.id,
            addedAt: new Date(),
          });

          processedFiles++;
          await job.updateProgress((processedFiles / totalFiles) * 100);
        }

        // ストアの更新日時とステータスを更新
        await db
          .update(fileStores)
          .set({
            updatedAt: new Date(),
            status: 'active',
          })
          .where(eq(fileStores.id, storeId));

        console.log(`[FileImportWorker] Job ${job.id} completed. Imported ${processedFiles} files.`);

        return { success: true, importedCount: processedFiles };
      } catch (error: any) {
        console.error(`[FileImportWorker] Job ${job.id} failed:`, error);

        // エラー時もステータスを戻す
        await db
          .update(fileStores)
          .set({ status: 'active' })
          .where(eq(fileStores.id, storeId));

        throw error;
      }
    },
    {
      connection: getBullMQRedis(),
      concurrency: 2, // 同時に2つまで処理
    }
  );

  fileImportWorkerInstance.on('completed', (job) => {
    console.log(`[FileImportWorker] ✅ Job ${job.id} completed`);
  });

  fileImportWorkerInstance.on('failed', (job, err) => {
    console.error(`[FileImportWorker] ❌ Job ${job?.id} failed:`, err.message);
  });

  return fileImportWorkerInstance;
}

