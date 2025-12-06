# NAVI - インフラ構成ガイド

## 📋 目次

1. [システム全体像](#システム全体像)
2. [GCP構成詳細](#gcp構成詳細)
3. [デプロイ済みサービス](#デプロイ済みサービス)
4. [デプロイ手順](#デプロイ手順)
5. [トラブルシューティング](#トラブルシューティング)
6. [運用・監視](#運用監視)

---

## システム全体像

### **現在の本番環境（GCP）**

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      Google Cloud Platform                               │
│                      Project: intelligence-navi                          │
│                      Region: asia-northeast1 (東京)                      │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────────────────────────────────────────────────┐         │
│  │  【Cloud Run: navi-app】 ✅ 稼働中                          │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  URL: https://navi-app-lc2gn2tzha-an.a.run.app             │         │
│  │  Image: asia-northeast1-docker.pkg.dev/                    │         │
│  │         intelligence-navi/navi-docker/navi-web:latest      │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  - Next.js 15.4 アプリケーション                            │         │
│  │  - Port: 3000                                              │         │
│  │  - CPU: 2, Memory: 2Gi                                     │         │
│  │  - Min instances: 1 (常時起動)                             │         │
│  │  - Max instances: 10                                       │         │
│  │  - Timeout: 300秒                                          │         │
│  └────────────────────────────────────────────────────────────┘         │
│                              ↕                                           │
│  ┌────────────────────────────────────────────────────────────┐         │
│  │  【Cloud Run: navi-worker】 ✅ 稼働中                       │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  URL: https://navi-worker-lc2gn2tzha-an.a.run.app          │         │
│  │        (内部アクセスのみ)                                   │         │
│  │  Image: asia-northeast1-docker.pkg.dev/                    │         │
│  │         intelligence-navi/navi-docker/navi-worker:latest   │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  - BullMQ Workers (4つ):                                   │         │
│  │    • WorkflowWorker (ワークフロー生成)                     │         │
│  │    • PyramidWorker (ピラミッド生成)                        │         │
│  │    • AIUsageWorker (AI活用提案)                            │         │
│  │    • MappingWorker (タスク紐付け)                          │         │
│  │  - Port: 8080 (ヘルスチェック用)                           │         │
│  │  - CPU: 2, Memory: 2Gi                                     │         │
│  │  - Min instances: 1                                        │         │
│  │  - Max instances: 5                                        │         │
│  │  - Timeout: 3600秒                                         │         │
│  └────────────────────────────────────────────────────────────┘         │
│                              ↕                                           │
│  ┌────────────────────────────────────────────────────────────┐         │
│  │  【VPC Serverless Connector: navi-connector】              │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  IP Range: 10.8.0.0/28                                     │         │
│  │  役割: Cloud Run → Cloud SQL/Redis の内部通信              │         │
│  └────────────────────────────────────────────────────────────┘         │
│                              ↕                                           │
│  ┌────────────────────────────────────────────────────────────┐         │
│  │  【Cloud SQL: navi-db】 ✅ 稼働中                           │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  Connection: intelligence-navi:asia-northeast1:navi-db     │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  - PostgreSQL 15                                           │         │
│  │  - Tier: db-f1-micro                                       │         │
│  │  - Storage: 10GB SSD                                       │         │
│  │  - Backups: 自動（毎日3:00）                               │         │
│  │  - Unix Socket: /cloudsql/...                              │         │
│  │  - Database: navi                                          │         │
│  │  - User: postgres                                          │         │
│  │  - Tables: 23テーブル（約1,000件のデータ）                 │         │
│  └────────────────────────────────────────────────────────────┘         │
│                              ↕                                           │
│  ┌────────────────────────────────────────────────────────────┐         │
│  │  【Cloud Memorystore: navi-redis】 ✅ 稼働中                │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  IP: 10.14.236.115:6379                                    │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  - Redis 7.0                                               │         │
│  │  - Tier: Basic                                             │         │
│  │  - Size: 1GB                                               │         │
│  │  - Persistence: RDB                                        │         │
│  │  - 用途: BullMQジョブキュー                                │         │
│  └────────────────────────────────────────────────────────────┘         │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────┐         │
│  │  【Artifact Registry: navi-docker】                        │         │
│  │  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │         │
│  │  Location: asia-northeast1                                 │         │
│  │  Images:                                                   │         │
│  │  - navi-web:latest (~75MB)                                 │         │
│  │  - navi-worker:latest (~45MB)                              │         │
│  └────────────────────────────────────────────────────────────┘         │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## GCP構成詳細

### **Cloud Run (Web) - navi-app**

| 項目 | 値 |
|-----|---|
| **サービス名** | navi-app |
| **リージョン** | asia-northeast1 |
| **URL** | https://navi-app-lc2gn2tzha-an.a.run.app |
| **イメージ** | asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest |
| **ポート** | 3000 |
| **CPU** | 2 |
| **メモリ** | 2Gi |
| **Min instances** | 1（常時起動） |
| **Max instances** | 10 |
| **タイムアウト** | 300秒 |
| **CPU throttling** | 無効 |
| **アクセス** | 認証不要（パブリック） |

**特記事項:**
- Cloud SQL Unix socket接続使用
- VPC Connectorでプライベートネットワークに接続
- Next.js standalone モード

### **Cloud Run (Worker) - navi-worker**

| 項目 | 値 |
|-----|---|
| **サービス名** | navi-worker |
| **リージョン** | asia-northeast1 |
| **URL** | https://navi-worker-lc2gn2tzha-an.a.run.app（非公開） |
| **イメージ** | asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-worker:latest |
| **ポート** | 8080（ヘルスチェック用HTTPサーバー） |
| **CPU** | 2 |
| **メモリ** | 2Gi |
| **Min instances** | 1 |
| **Max instances** | 5 |
| **タイムアウト** | 3600秒（1時間） |
| **CPU throttling** | 無効 |
| **アクセス** | 認証必要（内部のみ） |

**特記事項:**
- BullMQ Worker (4種類)
- ヘルスチェック用のHTTPサーバーを内蔵
- 長時間実行タスク用の高タイムアウト設定

### **Cloud SQL - navi-db**

| 項目 | 値 |
|-----|---|
| **インスタンス名** | navi-db |
| **接続名** | intelligence-navi:asia-northeast1:navi-db |
| **バージョン** | PostgreSQL 15 |
| **Tier** | db-f1-micro（開発用） |
| **ストレージ** | 10GB SSD |
| **バックアップ** | 自動（毎日3:00 JST） |
| **データベース** | navi |
| **ユーザー** | postgres |

**接続方法:**
```bash
# Cloud Run から（Unix socket）
/cloudsql/intelligence-navi:asia-northeast1:navi-db

# ローカルから（Cloud SQL Proxy経由）
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db
# → localhost:5432 で接続可能
```

### **Cloud Memorystore - navi-redis**

| 項目 | 値 |
|-----|---|
| **インスタンス名** | navi-redis |
| **バージョン** | Redis 7.0 |
| **Tier** | Basic（単一ゾーン） |
| **サイズ** | 1GB |
| **IP** | 10.14.236.115 |
| **ポート** | 6379 |

**接続文字列:**
```
redis://10.14.236.115:6379
```

---

## デプロイ済みサービス

### **サービス一覧**

```bash
$ gcloud run services list --region=asia-northeast1

NAME         URL                                          STATUS
navi-app     https://navi-app-lc2gn2tzha-an.a.run.app     ✅ True
navi-worker  https://navi-worker-lc2gn2tzha-an.a.run.app  ✅ True
```

### **現在のリビジョン**

| サービス | 最新リビジョン | デプロイ日時 | ステータス |
|---------|-------------|------------|----------|
| navi-app | navi-app-00014-5lk | 2025-12-02 | ✅ READY |
| navi-worker | navi-worker-00002-2m5 | 2025-12-02 | ✅ READY |

### **Dockerイメージ**

```bash
# Webアプリ
asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest
Size: ~75MB

# Worker
asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-worker:latest
Size: ~45MB
```

---

## デプロイ手順

### **🚀 通常のデプロイ（コード更新時）**

#### 1. Webアプリのデプロイ

```bash
cd /path/to/project

# Step 1: コードの変更をコミット
git add .
git commit -m "Update: 変更内容"

# Step 2: Dockerイメージをビルド
gcloud builds submit --config=cloudbuild.web.yaml --project=intelligence-navi

# Step 3: Cloud Runにデプロイ
./scripts/deploy-cloudrun.sh

# デプロイ完了まで約7-8分
```

#### 2. Workerのデプロイ

```bash
# Step 1: Dockerイメージをビルド＆デプロイ
./scripts/deploy-worker.sh

# デプロイ完了まで約4-5分
```

### **📦 データベーススキーマ更新時**

スキーマを変更した場合は、Cloud SQLにマイグレーションを適用します：

```bash
# Step 1: スキーマ変更を生成
pnpm db:generate

# Step 2: Cloud SQL Proxyを起動
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &

# Step 3: マイグレーション実行
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5433/navi" \
  pnpm db:migrate

# Step 4: Proxyを停止
pkill -f cloud-sql-proxy

# Step 5: アプリを再デプロイ（上記参照）
```

### **🗄️ ローカルデータをGCPに移行**

```bash
# Step 1: ローカルPostgreSQLを起動
docker-compose up -d postgres

# Step 2: Cloud SQL Proxyを起動（別ポート）
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &

# Step 3: ローカルデータをダンプ
docker exec next_saas_starter_postgres pg_dump -U postgres -d postgres \
  --data-only --column-inserts > /tmp/local_data.sql

# Step 4: Cloud SQLにインポート
PGPASSWORD=NaviDB2025Secure psql -h localhost -p 5433 -U postgres -d navi \
  -f /tmp/local_data.sql

# Step 5: クリーンアップ
pkill -f cloud-sql-proxy
rm /tmp/local_data.sql
```

---

## トラブルシューティング

### ❌ **問題1: ページが真っ白（content-length: 0）**

**症状:**
- URLを開いても空白ページ
- `curl`でコンテンツが返ってこない

**原因:**
```
ERR_INVALID_URL
input: 'postgresql://postgres:pass@/navi?host=/cloudsql/...'
```

**解決策:**

`postgres-js`ライブラリはUnix socket接続文字列を正しく解析できません。
`lib/db/drizzle.ts`でオプションオブジェクト形式に変更：

```typescript
// ❌ 動作しない
const connectionString = `postgresql://...?host=/cloudsql/...`;
const client = postgres(connectionString);

// ✅ 正しい方法
const client = postgres({
  host: '/cloudsql/intelligence-navi:asia-northeast1:navi-db',
  database: 'navi',
  user: 'postgres',
  password: 'NaviDB2025Secure',
  ssl: false,
});
```

### ❌ **問題2: Cloud SQL接続エラー（403 Forbidden）**

**症状:**
```
Error 403: NOT_AUTHORIZED
Possibly missing permission cloudsql.instances.get
```

**原因:**
Cloud RunのサービスアカウントにCloud SQL Client権限がない

**解決策:**
```bash
# サービスアカウントに権限を付与
gcloud projects add-iam-policy-binding intelligence-navi \
  --member="serviceAccount:987798087912-compute@developer.gserviceaccount.com" \
  --role="roles/cloudsql.client"

# 再デプロイして権限を適用
./scripts/deploy-cloudrun.sh
```

### ❌ **問題3: relation "users" does not exist**

**症状:**
サインアップ/サインインで500エラー

**原因:**
データベースマイグレーションが実行されていない

**解決策:**
```bash
# Cloud SQL Proxyで接続してマイグレーション
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &
sleep 5

POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5433/navi" \
  pnpm db:migrate

pkill -f cloud-sql-proxy
```

### ❌ **問題4: Worker起動失敗（ヘルスチェックタイムアウト）**

**症状:**
```
Container failed to become healthy
Startup probes timed out after 4m
```

**原因:**
WorkerはバックグラウンドプロセスなのでHTTPサーバーがなく、Cloud Runのヘルスチェックが失敗

**解決策:**

`scripts/start-worker.ts`にヘルスチェック用HTTPサーバーを追加：

```typescript
import http from 'http';
const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      workers: ['workflow-generation', 'pyramid-generation', ...],
      timestamp: new Date().toISOString()
    }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT);
```

### ⚠️ **警告: EACCES: permission denied, mkdir '/app/.next/cache'**

**症状:**
ログに権限エラーが出るが、アプリは動作する

**原因:**
Dockerイメージで`nextjs`ユーザーを使用しているが、`.next/cache`ディレクトリの書き込み権限がない

**影響:**
- 画像最適化のキャッシュが作成できない
- パフォーマンスに若干影響（機能自体は動作）

**解決策（オプション）:**

`Dockerfile.web`でキャッシュディレクトリを作成：

```dockerfile
RUN mkdir -p /app/.next/cache && \
    chown -R nextjs:nodejs /app/.next/cache
```

---

## 運用・監視

### **ログ確認**

```bash
# Webアプリのログ
gcloud logging read \
  "resource.type=cloud_run_revision AND resource.labels.service_name=navi-app" \
  --limit=50 --project=intelligence-navi

# Workerのログ
gcloud logging read \
  "resource.type=cloud_run_revision AND resource.labels.service_name=navi-worker" \
  --limit=50 --project=intelligence-navi

# エラーログのみ
gcloud logging read \
  "resource.type=cloud_run_revision AND severity>=ERROR" \
  --limit=50 --project=intelligence-navi

# リアルタイムログ
gcloud logging tail \
  "resource.type=cloud_run_revision AND resource.labels.service_name=navi-app" \
  --project=intelligence-navi
```

### **サービス状態確認**

```bash
# 全サービスの状態
gcloud run services list \
  --region=asia-northeast1 \
  --project=intelligence-navi

# 特定サービスの詳細
gcloud run services describe navi-app \
  --region=asia-northeast1 \
  --project=intelligence-navi

# 現在のリビジョン
gcloud run revisions list \
  --service=navi-app \
  --region=asia-northeast1 \
  --project=intelligence-navi \
  --limit=5
```

### **データベース確認**

```bash
# Cloud SQL Proxyで接続
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &

# データ確認
PGPASSWORD=NaviDB2025Secure psql -h localhost -p 5433 -U postgres -d navi -c "
SELECT 
  'users' as table_name, COUNT(*) as count FROM users
UNION ALL SELECT 'teams', COUNT(*) FROM teams
UNION ALL SELECT 'use_cases', COUNT(*) FROM use_cases
UNION ALL SELECT 'ai_assets', COUNT(*) FROM ai_assets
ORDER BY count DESC;
"

# Proxy停止
pkill -f cloud-sql-proxy
```

### **Redis確認**

```bash
# Redis CLIで接続（VPC内からのみ）
# ローカルから直接接続はできないため、Cloud Runのログで確認

gcloud logging read \
  "resource.labels.service_name=navi-app AND textPayload=~'Redis connected'" \
  --limit=10 --project=intelligence-navi
```

### **コスト監視**

```bash
# 月次コスト確認
gcloud billing accounts list

# プロジェクトのコスト詳細
# GCPコンソール → Billing → Reports
# https://console.cloud.google.com/billing/
```

---

## 環境変数一覧

### **必須環境変数**

| 変数名 | 用途 | サンプル値 |
|-------|------|----------|
| `PGHOST` | Cloud SQL Unixソケットパス | `/cloudsql/intelligence-navi:asia-northeast1:navi-db` |
| `PGDATABASE` | データベース名 | `navi` |
| `PGUSER` | データベースユーザー | `postgres` |
| `PGPASSWORD` | データベースパスワード | `NaviDB2025Secure` |
| `REDIS_URL` | Redis接続URL | `redis://10.14.236.115:6379` |
| `OPENAI_API_KEY` | OpenAI APIキー | `sk-proj-...` |
| `AUTH_SECRET` | JWT署名シークレット | （64文字のhex） |
| `NODE_ENV` | 環境 | `production` |

### **オプション環境変数**

| 変数名 | 用途 |
|-------|------|
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini APIキー |
| `ANTHROPIC_API_KEY` | Claude APIキー |
| `XAI_API_KEY` | Grok APIキー |
| `GROQ_API_KEY` | Groq APIキー |
| `STRIPE_SECRET_KEY` | Stripe決済キー |
| `NEXT_TELEMETRY_DISABLED` | Next.jsテレメトリ無効化 |

---

## セキュリティ

### **IAM権限**

Cloud Runのサービスアカウント（`987798087912-compute@developer.gserviceaccount.com`）に必要な権限：

- ✅ `roles/cloudsql.client` - Cloud SQL接続
- ✅ `roles/artifactregistry.writer` - Dockerイメージプッシュ
- ✅ `roles/storage.admin` - Cloud Storage（ビルド用）

```bash
# 権限確認
gcloud projects get-iam-policy intelligence-navi \
  --flatten="bindings[].members" \
  --filter="bindings.members:987798087912-compute@developer.gserviceaccount.com"
```

### **ネットワークセキュリティ**

- ✅ Cloud SQL: パブリックIPなし（プライベートIP + Unix socket のみ）
- ✅ Redis: VPC内部IPのみ
- ✅ Worker: 認証必要（`--no-allow-unauthenticated`）
- ⚠️ Web: 公開（`--allow-unauthenticated`）

### **シークレット管理**

現在は環境変数で管理していますが、本番環境では**Secret Manager**の使用を推奨：

```bash
# シークレット作成例
echo -n "NaviDB2025Secure" | \
  gcloud secrets create db-password \
  --data-file=- \
  --project=intelligence-navi

# Cloud Runでシークレット使用
gcloud run deploy navi-app \
  --update-secrets=PGPASSWORD=db-password:latest
```

---

## パフォーマンス最適化

### **現在の設定**

| 項目 | Web | Worker |
|-----|-----|--------|
| Min instances | 1 | 1 |
| Max instances | 10 | 5 |
| CPU | 2 | 2 |
| Memory | 2Gi | 2Gi |
| CPU throttling | OFF | OFF |
| Timeout | 300s | 3600s |

### **推奨設定（コスト削減）**

開発環境でコストを抑えたい場合：

```bash
# Min instances を 0 に（コールドスタート発生）
--min-instances 0

# CPUを1に
--cpu 1

# メモリを1Giに
--memory 1Gi

# CPU throttlingを有効に（リクエスト間はCPU使用しない）
--cpu-throttling
```

**コスト比較:**
- Min instances=1: 常時課金（~$20/月）
- Min instances=0: 使用時のみ課金（~$5/月）

---

## スケーリング戦略

### **水平スケーリング**

```bash
# トラフィック増加時は max-instances を増やす
gcloud run services update navi-app \
  --max-instances=50 \
  --region=asia-northeast1
```

### **垂直スケーリング**

```bash
# メモリ不足の場合
gcloud run services update navi-app \
  --memory=4Gi \
  --region=asia-northeast1

# CPU不足の場合
gcloud run services update navi-app \
  --cpu=4 \
  --region=asia-northeast1
```

### **データベーススケーリング**

```bash
# Cloud SQL tierをアップグレード
gcloud sql instances patch navi-db \
  --tier=db-n1-standard-1 \
  --project=intelligence-navi

# ストレージ拡張（自動拡張も可能）
gcloud sql instances patch navi-db \
  --storage-size=20GB \
  --project=intelligence-navi
```

---

## バックアップ・復元

### **Cloud SQLバックアップ**

```bash
# 手動バックアップ作成
gcloud sql backups create \
  --instance=navi-db \
  --project=intelligence-navi

# バックアップ一覧
gcloud sql backups list \
  --instance=navi-db \
  --project=intelligence-navi

# 復元
gcloud sql backups restore BACKUP_ID \
  --backup-instance=navi-db \
  --backup-project=intelligence-navi
```

### **Dockerイメージバックアップ**

```bash
# 特定のSHA256でタグ付け
gcloud artifacts docker tags add \
  asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest \
  asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:v1.0.0

# イメージ一覧
gcloud artifacts docker images list \
  asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web \
  --project=intelligence-navi
```

---

## コスト見積もり

### **現在の月額コスト（実測）**

| サービス | 構成 | 月額（USD） |
|---------|------|-----------|
| Cloud Run (Web) | 1 min instance, 2GB, CPU:2 | $20-30 |
| Cloud Run (Worker) | 1 min instance, 2GB, CPU:2 | $20-30 |
| Cloud SQL | db-f1-micro, 10GB | $10-15 |
| Cloud Memorystore | Basic 1GB | $25-35 |
| Artifact Registry | ストレージ | $1-3 |
| VPC Connector | 使用時間 | $5-10 |
| **合計** | | **$81-123/月** |

**コスト削減tips:**
- Min instances = 0 に設定: 約50%削減
- Cloud SQL を一時停止: 開発時のみ
- Redis Tierを下げる: 使用量次第

---

## デプロイチェックリスト

### **初回デプロイ前**

- [ ] GCPプロジェクト作成
- [ ] 課金アカウント有効化
- [ ] gcloud CLI設定完了
- [ ] 必要なAPIの有効化
- [ ] VPC Connector作成
- [ ] Cloud SQL作成
- [ ] Cloud Memorystore作成
- [ ] Artifact Registry作成

### **コード更新時のデプロイ**

- [ ] ローカルでテスト実行
- [ ] コードをコミット
- [ ] Dockerイメージビルド
- [ ] Cloud Runデプロイ
- [ ] ログ確認
- [ ] 動作確認（ブラウザ）
- [ ] エラーがないか確認

### **スキーマ変更時**

- [ ] `pnpm db:generate`でマイグレーション生成
- [ ] Cloud SQL Proxy起動
- [ ] マイグレーション実行
- [ ] テーブル作成確認
- [ ] アプリ再デプロイ
- [ ] 動作確認

---

## 連絡先・リソース

### **GCPコンソール**

- プロジェクト: https://console.cloud.google.com/home/dashboard?project=intelligence-navi
- Cloud Run: https://console.cloud.google.com/run?project=intelligence-navi
- Cloud SQL: https://console.cloud.google.com/sql/instances?project=intelligence-navi
- Redis: https://console.cloud.google.com/memorystore/redis/instances?project=intelligence-navi
- Logs: https://console.cloud.google.com/logs?project=intelligence-navi

### **デプロイ済みURL**

- 本番環境: https://navi-app-lc2gn2tzha-an.a.run.app
- Worker: https://navi-worker-lc2gn2tzha-an.a.run.app（内部のみ）

### **開発環境**

- ローカル: http://localhost:3000
- PostgreSQL: localhost:54322
- Redis: localhost:6379

---

## よくある質問

### **Q: Webだけデプロイしてもワークフロー生成は動きますか？**

A: いいえ。ワークフロー生成などの非同期処理には**Workerが必須**です。現在は両方デプロイ済みなので動作します。

### **Q: ローカルとGCPでデータベースは別ですか？**

A: はい。
- **ローカル**: `localhost:54322` (Docker)
- **GCP**: Cloud SQL（Unix socket経由）

両方を同期させたい場合は、手動でデータ移行が必要です。

### **Q: 環境変数を変更したら再ビルドが必要ですか？**

A: いいえ。Cloud Runの環境変数のみ変更する場合：

```bash
# 環境変数だけ更新（高速）
./scripts/deploy-cloudrun.sh
# → 既存イメージをそのまま使用
```

コードを変更した場合は再ビルドが必要：

```bash
# コード変更時（時間かかる）
gcloud builds submit --config=cloudbuild.web.yaml
./scripts/deploy-cloudrun.sh
```

### **Q: デプロイに失敗した場合はどうすればいいですか？**

A: 前のリビジョンにロールバック：

```bash
# リビジョン一覧を確認
gcloud run revisions list --service=navi-app --region=asia-northeast1

# 前のリビジョンにトラフィックを戻す
gcloud run services update-traffic navi-app \
  --to-revisions=navi-app-00013-6d4=100 \
  --region=asia-northeast1
```

---

## 更新履歴

- **2025-12-02**: 
  - Webアプリデプロイ完了
  - Workerデプロイ完了
  - データベース接続問題解決（postgres-jsオプションオブジェクト）
  - Cloud SQL Client権限追加
  - データベースマイグレーション完了
  - ローカルデータ移行完了（1,000+件）
  - 全機能動作確認完了 ✅

