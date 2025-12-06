// AI活用提案のためのヒアリングシナリオ
export type UsageHearingStep = {
  id: string;
  question: string;
  description: string;
  options: Array<{
    id: string;
    label: string;
    description?: string;
  }>;
};

export const USAGE_HEARING_SCENARIO: UsageHearingStep[] = [
  {
    id: 'improvement_target',
    question: '最も効率化したい業務はどれですか？',
    description: 'AI導入の優先順位が高いタスクを選んでください',
    options: [
      { id: 'documentation', label: '資料・ドキュメント作成', description: '議事録、報告書、提案書など' },
      { id: 'communication', label: 'メール・チャット対応', description: '返信作成、問い合わせ対応、日程調整' },
      { id: 'research', label: '情報収集・リサーチ', description: '業界動向、競合調査、データ検索' },
      { id: 'analysis', label: 'データ分析・集計', description: 'Excel作業、数値分析、レポート作成' },
      { id: 'ideation', label: '企画・アイデア出し', description: 'ブレスト、施策立案、壁打ち' },
      { id: 'creative', label: '制作・クリエイティブ', description: '画像生成、動画編集、コード生成' },
    ],
  },
  {
    id: 'pain_point',
    question: 'その業務の「一番の悩み」は何ですか？',
    description: '具体的な課題を特定し、解決策を提案します',
    options: [
      { id: 'time', label: '時間がかかりすぎる', description: '単純作業だが量が多い、工数が圧迫している' },
      { id: 'quality', label: '品質が安定しない', description: 'ミスが多い、人によって質がばらつく' },
      { id: 'mental', label: '精神的な負担が大きい', description: 'クレーム対応や苦手な作業で疲弊する' },
      { id: 'skill', label: 'スキル・知識不足', description: 'やり方がわからない、専門知識が必要' },
      { id: 'start', label: '着手が遅れる', description: '何から始めればいいか迷って時間が経つ' },
    ],
  },
  {
    id: 'tool_environment',
    question: '職場で利用可能なAIツールは？',
    description: '提案可能なツールを特定します（複数回答可の想定ですが、主要なものを選択）',
    options: [
      { id: 'chatgpt_plus', label: 'ChatGPT (有料版/Team/Enterprise)', description: 'GPT-4が利用可能' },
      { id: 'chatgpt_free', label: 'ChatGPT (無料版)', description: 'GPT-3.5/4o-mini' },
      { id: 'copilot', label: 'Microsoft Copilot (M365)', description: 'Office製品（Word/Excel/PPT）と連携' },
      { id: 'gemini', label: 'Google Gemini (Workspace)', description: 'Google Docs/Sheetsと連携' },
      { id: 'claude', label: 'Claude (Anthropic)', description: '長文読解や自然な文章作成に強い' },
      { id: 'none', label: '現在は利用なし / 禁止', description: 'これから導入検討、またはセキュリティ制限あり' },
    ],
  },
];
