import { Worker, Job } from 'bullmq';
import { getBullMQRedis } from '@/lib/redis';
import { PyramidJobData } from './workflow-queue';
import { generatePyramid } from '@/lib/agents/pyramid-generation-agent';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// ワーカーインスタンス（実行時に初期化）
let pyramidWorkerInstance: Worker<PyramidJobData> | null = null;

export function getPyramidWorker(): Worker<PyramidJobData> {
  if (pyramidWorkerInstance) {
    return pyramidWorkerInstance;
  }

  pyramidWorkerInstance = new Worker<PyramidJobData>(
  'pyramid-generation',
  async (job: Job<PyramidJobData>) => {
    const { workflowId, userId, objective, outcomes, role } = job.data;
    
    console.log(`[PyramidWorker] Processing job ${job.id} for workflow ${workflowId}`);
    
    try {
      await job.updateProgress(10);
      
      // ピラミッドを生成
      console.log(`[PyramidWorker] Generating pyramid...`);
      const pyramid = await generatePyramid({ objective, outcomes, role });
      
      await job.updateProgress(70);
      
      // ReactFlowノードとエッジに変換
      const pyramidReactFlowNodes = pyramid.nodes.map((node) => ({
        id: node.id,
        type: 'pyramidElement',
        position: node.position,
        data: {
          id: node.id,
          label: node.label,
          description: node.description,
          level: node.level,
        },
      }));
      
      const pyramidReactFlowEdges = pyramid.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'smoothstep',
        animated: false,
        style: { stroke: '#0066cc', strokeWidth: 2 },
        markerEnd: {
          type: 'ArrowClosed',
          color: '#0066cc',
        },
      }));
      
      await job.updateProgress(90);
      
      // データベースを更新
      console.log(`[PyramidWorker] Updating database for workflow ${workflowId}...`);
      console.log(`[PyramidWorker] Pyramid nodes count: ${pyramidReactFlowNodes.length}`);
      console.log(`[PyramidWorker] Pyramid edges count: ${pyramidReactFlowEdges.length}`);
      
      const updateResult = await db
        .update(savedWorkflows)
        .set({
          pyramidData: { nodes: pyramidReactFlowNodes, edges: pyramidReactFlowEdges },
          pyramidStatus: 'completed',
          isUnread: true,
          updatedAt: new Date(),
        })
        .where(eq(savedWorkflows.id, workflowId))
        .returning();
      
      console.log(`[PyramidWorker] DB update result:`, updateResult.length > 0 ? 'SUCCESS' : 'NO ROWS UPDATED');
      
      await job.updateProgress(100);
      
      console.log(`[PyramidWorker] Job ${job.id} completed successfully`);
      
      return {
        success: true,
        workflowId,
        message: 'ピラミッドの生成が完了しました',
      };
    } catch (error: any) {
      console.error(`[PyramidWorker] Job ${job.id} failed:`, error);
      
      await db
        .update(savedWorkflows)
        .set({
          pyramidStatus: 'failed',
          pyramidErrorMessage: error.message || 'ピラミッドの生成に失敗しました',
          updatedAt: new Date(),
        })
        .where(eq(savedWorkflows.id, workflowId));
      
      throw error;
    }
  },
  {
    connection: getBullMQRedis(),
    concurrency: 2,
  }
  );

  pyramidWorkerInstance.on('completed', (job) => {
    console.log(`[PyramidWorker] Job ${job.id} has been completed`);
  });

  pyramidWorkerInstance.on('failed', (job, err) => {
    console.error(`[PyramidWorker] Job ${job?.id} has failed:`, err.message);
  });

  console.log('[PyramidWorker] Worker started and listening for jobs');
  
  return pyramidWorkerInstance;
}

