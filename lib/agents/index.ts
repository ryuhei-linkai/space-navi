// エージェントシステムのエントリーポイント
// Note: server-only は削除（ワーカースクリプトとの互換性のため）

/**
 * NAVIシステムのエージェント構成：
 * 
 * 【チャット機能】
 * - chat-agent.ts: 通常のチャット対話を行うエージェント（OpenAI Agents SDK使用）
 * 
 * 【NAVI機能（ワークフロー生成）】
 * - hearing-scenario.ts: 役職別の固定ヒアリングシナリオ（AIなし）
 * - workflow-generation-agent.ts: ワークフロー生成（Vercel AI SDK使用）
 * - pyramid-generation-agent.ts: ピラミッドビュー生成（Vercel AI SDK使用）
 * - workflow-mapping-agent.ts: ワークフロー→ピラミッドのマッピング（ロジックのみ）
 * - usage-generation-agent.ts: AI活用提案生成（Vercel AI SDK使用）
 * 
 * 注意：
 * - OpenAI Agents SDKは「チャット機能」のみで使用
 * - NAVI機能はVercel AI SDKの`generateObject`を使用（構造化出力が必要なため）
 */

// チャットエージェントをエクスポート
export {
  chatAgent,
  executeChat,
  executeChatStream,
  type ChatResult,
} from './chat-agent';

// 型定義をエクスポート
export * from './types';
