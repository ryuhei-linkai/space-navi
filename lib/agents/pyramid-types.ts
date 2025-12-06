/**
 * ピラミッドビュー関連の型定義
 */

// ピラミッドのノード（目的・要素）
export type PyramidNode = {
  id: string;
  label: string; // 要素名
  description: string; // 詳細説明
  level: number; // 階層レベル（0=大目的、1=中間要素、2=小要素）
  position: { x: number; y: number }; // キャンバス上の位置
  parentId?: string | null; // 親ノードのID
  mappedTaskIds?: string[]; // 紐付けられたワークフロータスクのID（オプション）
};

// ピラミッドのエッジ（親子関係）
export type PyramidEdge = {
  id: string;
  source: string; // 親ノードのID
  target: string; // 子ノードのID
};

// ピラミッド全体
export type Pyramid = {
  topObjective: string; // 大目的（仕事の目的そのまま）
  nodes: PyramidNode[];
  edges: PyramidEdge[];
};

// ピラミッド生成用のコンテキスト
export type PyramidGenerationContext = {
  objective: string; // 仕事の目的
  outcomes: string[]; // 追っている成果
  role: string; // 役職
  workflowSummary?: string; // ワークフローの要約（オプション）
};

// ワークフロー紐付け用のコンテキスト
export type WorkflowMappingContext = {
  pyramid: Pyramid; // 既存のピラミッド
  workflowTasks: {
    id: string;
    label: string;
    description: string;
  }[]; // ワークフローのタスクリスト
};

// 紐付け結果
export type TaskMapping = {
  taskId: string; // タスクID
  taskLabel: string; // タスク名
  mappedToPyramidNodeIds: string[]; // 紐付けられたピラミッドノードのIDリスト
  reasoning: string; // 紐付けの理由
};

export type WorkflowMappingResult = {
  mappings: TaskMapping[];
};

