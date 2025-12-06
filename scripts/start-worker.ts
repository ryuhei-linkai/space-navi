/**
 * BullMQワーカーを起動するスクリプト
 * 
 * 使用方法:
 * pnpm tsx scripts/start-worker.ts
 * 
 * または別ターミナルで:
 * NODE_ENV=production pnpm tsx scripts/start-worker.ts
 */

// server-onlyの制限を回避するため、サーバー環境であることを明示
process.env.NEXT_RUNTIME = 'nodejs';

// 環境変数を読み込み
import dotenv from 'dotenv';
dotenv.config();

// ワーカー関数をインポート（実行時に初期化される）
import { getWorkflowWorker } from '@/lib/queue/workflow-worker';
import { getPyramidWorker } from '@/lib/queue/pyramid-worker';
import { getAIUsageWorker } from '@/lib/queue/ai-usage-worker';
import { getMappingWorker } from '@/lib/queue/mapping-worker';
import { getActionPlanWorker } from '@/lib/queue/action-plan-worker';
import { getFileImportWorker } from '@/lib/queue/file-import-worker';

console.log('🚀 Starting BullMQ workers...');
console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`🔗 Redis URL: ${process.env.REDIS_URL || 'redis://localhost:6379'}`);
console.log('');

// ワーカーを初期化（ここで初めてRedis接続が発生）
const workflowWorker = getWorkflowWorker();
const pyramidWorker = getPyramidWorker();
const aiUsageWorker = getAIUsageWorker();
const mappingWorker = getMappingWorker();
const actionPlanWorker = getActionPlanWorker();
const fileImportWorker = getFileImportWorker();

console.log('');
console.log('👷 Active workers:');
console.log('  - WorkflowWorker (workflow-generation)');
console.log('  - PyramidWorker (pyramid-generation)');
console.log('  - AIUsageWorker (ai-usage-generation)');
console.log('  - MappingWorker (workflow-mapping)');
console.log('  - ActionPlanWorker (action-plan-generation)');
console.log('  - FileImportWorker (file-import)');
console.log('');

// グレースフルシャットダウン
const shutdown = async () => {
  console.log('\n⏹️  Shutting down workers...');
  await Promise.all([
    workflowWorker.close(),
    pyramidWorker.close(),
    aiUsageWorker.close(),
    mappingWorker.close(),
    actionPlanWorker.close(),
    fileImportWorker.close(),
  ]);
  console.log('✅ All workers shut down successfully');
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log('✅ All workers are running. Press Ctrl+C to stop.');

// Cloud Run用のヘルスチェックHTTPサーバー
import http from 'http';
const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      workers: ['workflow-generation', 'pyramid-generation', 'ai-usage-generation', 'workflow-mapping', 'action-plan-generation', 'file-import'],
      timestamp: new Date().toISOString()
    }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`🏥 Health check server listening on port ${PORT}`);
});

