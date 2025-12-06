# NAVI - デプロイガイド（GCP Cloud Run）

## 📋 目次

1. [システム構成](#システム構成)
2. [デプロイ済み環境](#デプロイ済み環境)
3. [アーキテクチャ](#アーキテクチャ)
4. [環境変数](#環境変数)
5. [デプロイ手順](#デプロイ手順)
6. [トラブルシューティング](#トラブルシューティング)

---

## システム構成

### **本番環境（GCP）**

| サービス | 名前 | 役割 | 状態 |
|---------|------|------|------|
| **Cloud Run (Web)** | `navi-app` | Next.jsアプリケーション | ✅ 稼働中 |
| **Cloud Run (Worker)** | `navi-worker` | BullMQワーカー（非同期処理） | ✅ 稼働中 |
| **Cloud SQL** | `navi-db` | PostgreSQL 15 | ✅ 稼働中 |
| **Cloud Memorystore** | `navi-redis` | Redis 7.0 | ✅ 稼働中 |
| **VPC Connector** | `navi-connector` | ネットワーク接続 | ✅ 作成済み |
| **Artifact Registry** | `navi-docker` | Dockerイメージ保存 | ✅ 作成済み |

### **接続情報**

```bash
# GCPプロジェクト
PROJECT_ID=intelligence-navi
REGION=asia-northeast1

# Cloud SQL
CONNECTION_NAME=intelligence-navi:asia-northeast1:navi-db
DB_NAME=navi
DB_USER=postgres
DB_PASSWORD=NaviDB2025Secure

# Redis
REDIS_IP=10.14.236.115
REDIS_PORT=6379

# Cloud Run URL
WEB_URL=https://navi-app-lc2gn2tzha-an.a.run.app
WORKER_URL=https://navi-worker-lc2gn2tzha-an.a.run.app（内部のみ）
```

### **デプロイ状況（2025-12-02更新）**

| リビジョン | デプロイ日時 | ステータス | 備考 |
|-----------|------------|----------|------|
| navi-app-00014-5lk | 2025-12-02 16:36 | ✅ READY | 最新・安定稼働中 |
| navi-worker-00002-2m5 | 2025-12-02 16:27 | ✅ READY | 全Worker稼働中 |

---

## アーキテクチャ

### **現在の構成（全て稼働中）**

```
┌─────────────────────────────────────────────────────────────┐
│                    Google Cloud Platform                     │
│                    Project: intelligence-navi                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  【Cloud Run: navi-app】✅ 稼働中                          │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Next.js Web アプリ                                  │    │
│  │ URL: https://navi-app-lc2gn2tzha-an.a.run.app       │    │
│  │ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │    │
│  │ - Image: .../navi-web:latest (~75MB)                │    │
│  │ - Port: 3000                                        │    │
│  │ - CPU: 2, Memory: 2Gi                               │    │
│  │ - Min: 1, Max: 10                                   │    │
│  │ - ユーザーリクエスト処理                            │    │
│  │ - ジョブをキューに追加                              │    │
│  └─────────────────────────────────────────────────────┘    │
│                           ↕ Redis (BullMQ)                  │
│  【Cloud Run: navi-worker】✅ 稼働中                       │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ BullMQ Workers (4種類)                              │    │
│  │ URL: https://navi-worker-lc2gn2tzha-an.a.run.app    │    │
│  │      (内部アクセスのみ)                             │    │
│  │ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │    │
│  │ - Image: .../navi-worker:latest (~45MB)             │    │
│  │ - Port: 8080 (ヘルスチェック)                       │    │
│  │ - CPU: 2, Memory: 2Gi                               │    │
│  │ - Min: 1, Max: 5                                    │    │
│  │ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │    │
│  │ Workers:                                            │    │
│  │ • WorkflowWorker (ワークフロー生成)                │    │
│  │ • PyramidWorker (ピラミッド生成)                   │    │
│  │ • AIUsageWorker (AI活用提案)                       │    │
│  │ • MappingWorker (タスク紐付け)                     │    │
│  └─────────────────────────────────────────────────────┘    │
│                           ↕                                 │
│  【VPC Connector: navi-connector】                          │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ IP Range: 10.8.0.0/28                               │    │
│  │ 役割: Cloud Run → Cloud SQL/Redis接続               │    │
│  └─────────────────────────────────────────────────────┘    │
│                           ↕                                 │
│  【Cloud SQL: navi-db】✅ 稼働中                           │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ PostgreSQL 15 (db-f1-micro)                         │    │
│  │ Connection: intelligence-navi:asia-northeast1:..    │    │
│  │ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │    │
│  │ - Database: navi                                    │    │
│  │ - Tables: 23テーブル                                │    │
│  │ - Data: 1,000+ レコード                             │    │
│  │ - Backups: 毎日3:00自動                             │    │
│  │ - Unix Socket接続使用                               │    │
│  └─────────────────────────────────────────────────────┘    │
│                           ↕                                 │
│  【Cloud Memorystore: navi-redis】✅ 稼働中                │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Redis 7.0 (Basic 1GB)                               │    │
│  │ IP: 10.14.236.115:6379                              │    │
│  │ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │    │
│  │ - BullMQジョブキュー                                │    │
│  │ - 4つのキュー稼働中                                 │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 環境変数

### **Cloud Runに設定済みの環境変数**

```bash
# データベース
DATABASE_URL=postgresql://postgres:NaviDB2025Secure@/navi?host=/cloudsql/intelligence-navi:asia-northeast1:navi-db
POSTGRES_URL=postgresql://postgres:NaviDB2025Secure@/navi?host=/cloudsql/intelligence-navi:asia-northeast1:navi-db

# Redis
REDIS_URL=redis://10.14.236.115:6379

# AI APIキー
OPENAI_API_KEY=sk-proj-xxxxx
GOOGLE_GENERATIVE_AI_API_KEY=AIzaSyxxxxx
ANTHROPIC_API_KEY=sk-ant-xxxxx
XAI_API_KEY=xai-xxxxx
GROQ_API_KEY=gsk_xxxxx

# 認証
AUTH_SECRET=da19e84de451d319e8548a2c55c7c8d6557986bc0623b32de88c22e7af444e86

# Stripe
STRIPE_SECRET_KEY=sk_live_xxxxx

# その他
NODE_ENV=production
NEXT_TELEMETRY_DISABLED=1
```

---

## デプロイ手順

### **前提条件**

- gcloud CLI インストール済み
- Dockerインストール済み
- GCPプロジェクト作成済み
- 課金アカウント有効化済み

### **1. 初回セットアップ（完了済み）**

```bash
# プロジェクト設定
gcloud config set project intelligence-navi

# API有効化
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  sqladmin.googleapis.com \
  redis.googleapis.com \
  vpcaccess.googleapis.com \
  artifactregistry.googleapis.com

# インフラ作成
gcloud compute networks vpc-access connectors create navi-connector \
  --region=asia-northeast1 \
  --range=10.8.0.0/28

gcloud sql instances create navi-db \
  --database-version=POSTGRES_15 \
  --tier=db-f1-micro \
  --region=asia-northeast1 \
  --root-password="NaviDB2025Secure"

gcloud redis instances create navi-redis \
  --size=1 \
  --region=asia-northeast1 \
  --tier=basic \
  --redis-version=redis_7_0

gcloud artifacts repositories create navi-docker \
  --repository-format=docker \
  --location=asia-northeast1
```

### **2. Webアプリのデプロイ**

```bash
# ステップ1: Dockerイメージをビルド（約5-7分）
gcloud builds submit --config=cloudbuild.web.yaml --project=intelligence-navi

# ステップ2: Cloud Runへデプロイ（約1-2分）
./scripts/deploy-cloudrun.sh

# デプロイ確認
gcloud run services describe navi-app \
  --region=asia-northeast1 \
  --project=intelligence-navi \
  --format="value(status.url,status.conditions[0].status)"
```

### **3. Workerのデプロイ**

```bash
# ワンコマンドでビルド＆デプロイ（約4-5分）
./scripts/deploy-worker.sh

# Worker動作確認
gcloud logging read \
  "resource.labels.service_name=navi-worker AND textPayload=~'All workers are running'" \
  --limit=5 \
  --project=intelligence-navi

# 期待される出力:
# ✅ All workers are running
# - WorkflowWorker (workflow-generation)
# - PyramidWorker (pyramid-generation)
# - AIUsageWorker (ai-usage-generation)
# - MappingWorker (workflow-mapping)
```

### **4. データベースマイグレーション**

⚠️ **重要:** ローカルPostgreSQLを停止してからCloud SQL Proxyを使用

```bash
# ステップ1: ローカルPostgreSQLを停止（ポート競合回避）
docker-compose down postgres

# ステップ2: Cloud SQL Proxyを起動
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db &
sleep 5

# ステップ3: マイグレーション実行
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:migrate

# ステップ4: シードデータ投入
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:seed

POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:seed-tools

POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:seed-usecases

# ステップ5: テーブル確認
PGPASSWORD=NaviDB2025Secure psql -h localhost -p 5432 -U postgres -d navi -c "\dt"

# ステップ6: Proxy停止
pkill -f cloud-sql-proxy
```

### **5. ローカルデータの移行（オプション）**

ローカルで開発したデータをGCPに移行する場合：

```bash
# ステップ1: ローカルPostgreSQLを起動
docker-compose up -d postgres
sleep 3

# ステップ2: Cloud SQL Proxyを別ポートで起動
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &
sleep 5

# ステップ3: ローカルデータをダンプ
docker exec next_saas_starter_postgres pg_dump \
  -U postgres -d postgres \
  --data-only \
  --column-inserts > /tmp/local_data.sql

echo "ダンプ完了: $(wc -l < /tmp/local_data.sql) 行"

# ステップ4: GCPにインポート
PGPASSWORD=NaviDB2025Secure psql \
  -h localhost -p 5433 \
  -U postgres -d navi \
  -f /tmp/local_data.sql

# ステップ5: データ確認
PGPASSWORD=NaviDB2025Secure psql -h localhost -p 5433 -U postgres -d navi -c "
SELECT 'users' as table, COUNT(*) FROM users
UNION ALL SELECT 'ai_assets', COUNT(*) FROM ai_assets
UNION ALL SELECT 'use_cases', COUNT(*) FROM use_cases;
"

# ステップ6: クリーンアップ
pkill -f cloud-sql-proxy
rm /tmp/local_data.sql
```

---

## ファイル構成

### **デプロイ関連ファイル**

```
project-root/
├── Dockerfile.web                 # Webアプリ用Dockerfile
├── Dockerfile.worker              # Worker用Dockerfile
├── cloudbuild.web.yaml            # Webビルド設定
├── cloudbuild.worker.yaml         # Workerビルド設定
├── scripts/
│   ├── deploy-cloudrun.sh         # Cloud Runデプロイスクリプト
│   ├── deploy-gcp.sh              # 統合デプロイスクリプト（未使用）
│   ├── migrate-gcp.sh             # マイグレーションスクリプト（未使用）
│   └── start-worker.ts            # ワーカー起動スクリプト
└── docs/
    ├── GCP_DEPLOYMENT.md          # GCPデプロイ詳細手順
    ├── ASYNC_ARCHITECTURE.md      # 非同期処理アーキテクチャ
    └── DEPLOYMENT_GUIDE.md        # このファイル
```

---

## 重要な技術的変更

### **1. 遅延初期化パターン**

ビルド時のエラーを回避するため、以下を遅延初期化に変更：

```typescript
// lib/payments/stripe.ts
function getStripe() {
  // 実行時に初期化
  return new Stripe(...);
}

// lib/queue/*-worker.ts
export function getWorkflowWorker() {
  // 実行時に初期化
  return new Worker(...);
}
```

### **2. Artifact Registry使用**

gcr.io（廃止予定）ではなく、Artifact Registryを使用：

```
asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest
```

### **3. 非同期処理システム**

全ての重い処理（ワークフロー生成、ピラミッド生成、AI提案、紐付け）をBullMQでバックグラウンド化。

---

## トラブルシューティング

### 🚨 **問題1: ページが真っ白（ERR_INVALID_URL）**

**症状:**
- ページにアクセスしても空白
- `content-length: 0`

**ログ:**
```
ERR_INVALID_URL
input: 'postgresql://postgres:pass@/navi?host=/cloudsql/...'
```

**原因:**
`postgres-js`ライブラリがUnix socket接続文字列を解析できない

**解決策:**

`lib/db/drizzle.ts`をオプションオブジェクト形式に変更：

```typescript
// ❌ 動作しない
connectionString = `postgresql://...?host=/cloudsql/...`;
client = postgres(connectionString);

// ✅ 正しい
client = postgres({
  host: process.env.PGHOST,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: false,
});
```

**再デプロイ:**
```bash
git add lib/db/drizzle.ts
git commit -m "Fix: Cloud SQL connection"
gcloud builds submit --config=cloudbuild.web.yaml --project=intelligence-navi
./scripts/deploy-cloudrun.sh
```

### 🚨 **問題2: 403 Forbidden（Cloud SQL接続エラー）**

**症状:**
```
Error 403: NOT_AUTHORIZED
Missing permission cloudsql.instances.get
```

**原因:**
サービスアカウントにCloud SQL Client権限がない

**解決策:**
```bash
gcloud projects add-iam-policy-binding intelligence-navi \
  --member="serviceAccount:987798087912-compute@developer.gserviceaccount.com" \
  --role="roles/cloudsql.client"

# 再デプロイして権限を適用
./scripts/deploy-cloudrun.sh
```

### 🚨 **問題3: relation "users" does not exist**

**症状:**
サインアップ時に500エラー

**原因:**
データベースマイグレーションが未実行

**解決策:**
```bash
# Cloud SQL Proxyで接続
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &
sleep 5

# マイグレーション実行
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5433/navi" \
  pnpm db:migrate

# テーブル確認
PGPASSWORD=NaviDB2025Secure psql -h localhost -p 5433 -U postgres -d navi -c "\dt"

pkill -f cloud-sql-proxy
```

### 🚨 **問題4: Workerヘルスチェックタイムアウト**

**症状:**
```
Container failed to become healthy
Startup probes timed out after 4m
Default STARTUP TCP probe failed on port 8080
```

**原因:**
WorkerはバックグラウンドプロセスなのでHTTPサーバーがない

**解決策:**

`scripts/start-worker.ts`にヘルスチェックHTTPサーバーを追加（既に修正済み）：

```typescript
import http from 'http';
const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'healthy', ... }));
  }
});
server.listen(PORT);
```

デプロイ時に`--port 8080`を指定。

### ⚠️ **問題5: ローカルとリモートのDB混同**

**症状:**
マイグレーションがローカルDBに実行されてしまう

**原因:**
- Cloud SQL Proxyのポート競合（5432が既に使用中）
- ローカルPostgreSQLが起動している

**解決策:**
```bash
# 方法1: ローカルを停止
docker-compose down postgres

# 方法2: 別ポートを使用
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5433/navi" \
  pnpm db:migrate
```

---

## コスト見積もり

### **月額料金（実際）**

| サービス | 構成 | 月額 |
|---------|------|------|
| Cloud Run (Web) | 1 min instance, 2GB | $15〜25 |
| Cloud Run (Worker) | 1 min instance, 1GB | $10〜15 |
| Cloud SQL | db-f1-micro | $10〜15 |
| Cloud Memorystore | Basic 1GB | $25〜35 |
| Artifact Registry | ストレージ | $1〜5 |
| **合計** | | **$61〜95/月** |

---

## 次のステップ

### **完了済み：**

1. ✅ Webアプリデプロイ完了
2. ✅ データベース接続問題解決（postgres-js修正）
3. ✅ Cloud SQL Client権限追加
4. ✅ データベースマイグレーション完了
5. ✅ Workerデプロイ完了
6. ✅ ローカルデータ移行完了（1,000+件）
7. ✅ サインアップ・ログイン動作確認
8. ✅ 全機能稼働確認

### **今後の改善案：**

1. カスタムドメイン設定
2. CDN（Cloud CDN）有効化
3. Secret Manager移行
4. CI/CD（GitHub Actions）セットアップ
5. モニタリングダッシュボード作成
6. バックアップ自動化
7. ステージング環境構築

### **運用について：**

- **ログ確認:** `gcloud logging read ...`
- **コスト確認:** Cloud Billing
- **パフォーマンス:** Cloud Monitoring
- **再デプロイ:** `./scripts/deploy-cloudrun.sh`（Web）、`./scripts/deploy-worker.sh`（Worker）
- **ロールバック:** `gcloud run services update-traffic ...`
- **スケーリング:** `gcloud run services update ...`

---

## クイックリファレンス

### **よく使うコマンド**

```bash
# サービス一覧
gcloud run services list --region=asia-northeast1 --project=intelligence-navi

# ログ確認（リアルタイム）
gcloud logging tail "resource.labels.service_name=navi-app" --project=intelligence-navi

# 環境変数確認
gcloud run services describe navi-app --region=asia-northeast1 --project=intelligence-navi

# Webデプロイ
gcloud builds submit --config=cloudbuild.web.yaml --project=intelligence-navi
./scripts/deploy-cloudrun.sh

# Workerデプロイ
./scripts/deploy-worker.sh

# マイグレーション
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5433/navi" pnpm db:migrate
pkill -f cloud-sql-proxy
```

---

## 連絡先・サポート

### **GCPリソース**

- プロジェクト: `intelligence-navi`
- リージョン: `asia-northeast1` (東京)
- GCPコンソール: https://console.cloud.google.com/home/dashboard?project=intelligence-navi

### **デプロイ済みURL**

- **本番Web**: https://navi-app-lc2gn2tzha-an.a.run.app
- **Worker**: https://navi-worker-lc2gn2tzha-an.a.run.app（内部のみ）

### **関連ドキュメント**

- `docs/INFRASTRUCTURE.md` - インフラ全体の詳細構成
- `docs/GCP_DEPLOYMENT.md` - 詳細なデプロイ手順
- `docs/ASYNC_ARCHITECTURE.md` - 非同期処理アーキテクチャ
- `README.md` - プロジェクト概要

---

## 更新履歴

### **2025-12-02**
- ✅ 初回インフラ構築完了
- ✅ Webアプリデプロイ完了
- ✅ Workerデプロイ完了
- ✅ データベース接続問題解決
  - `postgres-js`ライブラリのUnix socket対応
  - Cloud SQL Client権限追加
- ✅ データベースマイグレーション完了（23テーブル）
- ✅ ローカルデータ移行完了（1,000+レコード）
- ✅ 全機能動作確認完了
- ✅ ドキュメント更新完了

**デプロイ実績:**
- Webリビジョン: navi-app-00014-5lk（安定稼働中）
- Workerリビジョン: navi-worker-00002-2m5（全Worker稼働中）
- データ: users(3), teams(3), ai_assets(24), use_cases(8), curated_contents(832)など

