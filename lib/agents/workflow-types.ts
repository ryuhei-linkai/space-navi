/**
 * ワークフロー関連の型定義
 */

// ワークフローのノード（個別のタスク）
export type WorkflowNode = {
  id: string;
  label: string; // タスク名
  description: string; // タスクの詳細
  position: { x: number; y: number }; // キャンバス上の位置
};

// ワークフローのエッジ（ノード間の接続）
export type WorkflowEdge = {
  id: string;
  source: string; // 開始ノードのID
  target: string; // 終了ノードのID
};

// 目的と成果
export type ObjectiveAndOutcome = {
  objective: string; // 仕事の目的
  outcomes: string[]; // 日々追っている成果（KPIなど）
};

// ワークフロー全体
export type Workflow = {
  objectiveAndOutcome: ObjectiveAndOutcome;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
};

// AI生成用のコンテキスト
export type WorkflowGenerationContext = {
  role: string; // 役職・職種
  challenge: string; // 課題
  environment: string; // 環境
  responses?: any[]; // ヒアリング回答
  rawHistory?: any[]; // 生の会話履歴
  customObjective?: string; // カスタム目的（再生成時）
  customOutcomes?: string[]; // カスタム成果（再生成時）
};

