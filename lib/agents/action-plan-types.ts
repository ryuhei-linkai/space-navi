// アクションプラン生成の型定義
export type ActionPlan = {
  id: string;
  type: 'habit' | 'notification' | 'share';
  title: string;
  description: string;
  actions: string[]; // 具体的なアクション項目
  
  // 習慣計画の場合
  tools?: string[]; // 使用するツール名
  businessScenarios?: string[]; // 業務シーン
  
  // 通知設定の場合
  notificationTopics?: string[]; // 通知を受け取るトピック
  
  // 共有の場合
  shareMessage?: string; // 共有する宣言メッセージ
};

export type ActionPlanGenerationContext = {
  workflowNodes: any[];
  aiSuggestions: any[]; // AI活用提案
  hearingResponses: Record<string, string>;
};


