# NAVI - 現在の状態（引き継ぎ用）

## 🎯 現在の状況

**日時:** 2025年12月3日  
**状態:** ハイブリッドRAG実装完了、ローカル検証完了  
**最新:** AI活用法提案がユースケース広場・AIツール広場を自動検索して引用

---

## ✅ 完了したこと

### **1. 非同期処理システムの実装**

全ての重い処理をバックグラウンド化：
- ✅ ワークフロー生成（30秒）
- ✅ ピラミッド生成（20〜40秒）
- ✅ AI活用提案（15〜30秒）🆕 **RAG対応**
- ✅ タスク紐付け（5〜10秒）

**技術スタック:**
- BullMQ（ジョブキュー）
- Redis（キューストレージ）
- 4つのワーカープロセス

### **1-2. ハイブリッドRAG実装（AI活用提案）** 🆕 2025年12月3日完了

**目的:** AI活用提案の精度向上と、ユースケース広場・AIツール広場の情報活用

**実装内容:**
- ✅ pgvector拡張をPostgreSQLに追加
- ✅ use_cases, ai_assets テーブルに embedding カラム追加
- ✅ OpenAI Embeddings API統合（text-embedding-3-small）
- ✅ ハイブリッド検索ツール実装:
  - `search_use_cases`: セマンティック（70%）+ キーワード（30%）
  - `search_ai_tools`: セマンティック（70%）+ キーワード（30%）
- ✅ OpenAI Agents SDKのFunction Calling統合
- ✅ 引用情報付き提案生成（ユースケースID、ツールID、アイコンURL）
- ✅ バッチスクリプト（既存データのEmbedding生成）
- ✅ 自動Embedding生成（新規データ作成時）

**技術スタック:**
- pgvector（PostgreSQL拡張）
- OpenAI Embeddings API
- IVFFlat + GIN インデックス
- Drizzle ORM（vector型対応）

**検証結果（ローカル）:**
- ユースケース: 3/3 Embedding生成完了
- AIツール: 24/24 Embedding生成完了
- 検索精度: 関連度スコア 0.14〜0.85
- コスト: 1提案あたり $0.0015

**ドキュメント:**
- `docs/HYBRID_RAG_IMPLEMENTATION.md` - 技術詳細
- `docs/AI_USAGE_PROPOSAL_WITH_RAG.md` - 機能仕様

### **2. GCPインフラ構築**

```
✅ GCPプロジェクト: intelligence-navi
✅ Cloud SQL (PostgreSQL): navi-db
✅ Cloud Memorystore (Redis): navi-redis  
✅ VPC Connector: navi-connector
✅ Artifact Registry: navi-docker
```

### **3. Webアプリデプロイ**

```
✅ Dockerイメージビルド
✅ Artifact Registryへプッシュ
✅ Cloud Runへデプロイ
✅ 環境変数設定
✅ データベースマイグレーション
```

---

## ⏳ 未完了・対応中

### **1. 画面が真っ白な問題** 🔴 最優先

**URL:** https://navi-app-987798087912.asia-northeast1.run.app  
**症状:** アクセスすると真っ白な画面

**調査項目:**
- Cloud Runのログ確認
- 環境変数の検証
- Next.jsの起動確認

### **2. Workerコンテナのデプロイ** ⏳

現在、Webアプリのみデプロイされており、Workerはデプロイされていません。

**影響:**
- バックグラウンド処理が動作しない
- ワークフロー生成が「generating」のまま完了しない

**対応:**
```bash
# Workerイメージをビルド
gcloud builds submit --config=cloudbuild.worker.yaml

# Cloud Runへデプロイ
gcloud run deploy navi-worker \
  --image asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-worker:latest \
  ...
```

---

## 🔧 技術的な問題と解決

### **問題1: ビルド時のRedis接続エラー**

**原因:** ワーカーがファイルインポート時に初期化されていた

**解決:** 遅延初期化パターンを適用

```typescript
// Before
export const workflowWorker = new Worker(...); // インポート時に実行

// After
export function getWorkflowWorker() {
  return new Worker(...); // 呼び出し時に実行
}
```

### **問題2: ビルド時のStripe初期化エラー**

**原因:** Stripeクライアントがファイルインポート時に初期化

**解決:** Proxyパターンで遅延初期化

```typescript
function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error(...);
  return new Stripe(...);
}

export const stripe = new Proxy({} as Stripe, {
  get(target, prop) {
    return getStripe()[prop];
  }
});
```

### **問題3: gcr.io → Artifact Registry**

**原因:** Container Registry (gcr.io) は2025年5月廃止予定

**解決:** Artifact Registryに移行

```
# Before
gcr.io/intelligence-navi/navi-app:latest

# After
asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest
```

---

## 📊 データベーススキーマ変更

### **追加されたフィールド（非同期処理用）**

`saved_workflows`テーブル:
- `status`: ワークフロー生成状態
- `pyramid_status`: ピラミッド生成状態
- `ai_suggestions_status`: AI提案生成状態
- `mapping_status`: タスク紐付け状態
- `is_unread`: 未読フラグ
- `context`: ヒアリング結果
- `ai_suggestions_data`: AI提案データ
- `mapping_data`: マッピングデータ

---

## 📝 重要なスクリプト

| スクリプト | 用途 | コマンド |
|-----------|------|---------|
| `deploy-cloudrun.sh` | Cloud Runへデプロイ | `./scripts/deploy-cloudrun.sh` |
| `start-worker.ts` | ワーカー起動（ローカル） | `pnpm worker` |
| `cloud-sql-proxy` | DB接続（ローカル→GCP） | `./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db` |

---

## 🚨 注意事項

### **ローカル開発時**

```bash
# 必須: 2つのプロセスを起動
Terminal 1: pnpm dev      # Webサーバー
Terminal 2: pnpm worker   # ワーカー

# Docker（PostgreSQL + Redis）も必要
docker-compose up -d
```

### **本番環境**

```bash
# Web: Cloud Run（デプロイ済み）
# Worker: Cloud Run（未デプロイ）
# DB: Cloud SQL（稼働中）
# Redis: Cloud Memorystore（稼働中）
```

---

## 📞 次のエンジニアへ

### **現状:**
- Webアプリはデプロイされている
- ただし、画面が真っ白（調査中）
- Workerはまだデプロイされていない

### **次にやること:**
1. 画面が真っ白な原因を特定して修正
2. Workerコンテナをデプロイ
3. エンドツーエンドテスト

### **参考ドキュメント:**
- `docs/ASYNC_ARCHITECTURE.md`: 非同期処理の詳細
- `docs/GCP_DEPLOYMENT.md`: デプロイ詳細手順
- `README.md`: プロジェクト全体概要

---

## 📧 質問・サポート

不明点があれば、以下を確認してください：
- Cloud Runログ
- データベース接続テスト
- 環境変数の確認

幸運を祈ります！🚀

