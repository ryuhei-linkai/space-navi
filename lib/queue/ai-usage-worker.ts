import { Worker, Job } from 'bullmq';
import { getBullMQRedis } from '@/lib/redis';
import { AIUsageJobData } from './workflow-queue';
import { generateAIUsageSuggestions } from '@/lib/agents/usage-generation-agent';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// ワーカーインスタンス（実行時に初期化）
let aiUsageWorkerInstance: Worker<AIUsageJobData> | null = null;

export function getAIUsageWorker(): Worker<AIUsageJobData> {
  if (aiUsageWorkerInstance) {
    return aiUsageWorkerInstance;
  }

  aiUsageWorkerInstance = new Worker<AIUsageJobData>(
  'ai-usage-generation',
  async (job: Job<AIUsageJobData>) => {
    const { workflowId, userId, workflowNodes, hearingResponses } = job.data;
    
    console.log(`[AIUsageWorker] Processing job ${job.id} for workflow ${workflowId}`);
    
    try {
      await job.updateProgress(10);
      
      // AI活用提案を生成
      console.log(`[AIUsageWorker] Generating AI usage suggestions...`);
      const suggestions = await generateAIUsageSuggestions({
        workflowNodes,
        hearingResponses,
      });
      
      await job.updateProgress(70);
      
      // 提案をReactFlowノード＆エッジ形式に変換
      const suggestionNodes = suggestions.map((suggestion, index) => ({
        id: `suggestion_${index}`,
        type: 'aiSuggestion',
        position: { x: 0, y: 0 }, // フロントエンドで再配置される
        data: suggestion,
      }));
      
      const suggestionEdges = suggestions.flatMap((suggestion, index) =>
        suggestion.targetNodeIds.map((targetId, idx) => ({
          id: `edge_suggestion_${index}_${targetId}_${idx}`,
          source: `suggestion_${index}`,
          sourceHandle: 'left-source',
          target: targetId,
          targetHandle: 'right-target',
          type: 'default',
          animated: true,
          style: { 
            stroke: '#EAB308', 
            strokeWidth: 2, 
            strokeDasharray: '5,5' 
          },
          markerEnd: {
            type: 'ArrowClosed',
            color: '#EAB308',
          },
        }))
      );
      
      await job.updateProgress(90);
      
      // データベースを更新
      console.log(`[AIUsageWorker] Updating database for workflow ${workflowId}...`);
      console.log(`[AIUsageWorker] Suggestions count: ${suggestions.length}`);
      console.log(`[AIUsageWorker] Suggestion nodes count: ${suggestionNodes.length}`);
      
      const updateResult = await db
        .update(savedWorkflows)
        .set({
          aiSuggestionsData: { 
            suggestions,
            nodes: suggestionNodes, 
            edges: suggestionEdges 
          },
          aiSuggestionsStatus: 'completed',
          isUnread: true,
          updatedAt: new Date(),
        })
        .where(eq(savedWorkflows.id, workflowId))
        .returning();
      
      console.log(`[AIUsageWorker] DB update result:`, updateResult.length > 0 ? 'SUCCESS' : 'NO ROWS UPDATED');
      
      await job.updateProgress(100);
      
      console.log(`[AIUsageWorker] Job ${job.id} completed successfully`);
      
      return {
        success: true,
        workflowId,
        message: 'AI活用提案の生成が完了しました',
      };
    } catch (error: any) {
      console.error(`[AIUsageWorker] Job ${job.id} failed:`, error);
      
      await db
        .update(savedWorkflows)
        .set({
          aiSuggestionsStatus: 'failed',
          aiSuggestionsErrorMessage: error.message || 'AI活用提案の生成に失敗しました',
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

  aiUsageWorkerInstance.on('completed', (job) => {
    console.log(`[AIUsageWorker] Job ${job.id} has been completed`);
  });

  aiUsageWorkerInstance.on('failed', (job, err) => {
    console.error(`[AIUsageWorker] Job ${job?.id} has failed:`, err.message);
  });

  console.log('[AIUsageWorker] Worker started and listening for jobs');
  
  return aiUsageWorkerInstance;
}

