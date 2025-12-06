# SPACE NAVI クイックスタートガイド

## 🚀 はじめに

SPACE NAVIは宇宙業界特化のAI活用支援プラットフォームです。

### 主な変更点（NAVIから）
- **プロダクト名**: NAVI → SPACE NAVI
- **TABIモード**: 会話履歴ベース → Fileストア（ナレッジカード）ベース
- **AI統合**: Gemini 2.5 Flash + File Search API を使用
- **コンテンツ**: 全て宇宙業界向けに特化

## ⚡ セットアップ（5分）

### 1. 環境変数の設定

`.env`ファイルを作成し、以下を設定:

```bash
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:54322/postgres

# Redis  
REDIS_URL=redis://localhost:6379

# OpenAI (NAVIモード用)
OPENAI_API_KEY=sk-proj-xxxxx

# Gemini (TABIモード用) ⭐ 重要！
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash-exp

# Auth
AUTH_SECRET=use_openssl_rand_base64_32
BASE_URL=http://localhost:3000
```

**Gemini APIキーの取得方法**:
1. https://aistudio.google.com/apikey にアクセス
2. 「Create API Key」をクリック
3. 生成されたキーを`.env`に設定

### 2. データベース起動

```bash
docker-compose up -d
```

### 3. マイグレーション & シードデータ投入

```bash
# マイグレーション実行
pnpm db:migrate

# 基本データ（ユーザー、チーム）
pnpm db:seed

# 宇宙業界向けデータ
npx tsx lib/db/seed-space-media.ts
npx tsx lib/db/seed-space-tools.ts  
npx tsx lib/db/seed-space-usecases.ts
```

### 4. 開発サーバー起動

```bash
# ターミナル1
pnpm dev

# ターミナル2（別ターミナル）
pnpm worker
```

### 5. アクセス

http://localhost:3000

デフォルトユーザー:
- Email: `test@test.com`
- Password: `admin123`

## 🎯 主要機能の使い方

### TABIモード（ナレッジベース）

1. **サイドバー**から「TABIモード」をクリック
2. **新しいナレッジを作成**ボタンをクリック
3. **左サイドバー**からファイルをアップロード（PDF、DOCX等）
4. **中央のチャット**でファイル内容について質問
5. **右サイドバー**のエージェントで:
   - スライド生成
   - インフォグラフィック生成
   - クイズ生成
   - 要約生成
   - レポート生成

### NAVIモード（ワークフロー生成）

1. **サイドバー**から「NAVIモード」をクリック
2. **役職を選択**（衛星設計エンジニア、研究者など）
3. **ヒアリング**に回答
4. **ワークフロー**が自動生成される
5. **AI活用提案**を確認

### 宇宙ツールカタログ

1. **AI広場** → **ツール広場**を選択
2. CAD、シミュレーション、データ分析ツールを閲覧
3. **NAVIに追加**ボタンでツール情報をナレッジベースに追加可能

## 🔧 トラブルシューティング

### Q: TABIモードでチャットできない

A: ファイルをアップロードしましたか？Gemini File Search APIはアップロードされたファイルを基に回答します。

### Q: ファイルアップロードが失敗する

A: 
- ファイルサイズは50MB以下ですか？
- `public/uploads/tabi`ディレクトリは存在しますか？
- Gemini APIキーは正しく設定されていますか？

### Q: データベース接続エラー

A: `docker-compose up -d`でPostgreSQLとRedisを起動してください。

## 📚 主なファイル

### 新規作成ファイル
- `lib/gemini/file-store-client.ts` - Gemini File API クライアント
- `lib/gemini/rag-chat-agent.ts` - RAGチャットエージェント
- `lib/gemini/document-agents.ts` - 個別エージェント
- `app/api/tabi/stores/**` - Fileストア管理API
- `components/tabi/**` - TABIモードUIコンポーネント
- `lib/db/seed-space-*.ts` - 宇宙業界向けシードデータ

### 変更ファイル
- `lib/db/schema.ts` - 4つの新規テーブル追加
- `components/unified-sidebar.tsx` - プロダクト名変更
- `app/(navi)/navi/page.tsx` - ヒアリング役職を宇宙業界向けに
- `lib/agents/chat-agent.ts` - エージェント指示を宇宙業界特化に
- `README.md` - 全体的に宇宙業界向けに更新
- `package.json` - @google/generative-ai 追加

## 🎉 完成！

これで SPACE NAVI が使用可能になりました。

宇宙業界の設計図、論文、技術文書をアップロードして、AIの力を活用してください！

