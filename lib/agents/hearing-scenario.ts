export type HearingStep = {
  id: string;
  question: string;
  description: string;
  options: Array<{
    id: string;
    label: string;
    description?: string;
  }>;
};

// 役職ごとの条件分岐ヒアリングシナリオ
export const HEARING_SCENARIOS: Record<string, HearingStep[]> = {
  // 経営層・役員
  executive: [
    {
      id: 'management_scope',
      question: 'あなたの管掌範囲は？',
      description: '意思決定の範囲を特定します',
      options: [
        { id: 'ceo', label: '全社（CEO・代表）', description: '会社全体の経営判断' },
        { id: 'cxo', label: '特定機能（CxO）', description: '営業、技術、財務など特定領域' },
        { id: 'division', label: '事業部長', description: '特定の事業部門を管掌' },
        { id: 'subsidiary', label: '子会社・関連会社', description: 'グループ会社の経営' },
      ],
    },
    {
      id: 'decision_focus',
      question: '日々の意思決定で最も多いのは？',
      description: 'ワークフローのメインタスクを特定します',
      options: [
        { id: 'strategy', label: '戦略・方針策定', description: '中長期計画、新規事業など' },
        { id: 'budget', label: '予算・投資判断', description: '予算配分、投資承認など' },
        { id: 'hr', label: '人事・組織', description: '採用、評価、組織改編など' },
        { id: 'approval', label: '承認・決裁業務', description: '稟議、契約、重要案件の承認' },
        { id: 'external', label: '対外交渉', description: '株主、取引先、メディア対応など' },
      ],
    },
    {
      id: 'meeting_style',
      question: '会議・MTGのスタイルは？',
      description: 'コミュニケーションパターンを把握します',
      options: [
        { id: 'many_meetings', label: '会議が多い（1日5件以上）', description: '定例会議、報告会、決裁会議など' },
        { id: 'strategic', label: '戦略会議中心', description: '少数だが重要な会議' },
        { id: 'one_on_one', label: '1on1・個別相談', description: '部下やキーパーソンとの個別面談' },
        { id: 'external', label: '社外との会議', description: '顧客、パートナー、投資家など' },
      ],
    },
    {
      id: 'info_source',
      question: '業務で必要な情報のインプット方法は？',
      description: '情報収集のワークフローを把握します',
      options: [
        { id: 'reports', label: '部下からの定期報告', description: '週報、月報、ダッシュボードなど' },
        { id: 'meetings', label: '会議での情報共有', description: 'MTGで状況を把握' },
        { id: 'data', label: 'データ・レポート分析', description: '数値データを直接確認' },
        { id: 'external', label: '業界情報・市場調査', description: 'ニュース、レポート、人脈など' },
      ],
    },
  ],

  // マネージャー・管理職
  manager: [
    {
      id: 'team_size',
      question: 'チームの規模は？',
      description: 'マネジメントの範囲を特定します',
      options: [
        { id: 'small', label: '3-5名', description: '少人数チーム' },
        { id: 'medium', label: '6-15名', description: '中規模チーム' },
        { id: 'large', label: '16名以上', description: '大規模チーム・複数チーム' },
      ],
    },
    {
      id: 'management_focus',
      question: 'マネジメントで最も時間を使うのは？',
      description: 'メインタスクを特定します',
      options: [
        { id: 'one_on_one', label: '1on1・メンバー育成', description: '個別面談、コーチング' },
        { id: 'goal', label: '目標管理・進捗確認', description: 'KPI管理、進捗レビュー' },
        { id: 'resource', label: 'リソース配分・調整', description: '人員配置、優先順位付け' },
        { id: 'problem', label: '問題解決・トラブル対応', description: 'ブロッカー除去、エスカレ対応' },
        { id: 'report', label: '上位層への報告', description: '役員報告、部門間調整' },
      ],
    },
    {
      id: 'member_autonomy',
      question: 'メンバーの自律性は？',
      description: '承認フローを把握します',
      options: [
        { id: 'high', label: '高い（任せている）', description: 'メンバーが自己判断で進める' },
        { id: 'medium', label: '中程度', description: '重要な判断は相談・承認が必要' },
        { id: 'low', label: '低い（細かく管理）', description: '日々の細かい指示・確認が必要' },
      ],
    },
    {
      id: 'workload_balance',
      question: 'プレイヤー業務とマネジメント業務の比率は？',
      description: 'ワークフローの構成を決定します',
      options: [
        { id: 'mostly_manager', label: 'ほぼマネジメント（8割以上）', description: '自分で手を動かすことは少ない' },
        { id: 'balanced', label: '半々', description: 'マネジメントと実務の両方' },
        { id: 'mostly_player', label: 'プレイヤー中心', description: 'マネジメントは2-3割程度' },
      ],
    },
  ],

  // 営業・マーケティング
  sales_marketing: [
    {
      id: 'sales_type',
      question: 'どのような営業スタイルですか？',
      description: '営業プロセスを特定します',
      options: [
        { id: 'field', label: 'フィールドセールス', description: '顧客先を訪問しての営業' },
        { id: 'inside', label: 'インサイドセールス', description: '電話・オンラインでの営業' },
        { id: 'account', label: 'アカウント営業', description: '既存顧客の深耕・拡大' },
        { id: 'new', label: '新規開拓', description: '新規顧客の獲得' },
        { id: 'marketing', label: 'マーケティング施策', description: '広告運用、コンテンツ制作、イベント企画' },
      ],
    },
    {
      id: 'sales_cycle',
      question: '商談サイクル・リードタイムは？',
      description: 'ワークフローの期間を把握します',
      options: [
        { id: 'short', label: '短期（即日〜1週間）', description: '即決・短期クロージング' },
        { id: 'medium', label: '中期（1ヶ月程度）', description: '数回の商談を経てクロージング' },
        { id: 'long', label: '長期（数ヶ月〜）', description: '複雑な提案、大型案件' },
        { id: 'continuous', label: '継続フォロー型', description: 'サブスク、リピート営業' },
      ],
    },
    {
      id: 'daily_tasks',
      question: '日々の業務で最も時間を使うのは？',
      description: 'メインタスクを特定します',
      options: [
        { id: 'meetings', label: '商談・顧客MTG', description: '顧客との打ち合わせ' },
        { id: 'proposal', label: '提案資料作成', description: '見積もり、提案書、プレゼン資料' },
        { id: 'follow', label: 'フォローアップ', description: 'メール、電話での追客' },
        { id: 'crm', label: 'CRM・営業管理', description: 'Salesforce、HubSpotなどへの入力' },
        { id: 'research', label: '市場調査・リサーチ', description: '競合分析、ターゲット調査' },
      ],
    },
    {
      id: 'reporting',
      question: '営業報告・数値管理の頻度は？',
      description: 'レポーティングタスクを把握します',
      options: [
        { id: 'daily', label: '日次報告', description: '毎日、進捗を報告' },
        { id: 'weekly', label: '週次報告', description: '週1回の報告・レビュー' },
        { id: 'monthly', label: '月次中心', description: '月末の締めと報告' },
        { id: 'realtime', label: 'リアルタイム共有', description: 'CRMで常に可視化、報告は最小限' },
      ],
    },
  ],

  // エンジニア・技術職
  engineer: [
    {
      id: 'dev_type',
      question: 'あなたの開発領域は？',
      description: '技術スタックを特定します',
      options: [
        { id: 'frontend', label: 'フロントエンド', description: 'Web UI、モバイルアプリなど' },
        { id: 'backend', label: 'バックエンド', description: 'API、サーバーサイド、DB設計' },
        { id: 'fullstack', label: 'フルスタック', description: '全領域を担当' },
        { id: 'infra', label: 'インフラ・DevOps', description: 'サーバー、クラウド、CI/CD' },
        { id: 'data', label: 'データエンジニア', description: 'データ基盤、パイプライン' },
        { id: 'ml', label: 'ML・AI', description: '機械学習、AIモデル開発' },
      ],
    },
    {
      id: 'dev_methodology',
      question: '開発手法・チーム体制は？',
      description: 'ワークフローのサイクルを把握します',
      options: [
        { id: 'agile', label: 'アジャイル・スクラム', description: 'スプリント、デイリースタンドアップ' },
        { id: 'kanban', label: 'カンバン', description: '継続的なフロー、WIP制限' },
        { id: 'waterfall', label: 'ウォーターフォール', description: '要件→設計→実装→テスト' },
        { id: 'solo', label: '個人開発', description: '自分のペースで進める' },
      ],
    },
    {
      id: 'task_breakdown',
      question: '日々の作業で最も多いのは？',
      description: 'メインタスクを特定します',
      options: [
        { id: 'coding', label: 'コーディング・実装', description: '実際にコードを書く時間' },
        { id: 'review', label: 'コードレビュー', description: '他メンバーのコードをレビュー' },
        { id: 'design', label: '設計・アーキテクチャ', description: '技術選定、設計ドキュメント作成' },
        { id: 'debug', label: 'デバッグ・障害対応', description: 'バグ修正、トラブルシューティング' },
        { id: 'meeting', label: '会議・仕様調整', description: 'MTG、要件定義、仕様確認' },
      ],
    },
    {
      id: 'deployment',
      question: 'デプロイ・リリースの頻度は？',
      description: 'リリースサイクルを把握します',
      options: [
        { id: 'continuous', label: '継続的（毎日）', description: 'CI/CDで随時デプロイ' },
        { id: 'weekly', label: '週次', description: '週1回のリリース' },
        { id: 'sprint', label: 'スプリント終了時', description: '2-4週間ごと' },
        { id: 'planned', label: '計画リリース', description: '月次や四半期ごと' },
      ],
    },
  ],

  // バックオフィス・事務
  backoffice: [
    {
      id: 'department',
      question: '具体的にどの部門ですか？',
      description: '業務領域を特定します',
      options: [
        { id: 'hr', label: '人事', description: '採用、育成、評価、労務管理' },
        { id: 'accounting', label: '経理・財務', description: '記帳、決算、資金管理' },
        { id: 'legal', label: '法務', description: '契約審査、コンプライアンス' },
        { id: 'ga', label: '総務', description: 'オフィス管理、備品、社内イベント' },
        { id: 'admin', label: '一般事務', description: 'データ入力、書類作成、電話対応' },
      ],
    },
    {
      id: 'task_nature',
      question: 'あなたの業務の性質は？',
      description: 'ワークフローパターンを把握します',
      options: [
        { id: 'routine', label: '定型業務中心', description: '毎日/毎月決まった作業' },
        { id: 'deadline', label: '締め切り駆動', description: '月末、四半期末などに集中' },
        { id: 'request', label: '依頼対応型', description: '社内からの依頼に都度対応' },
        { id: 'project', label: 'プロジェクト型', description: '制度設計、システム導入などのプロジェクト' },
      ],
    },
    {
      id: 'tools_used',
      question: '主に使用するツール・システムは？',
      description: '業務フローを具体化します',
      options: [
        { id: 'erp', label: 'ERP・基幹システム', description: '会計システム、勤怠システムなど' },
        { id: 'spreadsheet', label: 'Excel・スプレッドシート', description: '表計算での集計・管理' },
        { id: 'docs', label: '文書作成ツール', description: 'Word、Googleドキュメントなど' },
        { id: 'specialized', label: '専門システム', description: '人事システム、契約管理システムなど' },
      ],
    },
  ],

  // クリエイティブ・企画
  creative: [
    {
      id: 'creative_type',
      question: 'どのような制作物を扱いますか？',
      description: '制作ワークフローを特定します',
      options: [
        { id: 'graphic', label: 'グラフィックデザイン', description: 'バナー、ポスター、ブランドデザイン' },
        { id: 'web', label: 'Webデザイン', description: 'UI/UX、サイトデザイン' },
        { id: 'video', label: '動画・映像', description: '動画編集、モーショングラフィックス' },
        { id: 'writing', label: 'ライティング・編集', description: '記事、コピー、シナリオ' },
        { id: 'planning', label: '企画・コンセプト', description: 'キャンペーン企画、商品企画' },
      ],
    },
    {
      id: 'creative_process',
      question: '制作プロセスはどのような流れですか？',
      description: 'ワークフローの段階を把握します',
      options: [
        { id: 'request_based', label: '依頼ベース', description: '依頼 → 制作 → 納品' },
        { id: 'proposal', label: '提案型', description: '企画 → 提案 → 承認 → 制作' },
        { id: 'iteration', label: '反復型', description: 'ドラフト → レビュー → 修正を繰り返す' },
        { id: 'continuous', label: '継続制作', description: '日々コンテンツを量産' },
      ],
    },
    {
      id: 'feedback_cycle',
      question: 'レビュー・フィードバックの頻度は？',
      description: '承認フローを把握します',
      options: [
        { id: 'frequent', label: '頻繁（毎回）', description: '制作物ごとに必ずレビュー' },
        { id: 'milestone', label: 'マイルストーン時', description: '初稿、最終稿など節目で確認' },
        { id: 'final', label: '最終確認のみ', description: '完成後に確認してもらう' },
        { id: 'minimal', label: 'ほぼ自己完結', description: 'レビューは最小限' },
      ],
    },
  ],

  // 共通（その他の役職）
  common: [
    {
      id: 'work_cycle',
      question: 'あなたの仕事のサイクルは？',
      description: 'ワークフローの繰り返しパターンを把握します',
      options: [
        { id: 'daily', label: '日次タスク中心', description: '毎日似たような業務を繰り返す' },
        { id: 'weekly', label: '週次サイクル', description: '週単位で業務が回る' },
        { id: 'project', label: 'プロジェクト単位', description: '数週間〜数ヶ月の案件を並行' },
        { id: 'adhoc', label: '都度対応', description: 'その都度発生する案件を処理' },
        { id: 'mixed', label: '定型と非定型の混合', description: 'ルーティンと突発の両方' },
      ],
    },
    {
      id: 'collaboration',
      question: '日々の業務で、どのような人と関わりますか？',
      description: '連携タスクを特定します',
      options: [
        { id: 'solo', label: '基本的に一人で完結', description: '自分の裁量で進められる' },
        { id: 'team', label: 'チーム内での連携', description: '同じチームと協力' },
        { id: 'approval', label: '上司への報告・承認', description: 'レビューや承認プロセス' },
        { id: 'cross_team', label: '他部署との調整', description: '複数部署を巻き込む' },
        { id: 'external', label: '社外との調整', description: '顧客、パートナーとのやりとり' },
      ],
    },
    {
      id: 'work_style',
      question: 'あなたの働き方のスタイルは？',
      description: 'コミュニケーション方法を把握します',
      options: [
        { id: 'office', label: 'オフィス勤務', description: '主に対面でのコミュニケーション' },
        { id: 'remote', label: 'リモート勤務', description: 'オンラインでのコミュニケーション' },
        { id: 'hybrid', label: 'ハイブリッド', description: 'オフィスとリモートを併用' },
        { id: 'field', label: '外回り・出張多め', description: '顧客先訪問や現場作業' },
      ],
    },
  ],
};

// 役職IDからヒアリングシナリオを取得
export function getHearingScenarioForRole(roleId: string): HearingStep[] {
  return HEARING_SCENARIOS[roleId] || HEARING_SCENARIOS.common;
}
