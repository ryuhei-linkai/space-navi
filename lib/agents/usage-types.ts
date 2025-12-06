// AI活用提案の型定義（RAG対応版）
export type AIUsageSuggestion = {
  id: string;
  targetNodeIds: string[]; // 提案を適用する対象のノードID（複数可）
  title: string; // 提案のタイトル（例：「ChatGPTで議事録自動化」）
  description: string; // 具体的な活用方法
  tool: string; // 推奨ツール（ChatGPT, Claude, Copilotなど）
  effect: string; // 期待される効果
  
  // 🆕 RAG引用情報
  referencedUseCases?: {
    id: number;
    title: string;
    relevanceScore?: number;
  }[];
  referencedTools: {
    id: number;
    name: string;
    assetType: string;
    iconUrl: string | null;
  }[];
};

export type AIUsageGenerationContext = {
  workflowNodes: any[]; // 現在のワークフローノード
  hearingResponses: Record<string, string>; // ヒアリング結果
};

