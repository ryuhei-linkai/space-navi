import { Worker, Job } from 'bullmq';
import { getBullMQRedis } from '@/lib/redis';
import { MappingJobData } from './workflow-queue';
import { mapWorkflowToPyramid } from '@/lib/agents/workflow-mapping-agent';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// ワーカーインスタンス（実行時に初期化）
let mappingWorkerInstance: Worker<MappingJobData> | null = null;

export function getMappingWorker(): Worker<MappingJobData> {
  if (mappingWorkerInstance) {
    return mappingWorkerInstance;
  }

  mappingWorkerInstance = new Worker<MappingJobData>(
  'workflow-mapping',
  async (job: Job<MappingJobData>) => {
    const { workflowId, userId, pyramid, workflowTasks } = job.data;
    
    console.log(`[MappingWorker] Processing job ${job.id} for workflow ${workflowId}`);
    
    try {
      await job.updateProgress(10);
      
      // ワークフローを紐付け
      console.log(`[MappingWorker] Mapping workflow to pyramid...`);
      const mappingResult = await mapWorkflowToPyramid({
        pyramid,
        workflowTasks,
      });
      
      await job.updateProgress(90);
      
      // データベースを更新
      console.log(`[MappingWorker] Updating database...`);
      await db
        .update(savedWorkflows)
        .set({
          mappingData: mappingResult,
          mappingStatus: 'completed',
          isUnread: true,
          updatedAt: new Date(),
        })
        .where(eq(savedWorkflows.id, workflowId));
      
      await job.updateProgress(100);
      
      console.log(`[MappingWorker] Job ${job.id} completed successfully`);
      
      return {
        success: true,
        workflowId,
        message: 'タスク紐付けが完了しました',
      };
    } catch (error: any) {
      console.error(`[MappingWorker] Job ${job.id} failed:`, error);
      
      await db
        .update(savedWorkflows)
        .set({
          mappingStatus: 'failed',
          mappingErrorMessage: error.message || 'タスク紐付けに失敗しました',
          updatedAt: new Date(),
        })
        .where(eq(savedWorkflows.id, workflowId));
      
      throw error;
    }
  },
  {
    connection: getBullMQRedis(),
    concurrency: 5, // 軽い処理なので多めに
  }
  );

  mappingWorkerInstance.on('completed', (job) => {
    console.log(`[MappingWorker] Job ${job.id} has been completed`);
  });

  mappingWorkerInstance.on('failed', (job, err) => {
    console.error(`[MappingWorker] Job ${job?.id} has failed:`, err.message);
  });

  console.log('[MappingWorker] Worker started and listening for jobs');
  
  return mappingWorkerInstance;
}

