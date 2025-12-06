# SPACE NAVI Migration Guide

このガイドでは、NAVIからSPACE NAVIへの移行手順を説明します。

## 前提条件

- Docker Desktop がインストールされている
- pnpm がインストールされている
- PostgreSQL と Redis が起動している

## 移行手順

### 1. 依存パッケージのインストール

```bash
cd /Users/andouryuuhei/Desktop/agent/space-navi
pnpm install
```

新しく追加されたパッケージ:
- `@google/generative-ai`: Gemini API SDK

### 2. 環境変数の設定

`.env`ファイルに以下を追加:

```bash
# Gemini API（必須）
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash-exp

# 既存の環境変数はそのまま
DATABASE_URL=postgresql://postgres:postgres@localhost:54322/postgres
REDIS_URL=redis://localhost:6379
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxx
# ... 他の環境変数
```

### 3. データベースの起動

```bash
docker-compose up -d
```

PostgreSQL（ポート: 54322）とRedis（ポート: 6379）が起動します。

### 4. データベースマイグレーション

新しいテーブル（file_stores, store_files, store_agents, store_added_items）を作成:

```bash
pnpm db:migrate
```

### 5. 宇宙業界向けシードデータの投入

```bash
# メディアソース（RSS）
npx tsx lib/db/seed-space-media.ts

# ツールカタログ
npx tsx lib/db/seed-space-tools.ts

# ユースケース
npx tsx lib/db/seed-space-usecases.ts
```

### 6. アップロードディレクトリの作成

```bash
mkdir -p public/uploads/tabi
```

### 7. 開発サーバーの起動

**ターミナル1: Next.js開発サーバー**
```bash
pnpm dev
```

**ターミナル2: BullMQワーカー**
```bash
pnpm worker
```

ブラウザで http://localhost:3000 を開きます。

## 新機能の確認

### TABIモード（ナレッジベース）

1. サイドバーから「TABIモード」を選択
2. 「新しいナレッジを作成」ボタンをクリック
3. 左サイドバーからPDFや文書ファイルをアップロード
4. 中央のチャットエリアでファイル内容について質問
5. 右サイドバーのエージェントカードで各種生成機能を実行

### NAVIモード（従来通り）

1. サイドバーから「NAVIモード」を選択
2. 役職を選択（宇宙業界向けに更新済み）
3. ヒアリングに回答してワークフロー生成

### 宇宙業界コンテンツ

- **メディア広場**: 宇宙業界ニュース（NASA、SpaceNews等）
- **ツールカタログ**: CAD、シミュレーション、データ分析ツール
- **ユースケース広場**: 論文データベース構築、ミッション計画書生成など

## トラブルシューティング

### データベース接続エラー

```
ECONNREFUSED ::1:54322
```

→ Docker Composeでデータベースを起動してください:
```bash
docker-compose up -d
```

### Gemini API エラー

```
GOOGLE_GENERATIVE_AI_API_KEY is not set
```

→ .envファイルにGemini APIキーを設定してください

### ファイルアップロードエラー

→ public/uploads/tabiディレクトリが存在することを確認してください

## 変更内容のまとめ

### データベース
- 新規テーブル: file_stores, store_files, store_agents, store_added_items

### API
- `/api/tabi/stores`: Fileストア管理
- `/api/tabi/stores/[id]/files`: ファイル管理
- `/api/tabi/stores/[id]/chat`: RAGチャット
- `/api/tabi/stores/[id]/agents/[agentType]`: 個別エージェント実行
- `/api/tabi/add-knowledge`: ナレッジ追加

### UI
- `/chat`: Fileストアカード一覧（MyFlows形式）
- `/chat/[id]`: NotebookLM風3カラムレイアウト
  - 左: ファイルアップロード
  - 中央: RAGチャット
  - 右: 個別エージェント

### 既存機能の調整
- プロダクト名: NAVI → SPACE NAVI
- ヒアリング役職: 宇宙業界向けに変更
- エージェント指示: 宇宙業界特化
- シードデータ: 全て宇宙業界向けに変更

