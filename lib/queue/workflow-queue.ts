import { Queue } from 'bullmq';
import { getBullMQRedis } from '@/lib/redis';

export type WorkflowJobData = {
  workflowId: number;
  userId: number;
  context: any;
};

export type PyramidJobData = {
  workflowId: number;
  userId: number;
  objective: string;
  outcomes: string[];
  role: string;
};

export type AIUsageJobData = {
  workflowId: number;
  userId: number;
  workflowNodes: Array<{ id: string; label: string; description: string }>;
  hearingResponses: Record<string, string>;
};

export type MappingJobData = {
  workflowId: number;
  userId: number;
  pyramid: any;
  workflowTasks: Array<{ id: string; label: string; description: string }>;
};

export type ActionPlanJobData = {
  workflowId: number;
  userId: number;
  workflowNodes: Array<{ id: string; label: string; description: string }>;
  aiSuggestions: any[];
  hearingResponses: Record<string, string>;
};

export type FileImportJobData = {
  storeId: number;
  sourceType: 'article' | 'tool' | 'use_case';
  sourceIds: number[];
};

const defaultJobOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential' as const,
    delay: 2000,
  },
  removeOnComplete: {
    age: 24 * 3600,
    count: 100,
  },
  removeOnFail: {
    age: 7 * 24 * 3600,
  },
};

// ワークフロー生成用のキュー
export const workflowQueue = new Queue<WorkflowJobData>('workflow-generation', {
  connection: getBullMQRedis(),
  defaultJobOptions,
});

// ピラミッド生成用のキュー
export const pyramidQueue = new Queue<PyramidJobData>('pyramid-generation', {
  connection: getBullMQRedis(),
  defaultJobOptions,
});

// AI活用提案用のキュー
export const aiUsageQueue = new Queue<AIUsageJobData>('ai-usage-generation', {
  connection: getBullMQRedis(),
  defaultJobOptions,
});

// タスク紐付け用のキュー
export const mappingQueue = new Queue<MappingJobData>('workflow-mapping', {
  connection: getBullMQRedis(),
  defaultJobOptions,
});

// アクションプラン生成用のキュー
export const actionPlanQueue = new Queue<ActionPlanJobData>('action-plan-generation', {
  connection: getBullMQRedis(),
  defaultJobOptions,
});

// ファイルインポート用のキュー
export const fileImportQueue = new Queue<FileImportJobData>('file-import', {
  connection: getBullMQRedis(),
  defaultJobOptions,
});

// ジョブを追加する関数
export async function addWorkflowGenerationJob(data: WorkflowJobData) {
  const job = await workflowQueue.add('generate-workflow', data, {
    jobId: `workflow-${data.workflowId}`,
  });
  
  console.log(`[WorkflowQueue] Job added: ${job.id} for workflow ${data.workflowId}`);
  return job;
}

export async function addPyramidGenerationJob(data: PyramidJobData) {
  const job = await pyramidQueue.add('generate-pyramid', data, {
    jobId: `pyramid-${data.workflowId}`,
  });
  
  console.log(`[PyramidQueue] Job added: ${job.id} for workflow ${data.workflowId}`);
  return job;
}

export async function addAIUsageGenerationJob(data: AIUsageJobData) {
  const job = await aiUsageQueue.add('generate-ai-usage', data, {
    jobId: `ai-usage-${data.workflowId}`,
  });
  
  console.log(`[AIUsageQueue] Job added: ${job.id} for workflow ${data.workflowId}`);
  return job;
}

export async function addMappingJob(data: MappingJobData) {
  const job = await mappingQueue.add('map-workflow', data, {
    jobId: `mapping-${data.workflowId}`,
  });
  
  console.log(`[MappingQueue] Job added: ${job.id} for workflow ${data.workflowId}`);
  return job;
}

export async function addActionPlanGenerationJob(data: ActionPlanJobData) {
  const job = await actionPlanQueue.add('generate-action-plan', data, {
    jobId: `action-plan-${data.workflowId}`,
  });
  
  console.log(`[ActionPlanQueue] Job added: ${job.id} for workflow ${data.workflowId}`);
  return job;
}

export async function addFileImportJob(data: FileImportJobData) {
  const job = await fileImportQueue.add('import-files', data, {
    jobId: `file-import-${data.storeId}-${Date.now()}`,
  });
  
  console.log(`[FileImportQueue] Job added: ${job.id} for store ${data.storeId}`);
  return job;
}

// ジョブのステータスを確認する関数
export async function getWorkflowJobStatus(workflowId: number) {
  const jobId = `workflow-${workflowId}`;
  const job = await workflowQueue.getJob(jobId);
  
  if (!job) {
    return null;
  }
  
  const state = await job.getState();
  return {
    id: job.id,
    state,
    progress: job.progress,
    failedReason: job.failedReason,
    returnvalue: job.returnvalue,
  };
}

