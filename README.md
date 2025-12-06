# SPACE NAVI - 宇宙業界の知識を、AIで加速する。

SPACE NAVIは、宇宙業界に特化したAI活用支援プラットフォームです。設計図、論文、技術文書などをRAG化し、業務効率化と知識共有を実現します。

**コンセプト**: 宇宙業界の専門知識をAIで活用し、人材不足と情報の複雑性を解決する

## ✨ 主な機能

### 🎯 NAVIモード - 業務フロー可視化
- **役職別ヒアリング**: 宇宙業界の役職（衛星設計エンジニア、研究者など）に合わせた質問
- **ワークフロー自動生成**: 業務フローを可視化（ReactFlow）
- **ピラミッドビュー**: プロジェクト目的をMECEで分解
- **AI活用提案**: 各ステップでの最適なツール・AI活用法を提案

### 🚀 TABIモード - ナレッジベース（NotebookLM風）
- **ファイルアップロード**: 設計図、論文、技術文書をPDF/DOCX形式でアップロード
- **RAGチャットボット**: Gemini 2.5 Flash + File Search APIでファイル内容を検索・回答
- **個別エージェント機能**:
  - スライド生成: プレゼンテーション用スライドを自動作成
  - インフォグラフィック生成: データを視覚化
  - クイズ生成: 学習用クイズを作成
  - 要約生成: 長文文書を要約
  - レポート生成: 詳細なレポートを作成
- **ナレッジ管理**: 作成したナレッジベースをカード形式で保存・管理

### 🛠️ 宇宙ツールカタログ
- **宇宙業界向けツール**: CAD（CATIA、SolidWorks）、シミュレーション（STK、GMAT）、データ分析（MATLAB、Python）
- **リレーションネットワーク**: ツール間の関連性を可視化
- **CRUD機能**: 新規ツール追加、編集、削除
- **NAVIに追加**: ツール情報をTABIのナレッジベースに追加可能
- **タグ付け**: 用途、職種、技術別にフィルタリング

### 👥 ユースケース広場（宇宙業界版）
- **実践事例集**: 宇宙業界でのAI活用事例（論文データベース、ミッション計画書生成など）
- **ステップバイステップガイド**: 具体的な実行手順を詳細に解説
- **使用ツール表示**: 各ユースケースで使用するツールを明示
- **NAVIに追加**: ユースケース情報をナレッジベースに追加可能
- **難易度表示**: 初心者向け、中級者向け、上級者向け

### 🤖 AIエージェントシステム

NAVIは2つのAI SDKを目的に応じて使い分けています：

| SDK | 使用箇所 | 理由 |
|-----|---------|------|
| **OpenAI Agents SDK** | チャット機能 | エージェント機能、会話管理、ストリーミングに最適 |
| **OpenAI Agents SDK + Structured Outputs** | ワークフロー生成<br>ピラミッドビュー生成<br>**AI活用提案生成（RAG対応）** | Zodスキーマによる構造化出力が必要なため |

**実装アーキテクチャ**:
- チャット: `chat-agent.ts` → OpenAI Agents SDK
- ワークフロー: `workflow-generation-agent.ts` → OpenAI Agents SDK + Zod
- ピラミッド: `pyramid-generation-agent.ts` → OpenAI Agents SDK + Zod
- **AI活用提案**: `usage-generation-agent.ts` → OpenAI Agents SDK + Zod + **ハイブリッドRAG**
  - `search_use_cases`: ユースケース広場から関連事例を検索
  - `search_ai_tools`: AIツール広場から最適なツールを検索
  - pgvector + PostgreSQL でセマンティック検索（70%）+ キーワード検索（30%）

### 📰 宇宙業界メディア
- 宇宙業界ニュースの自動収集（NASA、SpaceNews、JAXA等）
- RSS + AI要約・タグ付け
- NAVIに追加: 記事をナレッジベースに追加してAI検索可能に

### 🛠️ AIツール広場（実装済み）
**コンセプト**: "AI Assets Catalog & Network" - AIに関する資産のカタログとリレーションネットワーク

#### **主要機能**

**1. AIアセットの統合管理**
- **5つのタイプを一元管理**: Provider（企業）/ Service（サービス）/ Model（モデル）/ Tool（ツール）/ MCP Tool
- **タイプ別アイコン**: ミニマルなSVGアイコン（Building2, Globe, Brain, Wrench, Cable）
- **グラデーションバッジ**: タイプごとに美しいグラデーション + 白文字のバッジ表示

**2. リレーションネットワーク**
- **多対多リレーション**: 各アセットが他のタイプのアセットを複数参照可能
- **ネストした関連表示**: 例: ChatGPT（Service）→ OpenAI（Provider）+ GPT-5（Model）
- **カード右下にアイコン表示**: 関連アセットのアイコンを最大3つ + "+N" で表示
- **双方向参照**: アセット ↔ ユースケース間の相互リンク

**3. CRUD機能**
- **新規作成**: `/tool-plaza/create` - 関連アセットをマルチセレクトで選択
- **編集**: `/tool-plaza/[slug]/edit` - タイプ変更、関連アセット編集
- **削除**: 詳細ページから削除可能
- **画像アップロード**: アイコン・サムネイル画像をファイルアップロード（最大5MB）

**4. 検索・フィルター**
- **タイプ別フィルタリング**: Provider/Service/Model/Tool/MCPで絞り込み
- **検索機能**: 名前・説明文で検索
- **タグシステム**: 用途、職種、技術、ベンダー、料金の5軸でタグ付け

**5. 詳細ページ**
- **タイプ別技術情報**: Context Window、モダリティ、プラットフォーム等
- **関連アセット表示**: ネットワーク構造をカード形式で可視化
- **使用ユースケース表示**: このアセットを使っているユースケース一覧
- **公式リンク**: 公式サイト・ドキュメントへのリンク

**データ構造**:
```typescript
// AIアセット本体
ai_assets {
  assetType: provider | service | model | tool | mcp_tool
  name, slug, shortDescription, fullDescription
  iconUrl, thumbnailUrl, officialUrl, documentationUrl
  typeSpecificData: JSONB (タイプ別詳細)
  recordUpdatedAt, sourceLastCheckedAt, officialLastUpdateDate
}

// アセット間リレーション（多対多）
asset_relations {
  assetId → relatedAssetId
}

// タグ
tags { name, slug, tagType, color }
asset_tags { assetId × tagId }
```

### 👥 ユースケース広場（実装済み・拡張版）
**コンセプト**: "Recipe & Case Studies Network" - 具体的な使い方のレシピ集とAIアセットネットワーク

#### **主要機能**

**1. ユースケース管理**
- **新規作成**: `/use-cases/create` - 画像アップロード、関連アセット選択
- **詳細表示**: ステップバイステップガイド、サンプルプロンプト
- **検索・フィルター**: すべて/自分の投稿/公開中で絞り込み
- **公開設定**: 非公開（自分のみ）/ 公開（全員に共有）

**2. AIアセットとのリレーション**
- **使用ツール・モデル選択**: マルチセレクトで複数のアセットを選択可能
- **ネストした関連表示**: ChatGPT選択 → OpenAI, GPT-5も自動表示
- **カード右下にアイコン**: 関連アセット + ネストした関連を最大3つ + "+N" 表示
- **双方向リンク**: ユースケース → アセット、アセット → ユースケースの相互参照

**3. 詳細情報**
- **ゴール**: 何を改善・達成するユースケースか
- **シナリオ**: どんな状況・背景で使うか
- **期待される成果**: 所要時間、効果の目安
- **難易度**: 初心者向け / 中級者向け / 上級者向け
- **実行手順**: ステップごとにサンプルプロンプト、入力例、出力例を提示

**データ構造**:
```typescript
// ユースケース本体（拡張版）
use_cases {
  title, slug, shortDescription, description
  goal, scenarioText, expectedOutcome
  difficulty, estimatedTime
  thumbnailUrl, heroImageUrl
  isPublic, status
}

// ステップ（ステップバイステップガイド）
use_case_steps {
  stepNumber, stepTitle, bodyText
  samplePrompt, inputExample, outputSampleUrl
}

// 外部リソース
use_case_links {
  label, url, linkType (template/demo/video/doc)
}

// AIアセット紐付け（多対多）
use_case_assets {
  useCaseId × assetId
  role, isRequired, notes
}

// タグ
use_case_tags { useCaseId × tagId }
```

#### **ツール広場 × ユースケース広場の完璧なネットワーク**

**双方向リレーション**:
```
ChatGPT (Service)
  ├─ 関連アセット
  │   ├─ OpenAI (Provider)
  │   ├─ GPT-5 (Model)
  │   └─ GPT-5.1 (Model)
  └─ 使用ユースケース
      └─ 営業資料を自動生成

ユースケース: 営業資料自動生成
  ├─ 使用アセット
  │   ├─ ChatGPT (Service)
  │   ├─ GPT-5 (Model)
  │   └─ OpenAI (Provider) ← ネスト関連
  └─ 手順（3ステップ）
```

**機能連携**:
- ✅ ユースケース詳細 → 使用ツールカード → クリックでツール広場へ
- ✅ ツール詳細 → 使用ユースケースカード → クリックでユースケース広場へ
- ✅ カード右下アイコン: ネストした関連アセットも含めて表示
- 🔜 RAGによる「このツールで何ができる？」の自動提案

#### **投入済みデータ（2025年12月最新版）**

**AIアセット（24個）**:
- **Providers（5）**: OpenAI, Google, Anthropic, Meta, Microsoft
- **Models（7）**: GPT-5, GPT-5.1, Gemini 3.0 Pro, Gemini 2.0 Flash, Claude 3.7 Sonnet, Llama 3.3 70B, Sora 2
- **Services（4）**: ChatGPT, Gemini Chat, Claude.ai, Google AI Studio
- **Tools（8）**: Cursor, Perplexity AI, Notion AI, Microsoft 365 Copilot, Runway, Suno AI, Notta, Microsoft Designer
- **Tags（31）**: 用途9、職種7、技術6、ベンダー6、料金3

**サンプルユースケース（3個）**:
- ChatGPTで営業資料を自動生成（初心者向け・30分）
- Cursorでコードレビューを自動化（中級者向け・15分）
- Nottaで議事録を自動作成（初心者向け・10分）

**リレーション数**: 20+（アセット間 + ユースケース間）

### 👥 認証 & 決済
- メール/パスワード認証（JWT）
- Stripe連携によるサブスクリプション決済
- チーム管理機能
- RBAC（Owner/Member）

## 🛠️ 技術スタック

- **Framework**: [Next.js](https://nextjs.org/) 15.4.0-canary.47 (App Router, React 19)
- **AI**: 
  - **[Gemini 2.5 Flash](https://ai.google.dev/)** - TABIモードのRAGチャットボット & 個別エージェント
  - **[Gemini File Search API](https://ai.google.dev/)** - ファイルアップロードとRAG検索
  - [OpenAI Agents SDK](https://github.com/openai/agents-sdk) v0.2.1 - NAVIモードの構造化出力
  - [Vercel AI SDK](https://sdk.vercel.ai/) v4.3.19 - UI統合とストリーミング
  - [OpenAI Embeddings API](https://platform.openai.com/docs/guides/embeddings) - text-embedding-3-small (従来のRAG検索用)
- **Database**: [PostgreSQL](https://www.postgresql.org/) + [Drizzle ORM](https://orm.drizzle.team/) v0.43.1
  - 22テーブル（ai_assets, asset_relations, use_case_steps等含む）
  - 多対多リレーション設計
  - **pgvector拡張**: ベクトル検索対応（1536次元embedding）
- **Cache/Queue**: [Redis](https://redis.io/) (ioredis v5.3.2) + [BullMQ](https://bullmq.io/) v5.22.0
- **Validation**: [Zod](https://zod.dev/) v4.1.13
- **Payments**: [Stripe](https://stripe.com/) v18.1.0 (API v2025-08-27.basil)
- **UI**: 
  - [shadcn/ui](https://ui.shadcn.com/) + [Tailwind CSS](https://tailwindcss.com/) v4.1.7
  - [lucide-react](https://lucide.dev/) - ミニマルSVGアイコン
  - カスタムコンポーネント（MultiSelect等）
- **Workflow Visualization**: [ReactFlow](https://reactflow.dev/) v11.11.4
- **File Upload**: Next.js API Routes + File System
- **Language**: [TypeScript](https://www.typescriptlang.org/) v5.8.3
- **Package Manager**: pnpm v10.20.0

## 🚀 セットアップ

### 前提条件

- Node.js 18+
- pnpm 10+
- Docker（ローカルDB/Redis用）

### インストール

```bash
git clone <repository-url>
cd saas-starter
pnpm install
```

## 💻 ローカル開発

### 1. データベースの起動

```bash
docker-compose up -d
```

これにより、PostgreSQL（ポート: 54322）とRedis（ポート: 6379）が起動します。

### 2. 環境変数の設定

`.env`ファイルを作成し、以下を設定：

```bash
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:54322/postgres

# Redis
REDIS_URL=redis://localhost:6379

# OpenAI
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxx

# Stripe
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxxx

# Auth
AUTH_SECRET=<openssl rand -base64 32で生成>

# Base URL
BASE_URL=http://localhost:3000
```

### 3. データベースのセットアップ

```bash
pnpm db:setup
pnpm db:migrate
pnpm db:seed
```

**ツール広場・ユースケース広場のデータ投入**:
```bash
pnpm db:seed-tools      # AIアセット（24個）+ タグ（31個）+ リレーション
pnpm db:seed-usecases   # サンプルユースケース（3個）+ ステップ
```

デフォルトユーザー:
- Email: `test@test.com`
- Password: `admin123`

**投入されるデータ**:
- AIアセット: OpenAI, Google, ChatGPT, Gemini 3.0 Pro, GPT-5, Cursor等（24個）
- タグ: 用途、職種、技術、ベンダー、料金（31個）
- ユースケース: 営業資料生成、コードレビュー、議事録作成（3個）
- リレーション: アセット間20+、ユースケース-アセット間10+

### 4. 開発サーバーの起動

**ターミナル1: Next.js開発サーバー**
```bash
pnpm dev
```

**ターミナル2: BullMQワーカー（バックグラウンドジョブ処理）**
```bash
pnpm worker
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

> **重要**: ワークフローの非同期生成を使用するには、両方のプロセスを起動する必要があります。
> - `pnpm dev`: Webアプリケーション本体
> - `pnpm worker`: ワークフロー生成などのバックグラウンド処理

### 5. Stripe Webhookのテスト（オプション）

```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## 📁 プロジェクト構造

```
/app
  /(chat)         # チャット機能
  /(dashboard)    # ダッシュボード & 料金管理
    /tool-plaza   # AIツール広場 ⭐
      /[slug]     # アセット詳細
        /edit     # アセット編集
      /create     # 新規アセット作成
  /(navi)         # NAVI機能（ワークフロー生成）
    /use-cases    # ユースケース広場 ⭐
      /[id]       # ユースケース詳細
      /create     # 新規ユースケース作成
  /api            # APIエンドポイント
    /navi         # NAVIフロー関連API
      /auto-generate     # 一括自動生成
      /workflow-gen      # ワークフロー生成
      /pyramid-gen       # ピラミッド生成
      /usage-gen         # AI活用提案生成
      /workflow-mapping  # マッピング
      /hearing           # ヒアリング
    /conversations       # チャット管理
    /media              # メディア機能（準備中）
    /tool-plaza         # ツール広場API ⭐
      /[slug]           # GET, PUT, DELETE
      /by-type          # タイプ別アセット取得
    /use-cases          # ユースケース広場API ⭐
      /[id]             # GET, PUT, DELETE（関連アセット含む）
    /upload             # 画像アップロードAPI ⭐

/lib
  /agents         # AIエージェント実装
    chat-agent.ts                  # チャット対話（OpenAI Agents SDK）
    hearing-scenario.ts            # ヒアリングシナリオ（固定）
    workflow-generation-agent.ts   # ワークフロー生成（Agents SDK + Zod）
    pyramid-generation-agent.ts    # ピラミッド生成（Agents SDK + Zod）
    usage-generation-agent.ts      # AI活用提案（Agents SDK + Zod）
    workflow-mapping-agent.ts      # マッピングロジック
  /db             # データベース
    schema.ts     # 拡張：ai_assets, asset_relations, tags, use_case_steps等
    seed-tool-plaza.ts    # ツール広場シードデータ
    seed-use-cases.ts     # ユースケースシードデータ
  /auth           # 認証
  /payments       # 決済
  /curation       # キュレーション機能
  /tool-plaza     # ツール広場サービス層 ⭐

/components       # UIコンポーネント
  /ui/multi-select.tsx  # マルチセレクトコンポーネント ⭐
/doc              # ドキュメント
/public/uploads   # アップロード画像保存先 ⭐
```

## 🎨 デザインシステム

### デザインコンセプト
- **白黒基調**: ミニマルで洗練された印象
- **余白重視**: 読みやすさと視認性の向上
- **おもてなし精神**: 日本的な繊細さと気配り
- **直感的操作**: マニュアル不要で使える設計

### カラーシステム

**グラデーションバッジ（AIアセットタイプ）**:
- **Provider（企業）**: 濃い紫 → 薄い紫（#7C3AED → #C4B5FD）
- **Service（サービス）**: 濃い青 → 薄い青（#2563EB → #93C5FD）
- **Model（モデル）**: 濃い緑 → 薄い緑（#059669 → #86EFAC）
- **Tool（ツール）**: 濃いオレンジ → 薄いオレンジ（#EA580C → #FED7AA）
- **MCP Tool**: 濃いピンク → 薄いピンク（#DB2777 → #FBCFE8）

**モード別カラー**:
- **NAVIモード**: ポラリスブルー（#0080FF → #4DA8FF）
- **TABIモード**: オレンジ（#FF7722 → #FFB088）

### アイコンシステム

**lucide-react SVGアイコン使用**:
- 🏢 Provider → `Building2`（ビルディング）
- 🌐 Service → `Globe`（地球儀）
- 🤖 Model → `Brain`（脳・AI）
- 🛠️ Tool → `Wrench`（レンチ）
- 🔌 MCP → `Cable`（ケーブル）

**特徴**:
- ミニマルな白黒デザイン
- ブランドの統一感
- 視認性と美しさの両立

## 📚 主要なエンドポイント

### コア機能
- `/` - ランディングページ
- `/navi` - NAVIスタート画面（ヒアリング開始）
- `/navi/workflow` - ワークフロー生成画面
- `/my-flows` - 保存したワークフロー一覧
- `/chat` - 通常チャット
- `/dashboard` - ダッシュボード

### ツール広場 ⭐
- `/tool-plaza` - AIツール広場（カタログ一覧）
- `/tool-plaza/create` - 新規アセット作成
- `/tool-plaza/[slug]` - アセット詳細（関連アセット・使用ユースケース表示）
- `/tool-plaza/[slug]/edit` - アセット編集（タイプ変更、関連選択）

### ユースケース広場 ⭐
- `/use-cases` - ユースケース広場（事例一覧）
- `/use-cases/create` - 新規ユースケース作成
- `/use-cases/[id]` - ユースケース詳細（ステップ・使用ツール表示）

### その他
- `/media` - AI Media（準備中）

## 🔐 認証フロー

1. ユーザーが `/sign-up` で登録
2. JWT トークンが Cookie に保存
3. ミドルウェアが保護ルート (`/dashboard`, `/chat`, `/navi`) をチェック
4. 未認証の場合は `/sign-in` にリダイレクト

## 🤖 NAVIフロー

NAVIは以下のステップで動作します：

### 1. ヒアリング（固定シナリオ）
```
ユーザー入力（役職選択）
    ↓
役職別ヒアリングシナリオ（hearing-scenario.ts）
    ↓
固定の質問フロー（AI処理なし）
    ↓
コンテキスト収集完了
```

### 2. ワークフロー生成
```
収集したコンテキスト
    ↓
OpenAI Agents SDK + Structured Outputs (Zod)
    ↓
workflow-generation-agent.ts
    ↓
構造化されたワークフローJSON
```

### 3. ピラミッドビュー生成
```
目的・成果情報
    ↓
OpenAI Agents SDK + Structured Outputs (Zod)
    ↓
pyramid-generation-agent.ts
    ↓
MECE分解された階層構造
```

### 4. AI活用提案
```
ワークフロー + コンテキスト
    ↓
OpenAI Agents SDK + Structured Outputs (Zod)
    ↓
usage-generation-agent.ts
    ↓
各タスクへのAI活用提案
```

## 🔧 技術的な特徴

### 1. AI SDKの使い分け戦略

NAVIでは目的に応じて最適なSDKを選択しています：

| 用途 | 使用SDK | 主な機能 | モデル |
|------|---------|----------|--------|
| チャット対話 | OpenAI Agents SDK | エージェント機能、会話管理、ストリーミング | gpt-5-mini |
| ワークフロー生成 | OpenAI Agents SDK + Structured Outputs | Zodスキーマによる構造化出力 | gpt-5-mini |
| ピラミッド生成 | OpenAI Agents SDK + Structured Outputs | Zodスキーマによる構造化出力 | gpt-5-mini |
| AI活用提案 | OpenAI Agents SDK + Structured Outputs | Zodスキーマによる構造化出力 | gpt-5-mini |

**構造化出力の実装例**:

```typescript
// workflow-generation-agent.ts
const agent = new Agent({
  name: 'ワークフロー生成エージェント',
  model: 'gpt-5-mini',
  instructions: '...',
});

const result = await run(agent, {
  input: context,
  outputSchema: WorkflowSchema, // Zodスキーマ
});
```

### 2. リレーションネットワーク設計

**多対多リレーション**:
- `asset_relations`: AIアセット ↔ AIアセット
- `use_case_assets`: ユースケース ↔ AIアセット
- `asset_tags`: AIアセット ↔ タグ
- `use_case_tags`: ユースケース ↔ タグ

**ネストした関連の自動表示**:
```typescript
// ChatGPT（Service）を選択
→ 関連アセット: OpenAI（Provider）, GPT-5（Model）
→ カード右下に全てのアイコン表示（ネスト含む）
```

### 3. ファイルアップロードシステム

**実装方式**:
- Next.js API Routes + Node.js File System API
- 保存先: `/public/uploads/tool-plaza/`
- 対応形式: JPEG, PNG, GIF, WebP, SVG
- 最大サイズ: 5MB
- ファイル名: `{timestamp}_{original_name}`

### 4. マルチセレクトUI

**カスタムコンポーネント**:
- チェックボックス方式の複数選択
- バッジ表示で選択内容が視覚的
- アイコン付きオプション表示
- リアルタイムプレビュー

### Zodバージョン管理

プロジェクトは **Zod v4.1.13** を採用していますが、一部のAI SDKライブラリがZod v3を期待するため、以下の設定で互換性を確保しています：

**next.config.ts**:
```typescript
turbo: {
  resolveAlias: {
    'zod/v3': 'zod',
    'zod/v4': 'zod',
  },
}
```

**注意**: `result.error.errors` → `result.error.issues` への変更に注意

## 🚀 本番環境へのデプロイ

### GCP (Google Cloud Platform) へのデプロイ ⭐ 推奨

このプロジェクトはGCP Cloud Runへのデプロイに最適化されており、**本番環境で稼働中**です。

#### 本番環境の状態

| サービス | URL | 状態 |
|---------|-----|------|
| **Web** | https://navi-app-lc2gn2tzha-an.a.run.app | ✅ 稼働中 |
| **Worker** | (内部アクセスのみ) | ✅ 稼働中 |

#### 構成

- **Cloud Run (Web)**: Next.jsアプリ（CPU:2, Memory:2Gi, Min:1）
- **Cloud Run (Worker)**: BullMQワーカー×4種（CPU:2, Memory:2Gi, Min:1）
- **Cloud SQL**: PostgreSQL 15（db-f1-micro, 10GB, 23テーブル, 1,000+レコード）
- **Cloud Memorystore**: Redis 7.0（Basic, 1GB）
- **VPC Connector**: プライベートネットワーク接続

#### クイックデプロイ

既にインフラが構築されている環境へのデプロイ：

```bash
# Webアプリのデプロイ（約7分）
gcloud builds submit --config=cloudbuild.web.yaml --project=intelligence-navi
./scripts/deploy-cloudrun.sh

# Workerのデプロイ（約5分）
./scripts/deploy-worker.sh
```

#### 初回セットアップ

ゼロからGCP環境を構築する場合：

```bash
# 詳細手順は docs/GCP_DEPLOYMENT.md を参照
# 所要時間: 約50-60分

1. GCPプロジェクト作成
2. Artifact Registry作成
3. VPC Connector作成
4. Cloud SQL作成
5. Cloud Memorystore作成
6. IAM権限設定
7. データベースマイグレーション
8. Webデプロイ
9. Workerデプロイ
```

#### 重要な技術的注意点

1. **Cloud SQL Unix Socket接続**: `postgres-js`ライブラリは接続文字列ではなくオプションオブジェクト形式で接続（`lib/db/drizzle.ts`で対応済み）
2. **IAM権限**: Cloud RunサービスアカウントにCloud SQL Client権限が必須
3. **Workerヘルスチェック**: バックグラウンドプロセスでもHTTPサーバーが必要（`scripts/start-worker.ts`で対応済み）

詳細は以下のドキュメントを参照：
- **`docs/GCP_DEPLOYMENT.md`** - 詳細なデプロイ手順と問題解決
- **`docs/INFRASTRUCTURE.md`** - インフラ構成の全体像
- **`docs/DEPLOYMENT_GUIDE.md`** - 運用ガイド
- **`docs/HYBRID_RAG_IMPLEMENTATION.md`** - ハイブリッドRAG実装ガイド 🆕
- **`docs/AI_USAGE_PROPOSAL_WITH_RAG.md`** - AI活用法提案機能（RAG対応版） 🆕

---

### Vercel へのデプロイ（非推奨）

⚠️ **注意**: バックグラウンドワーカーが必要なため、Vercelのみではデプロイできません。
別途ワーカーサーバー（Railway/Render等）が必要です。

**推奨:** GCP Cloud Runを使用（WebとWorkerを統合管理できる）

### 必要な環境変数

- `DATABASE_URL` - Cloud SQL接続文字列
- `REDIS_URL` - Cloud Memorystore接続文字列
- `OPENAI_API_KEY` - OpenAI APIキー
- `GOOGLE_GENERATIVE_AI_API_KEY` - Google AI APIキー
- `ANTHROPIC_API_KEY` - Anthropic APIキー
- `XAI_API_KEY` - xAI APIキー
- `GROQ_API_KEY` - Groq APIキー
- `STRIPE_SECRET_KEY` - Stripe本番キー
- `STRIPE_WEBHOOK_SECRET` - Webhook署名シークレット
- `AUTH_SECRET` - JWT署名用シークレット
- `BASE_URL` - 本番ドメイン

### ビルドコマンド

```bash
pnpm build
```

## 🧪 開発ツール

```bash
# 型チェック（ビルド時に自動実行）
pnpm build

# データベーススキーマ生成
pnpm db:generate

# マイグレーション実行
pnpm db:migrate

# Drizzle Studio起動（DB GUI）
pnpm db:studio

# シードデータ投入
pnpm db:seed            # 基本データ（ユーザー、チーム）
pnpm db:seed-tools      # AIツール広場データ
pnpm db:seed-usecases   # ユースケース広場データ
```

## 🎯 主要機能の使い方

### AIツール広場
1. ツール広場にアクセス: `/tool-plaza`
2. アセットを追加: 右上の「新規追加」ボタン
3. アセットを編集: カードクリック → 詳細ページ → 「編集」ボタン
   - タイプ変更可能（Tool → Service等）
   - 関連アセットをマルチセレクトで複数選択
   - 画像をファイルアップロード
4. リレーション確認: カード右下のアイコンで関連アセットを表示

### ユースケース広場
1. ユースケース広場にアクセス: `/use-cases`
2. ユースケースを追加: 右上の「新規追加」ボタン
3. 使用ツール選択: マルチセレクトで複数のAIアセットを選択
   - 例: ChatGPT + GPT-5を選択 → OpenAIも自動表示
4. ステップ作成: 実行手順をステップバイステップで記述
5. リレーション確認: カード右下のアイコンで使用アセットを表示

### リレーションネットワーク
- アセット詳細 → 「関連するアセット」セクション
- アセット詳細 → 「このアセットを使用しているユースケース」セクション
- ユースケース詳細 → 「使用ツール・モデル」セクション
- 完璧な双方向リレーション

## 💡 実装のハイライト

### 完璧なリレーションネットワーク
```typescript
// 例: ChatGPTを選択すると...
ChatGPT (Service)
  ├─ OpenAI (Provider)        ← 自動で関連表示
  ├─ GPT-5 (Model)            ← 自動で関連表示
  └─ 営業資料生成 (UseCase)  ← 双方向リンク

// カード右下のアイコン表示
[OpenAI icon][GPT-5 icon][GPT-5.1 icon]+1
```

### ミニマルデザイン
- **SVGアイコン**: lucide-reactで統一（絵文字からの移行）
- **グラデーションバッジ**: タイプごとに美しいグラデーション
- **白黒基調**: NAVIブランドとの完璧な統一感
- **カードUI**: 重なった円形アイコンで関連を表現

### マルチセレクト機能
```typescript
// 編集画面で複数選択
関連アセット: [✓ OpenAI] [✓ GPT-5] [✓ ChatGPT]
             ↓
カード右下に全てのアイコン表示（ネスト含む）
```

### 2025年12月最新データ
- **最新モデル**: Gemini 3.0 Pro（200万トークン）、GPT-5.1、Claude 3.7
- **最新ツール**: Cursor, Perplexity AI, Microsoft 365 Copilot, Runway, Suno AI
- **実際のリレーション**: 20+のアセット間リレーション投入済み

## 🌐 AIツール広場 × ユースケース広場の詳細

### アーキテクチャ

```
┌─────────────────────────────────────────────────────────────┐
│                    リレーションネットワーク                    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Provider ──┬── Service ──┬── Model                         │
│             │             └── Tool                          │
│             └── Model ────── Tool                           │
│                              │                              │
│                              └── UseCase ──┬── Step 1       │
│                                            ├── Step 2       │
│                                            └── Step 3       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 実装済みリレーション例

**ChatGPT（Service）**:
- 関連アセット: OpenAI（Provider）, GPT-5（Model）, GPT-5.1（Model）
- 使用ユースケース: 営業資料を自動生成

**Cursor（Tool）**:
- 関連アセット: GPT-5（Model）, Claude 3.7（Model）
- 使用ユースケース: コードレビューを自動化

**ユースケース: 営業資料を自動生成**:
- 使用アセット: ChatGPT（Service）, GPT-5（Model）, OpenAI（Provider）
- ステップ: 3ステップ（顧客情報整理 → 骨子生成 → スライド作成）

### カード表示の特徴

**カード右下のアイコン表示**:
- 直接関連 + ネストした関連を含めて表示
- 最大3つのアイコン + "+N"表示
- 重なった円形デザイン（-space-x-2）
- ホバーでツール名表示

**グラデーションバッジ**:
- タイプごとに美しいグラデーション
- 白文字 + SVGアイコン
- NAVIモードと統一されたデザイン言語

## 📄 ライセンス

MIT

## 🙏 謝辞

このプロジェクトは [Next.js SaaS Starter](https://github.com/nextjs/saas-starter) をベースに開発されました。
