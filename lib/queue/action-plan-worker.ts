import { Worker, Job } from 'bullmq';
import { getBullMQRedis } from '@/lib/redis';
import { ActionPlanJobData } from './workflow-queue';
import { generateActionPlans } from '@/lib/agents/action-plan-agent';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// ワーカーインスタンス（実行時に初期化）
let actionPlanWorkerInstance: Worker<ActionPlanJobData> | null = null;

export function getActionPlanWorker(): Worker<ActionPlanJobData> {
  if (actionPlanWorkerInstance) {
    return actionPlanWorkerInstance;
  }

  actionPlanWorkerInstance = new Worker<ActionPlanJobData>(
    'action-plan-generation',
    async (job: Job<ActionPlanJobData>) => {
      const { workflowId, userId, workflowNodes, aiSuggestions, hearingResponses } = job.data;
      
      console.log(`[ActionPlanWorker] Processing job ${job.id} for workflow ${workflowId}`);
      
      try {
        await job.updateProgress(10);
        
        // アクションプラン生成
        console.log(`[ActionPlanWorker] Generating action plans...`);
        const plans = await generateActionPlans({
          workflowNodes,
          aiSuggestions,
          hearingResponses,
        });
        
        await job.updateProgress(70);
        
        console.log(`[ActionPlanWorker] Generated ${plans.length} action plans`);
        
        await job.updateProgress(90);
        
        // データベースを更新
        console.log(`[ActionPlanWorker] Updating database for workflow ${workflowId}...`);
        
        const updateResult = await db
          .update(savedWorkflows)
          .set({
            actionPlanData: { plans },
            actionPlanStatus: 'completed',
            isUnread: true,
            updatedAt: new Date(),
          })
          .where(eq(savedWorkflows.id, workflowId))
          .returning();
        
        console.log(`[ActionPlanWorker] DB update result:`, updateResult.length > 0 ? 'SUCCESS' : 'NO ROWS UPDATED');
        
        await job.updateProgress(100);
        
        console.log(`[ActionPlanWorker] Job ${job.id} completed successfully`);
        
        return {
          success: true,
          workflowId,
          message: 'アクションプランの生成が完了しました',
        };
      } catch (error: any) {
        console.error(`[ActionPlanWorker] Job ${job.id} failed:`, error);
        
        await db
          .update(savedWorkflows)
          .set({
            actionPlanStatus: 'failed',
            actionPlanErrorMessage: error.message || 'アクションプランの生成に失敗しました',
            updatedAt: new Date(),
          })
          .where(eq(savedWorkflows.id, workflowId));
        
        throw error;
      }
    },
    {
      connection: getBullMQRedis(),
      concurrency: 3,
    }
  );

  actionPlanWorkerInstance.on('completed', (job) => {
    console.log(`[ActionPlanWorker] Job ${job.id} has been completed`);
  });

  actionPlanWorkerInstance.on('failed', (job, err) => {
    console.error(`[ActionPlanWorker] Job ${job?.id} has failed:`, err.message);
  });

  console.log('[ActionPlanWorker] Worker started and listening for jobs');
  
  return actionPlanWorkerInstance;
}


