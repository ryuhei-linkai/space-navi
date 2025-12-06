/**
 * エージェントシステムの型定義
 */

/**
 * 実行モード
 */
export type ExecutionMode = 'chat' | 'agent';

/**
 * タスクコンテキスト
 * ヒアリングで収集されたユーザーの要求に関する情報
 */
export type TaskContext = Record<string, any>;

/**
 * ヒアリング結果
 */
export interface HearingResult {
  /** 収集したコンテキスト */
  context: TaskContext;
  /** 推奨実行モード */
  recommendedMode: ExecutionMode;
  /** 判断の理由 */
  reasoning: string;
  /** ヒアリングが完了したか */
  completed: boolean;
  /** 次のアクション（継続または完了） */
  nextAction?: 'continue' | 'complete';
}

/**
 * プロンプト生成結果
 */
export interface PromptGenerationResult {
  /** 生成されたプロンプトオプション（3パターン） */
  prompts: Array<{
    id: string;
    title: string;
    description: string;
    prompt: string;
  }>;
  /** 推奨実行モード */
  recommendedMode: ExecutionMode;
}

/**
 * 実行結果
 */
export interface ExecutionResult {
  /** 実行が成功したか */
  success: boolean;
  /** 実行結果の出力 */
  output?: string;
  /** エラーメッセージ */
  error?: string;
}

/**
 * ストリーミング実行結果
 */
export interface ExecutionStreamResult {
  /** ストリームオブジェクト */
  stream: AsyncIterable<string>;
}
