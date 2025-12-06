import { Worker, Job } from 'bullmq';
import { getBullMQRedis } from '@/lib/redis';
import { WorkflowJobData } from './workflow-queue';
import { generateWorkflow } from '@/lib/agents/workflow-generation-agent';
import { db } from '@/lib/db/drizzle';
import { savedWorkflows } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// ワーカーインスタンス（実行時に初期化）
let workflowWorkerInstance: Worker<WorkflowJobData> | null = null;

export function getWorkflowWorker(): Worker<WorkflowJobData> {
  if (workflowWorkerInstance) {
    return workflowWorkerInstance;
  }

  workflowWorkerInstance = new Worker<WorkflowJobData>(
  'workflow-generation',
  async (job: Job<WorkflowJobData>) => {
    const { workflowId, userId, context } = job.data;
    
    console.log(`[WorkflowWorker] Processing job ${job.id} for workflow ${workflowId}`);
    
    try {
      // 進捗を10%に更新
      await job.updateProgress(10);
      
      // ワークフローを生成（OpenAI Agents SDK使用）
      console.log(`[WorkflowWorker] Generating workflow...`);
      const workflow = await generateWorkflow(context);
      
      // 進捗を70%に更新
      await job.updateProgress(70);
      
      // ReactFlowノードとエッジに変換
      const reactFlowNodes = workflow.nodes.map((node) => ({
        id: node.id,
        type: 'workflowTask',
        position: node.position,
        data: {
          id: node.id,
          label: node.label,
          description: node.description,
        },
      }));
      
      const reactFlowEdges = workflow.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#374151', strokeWidth: 2 },
        markerEnd: {
          type: 'ArrowClosed',
          color: '#374151',
        },
      }));
      
      // 進捗を90%に更新
      await job.updateProgress(90);
      
      // タイトルと説明文を生成
      const objective = workflow.objectiveAndOutcome.objective;
      const title = objective.length > 50 
        ? objective.slice(0, 50) + '...' 
        : objective;
      
      // データベースを更新
      console.log(`[WorkflowWorker] Updating database...`);
      await db
        .update(savedWorkflows)
        .set({
          title, // 生成された目的をタイトルに設定
          description: objective, // 完全な目的を説明に設定
          workflowData: { 
            objectiveAndOutcome: workflow.objectiveAndOutcome, // ✅ 目的と成果を含める
            nodes: reactFlowNodes, 
            edges: reactFlowEdges 
          },
          status: 'completed',
          isUnread: true, // 完了したら未読フラグを立てる
          updatedAt: new Date(),
        })
        .where(eq(savedWorkflows.id, workflowId));
      
      // 進捗を100%に更新
      await job.updateProgress(100);
      
      console.log(`[WorkflowWorker] Job ${job.id} completed successfully`);
      
      return {
        success: true,
        workflowId,
        message: 'ワークフローの生成が完了しました',
      };
    } catch (error: any) {
      console.error(`[WorkflowWorker] Job ${job.id} failed:`, error);
      
      // データベースのステータスを失敗に更新
      await db
        .update(savedWorkflows)
        .set({
          status: 'failed',
          errorMessage: error.message || 'ワークフローの生成に失敗しました',
          updatedAt: new Date(),
        })
        .where(eq(savedWorkflows.id, workflowId));
      
      throw error; // ジョブを失敗状態にする
    }
  },
  {
    connection: getBullMQRedis(),
    concurrency: 2, // 同時に2つのジョブを処理
  }
  );

  // ワーカーのイベントリスナー
  workflowWorkerInstance.on('completed', (job) => {
    console.log(`[WorkflowWorker] Job ${job.id} has been completed`);
  });

  workflowWorkerInstance.on('failed', (job, err) => {
    console.error(`[WorkflowWorker] Job ${job?.id} has failed:`, err.message);
  });

  workflowWorkerInstance.on('error', (err) => {
    console.error('[WorkflowWorker] Worker error:', err);
  });

  console.log('[WorkflowWorker] Worker started and listening for jobs');
  
  return workflowWorkerInstance;
}

