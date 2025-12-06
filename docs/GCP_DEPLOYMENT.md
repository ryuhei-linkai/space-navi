# GCP デプロイ手順書（実践版）

このガイドは、実際のデプロイ経験と発生した問題・解決策を含んでいます。

## 📋 前提条件

- Google Cloud アカウント
- gcloud CLI インストール済み
- 課金が有効化されている
- Dockerインストール済み
- プロジェクト: `intelligence-navi`（作成済み）

---

## ⚡ クイックスタート（既存環境へのデプロイ）

既にインフラが構築されている場合：

```bash
# 1. Webアプリのデプロイ
gcloud builds submit --config=cloudbuild.web.yaml --project=intelligence-navi
./scripts/deploy-cloudrun.sh

# 2. Workerのデプロイ
./scripts/deploy-worker.sh

# 完了！ 約10-15分
```

---

## Phase 1: GCPプロジェクトのセットアップ（5分）

### **1-1. 既存プロジェクトを使用（本番環境）**

```bash
# ログイン
gcloud auth login

# プロジェクトを選択
gcloud config set project intelligence-navi

# 必要なAPIを有効化
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable sqladmin.googleapis.com
gcloud services enable redis.googleapis.com
gcloud services enable vpcaccess.googleapis.com
gcloud services enable artifactregistry.googleapis.com
```

### **1-2. 新規プロジェクト作成（別環境の場合）**

```bash
# プロジェクト作成
gcloud projects create navi-app-staging --name="NAVI Staging"

# プロジェクトを選択
gcloud config set project navi-app-staging

# APIを有効化（上記と同じ）
```

---

## Phase 2: Artifact Registry作成（2分）

Dockerイメージを保存するレジストリを作成：

```bash
# Artifact Registry作成
gcloud artifacts repositories create navi-docker \
  --repository-format=docker \
  --location=asia-northeast1 \
  --description="NAVI Docker images" \
  --project=intelligence-navi

# 認証設定
gcloud auth configure-docker asia-northeast1-docker.pkg.dev
```

**イメージパス:**
```
asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest
asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-worker:latest
```

---

## Phase 3: ネットワーク設定（5分）

Cloud SQLとMemorystoreは内部IPで通信するため、VPCコネクタが必要です。

```bash
# VPCコネクタ作成
gcloud compute networks vpc-access connectors create navi-connector \
  --region=asia-northeast1 \
  --range=10.8.0.0/28 \
  --project=intelligence-navi

# 作成確認
gcloud compute networks vpc-access connectors describe navi-connector \
  --region=asia-northeast1 \
  --project=intelligence-navi
```

**出力例:**
```
state: READY
ipCidrRange: 10.8.0.0/28
```

---

## Phase 4: Cloud SQL（PostgreSQL）のセットアップ（10分）

```bash
# 1. インスタンス作成
gcloud sql instances create navi-db \
  --database-version=POSTGRES_15 \
  --tier=db-f1-micro \
  --region=asia-northeast1 \
  --root-password="NaviDB2025Secure" \
  --backup \
  --backup-start-time=03:00 \
  --project=intelligence-navi

# 2. データベース作成
gcloud sql databases create navi \
  --instance=navi-db \
  --project=intelligence-navi

# 3. 接続情報を確認
gcloud sql instances describe navi-db \
  --format="value(connectionName)" \
  --project=intelligence-navi
# 出力: intelligence-navi:asia-northeast1:navi-db
```

**重要な接続設定:**

Cloud Runからは**Unixソケット接続**を使用：
```bash
# Cloud Run環境変数
PGHOST=/cloudsql/intelligence-navi:asia-northeast1:navi-db
PGDATABASE=navi
PGUSER=postgres
PGPASSWORD=NaviDB2025Secure
```

⚠️ **注意:** `postgres-js`ライブラリを使用する場合、接続文字列ではなく**オプションオブジェクト**として渡す必要があります（詳細は後述）。

---

## Phase 5: Cloud Memorystore（Redis）のセットアップ（10分）

```bash
# Redisインスタンス作成
gcloud redis instances create navi-redis \
  --size=1 \
  --region=asia-northeast1 \
  --tier=basic \
  --redis-version=redis_7_0 \
  --project=intelligence-navi

# 接続情報を確認
gcloud redis instances describe navi-redis \
  --region=asia-northeast1 \
  --project=intelligence-navi \
  --format="value(host,port)"
# 出力例: 10.14.236.115 6379
```

**接続文字列:**
```
REDIS_URL=redis://10.14.236.115:6379
```

⚠️ **Redis設定の注意:**

BullMQを使用する場合、eviction policyを確認：
```bash
# Redisに接続して確認
redis-cli -h 10.14.236.115 CONFIG GET maxmemory-policy
# 推奨: noeviction
```

---

## Phase 6: IAM権限の設定

Cloud RunサービスアカウントにCloud SQL接続権限を付与：

```bash
# サービスアカウント確認
gcloud run services describe navi-app \
  --region=asia-northeast1 \
  --project=intelligence-navi \
  --format="value(spec.template.spec.serviceAccountName)" 2>/dev/null \
  || echo "987798087912-compute@developer.gserviceaccount.com"

# Cloud SQL Client権限を付与
gcloud projects add-iam-policy-binding intelligence-navi \
  --member="serviceAccount:987798087912-compute@developer.gserviceaccount.com" \
  --role="roles/cloudsql.client"

# 権限確認
gcloud projects get-iam-policy intelligence-navi \
  --flatten="bindings[].members" \
  --filter="bindings.members:987798087912-compute@developer.gserviceaccount.com" \
  --format="table(bindings.role)"
```

⚠️ **重要:** この権限がないと`403 Forbidden`エラーでCloud SQLに接続できません。

---

## Phase 7: データベースマイグレーション

### **重要な前提知識**

`postgres-js`ライブラリでCloud SQL Unix socket接続を使用する場合、**接続文字列ではなくオプションオブジェクト**を使う必要があります。

```typescript
// ❌ これは動作しない
const connectionString = `postgresql://user:pass@/db?host=/cloudsql/...`;
const client = postgres(connectionString); // ERR_INVALID_URL

// ✅ 正しい方法
const client = postgres({
  host: '/cloudsql/intelligence-navi:asia-northeast1:navi-db',
  database: 'navi',
  user: 'postgres',
  password: 'NaviDB2025Secure',
  ssl: false,
});
```

このプロジェクトでは既に修正済み（`lib/db/drizzle.ts`）。

### **マイグレーション手順**

```bash
# 1. Cloud SQL Proxyダウンロード（初回のみ）
curl -o cloud-sql-proxy \
  https://storage.googleapis.com/cloud-sql-connectors/cloud-sql-proxy/v2.8.0/cloud-sql-proxy.darwin.amd64
chmod +x cloud-sql-proxy

# 2. ローカルPostgreSQLを停止（ポート競合回避）
docker-compose down postgres
# または
brew services stop postgresql@16

# 3. Cloud SQL Proxyを起動（バックグラウンド）
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db &
sleep 5

# 4. マイグレーション実行
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:migrate

# 5. シードデータ投入
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:seed

POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:seed-tools

POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:seed-usecases

# 6. テーブル作成を確認
PGPASSWORD=NaviDB2025Secure psql -h localhost -p 5432 -U postgres -d navi -c "\dt"

# 7. Cloud SQL Proxyを停止
pkill -f cloud-sql-proxy
```

---

## Phase 8: Webアプリのデプロイ

### **8-1. Dockerイメージをビルド**

```bash
# Cloud Buildでイメージをビルド＆プッシュ
gcloud builds submit \
  --config=cloudbuild.web.yaml \
  --project=intelligence-navi

# 約5-7分で完了
# イメージ: asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest
```

### **8-2. Cloud Runにデプロイ**

デプロイスクリプトを使用：

```bash
./scripts/deploy-cloudrun.sh
```

または手動で：

```bash
gcloud run deploy navi-app \
  --image asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest \
  --platform managed \
  --region asia-northeast1 \
  --allow-unauthenticated \
  --port 3000 \
  --min-instances 1 \
  --max-instances 10 \
  --cpu 2 \
  --memory 2Gi \
  --timeout 300 \
  --no-cpu-throttling \
  --add-cloudsql-instances intelligence-navi:asia-northeast1:navi-db \
  --vpc-connector navi-connector \
  --set-env-vars "\
PGHOST=/cloudsql/intelligence-navi:asia-northeast1:navi-db,\
PGDATABASE=navi,\
PGUSER=postgres,\
PGPASSWORD=NaviDB2025Secure,\
REDIS_URL=redis://10.14.236.115:6379,\
OPENAI_API_KEY=your-key,\
GOOGLE_GENERATIVE_AI_API_KEY=your-key,\
ANTHROPIC_API_KEY=your-key,\
XAI_API_KEY=your-key,\
GROQ_API_KEY=your-key,\
AUTH_SECRET=your-secret,\
STRIPE_SECRET_KEY=your-key,\
NODE_ENV=production,\
NEXT_TELEMETRY_DISABLED=1" \
  --project=intelligence-navi
```

### **8-3. デプロイ確認**

```bash
# URLを取得
gcloud run services describe navi-app \
  --region=asia-northeast1 \
  --project=intelligence-navi \
  --format="value(status.url)"

# ログ確認（エラーがないか）
gcloud logging read \
  "resource.type=cloud_run_revision AND resource.labels.service_name=navi-app" \
  --limit=20 \
  --project=intelligence-navi

# ブラウザでアクセス
open https://navi-app-lc2gn2tzha-an.a.run.app
```

---

## Phase 9: Workerのデプロイ

バックグラウンド処理（ワークフロー生成など）に必須です。

### **9-1. Dockerイメージをビルド＆デプロイ**

```bash
# ワンコマンドでビルド＆デプロイ
./scripts/deploy-worker.sh
```

または手動で：

```bash
# 1. イメージビルド
gcloud builds submit \
  --config=cloudbuild.worker.yaml \
  --project=intelligence-navi

# 2. Cloud Runにデプロイ
gcloud run deploy navi-worker \
  --image asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-worker:latest \
  --platform managed \
  --region asia-northeast1 \
  --no-allow-unauthenticated \
  --port 8080 \
  --min-instances 1 \
  --max-instances 5 \
  --cpu 2 \
  --memory 2Gi \
  --timeout 3600 \
  --no-cpu-throttling \
  --add-cloudsql-instances intelligence-navi:asia-northeast1:navi-db \
  --vpc-connector navi-connector \
  --set-env-vars "\
PGHOST=/cloudsql/intelligence-navi:asia-northeast1:navi-db,\
PGDATABASE=navi,\
PGUSER=postgres,\
PGPASSWORD=NaviDB2025Secure,\
REDIS_URL=redis://10.14.236.115:6379,\
OPENAI_API_KEY=your-key,\
GOOGLE_GENERATIVE_AI_API_KEY=your-key,\
ANTHROPIC_API_KEY=your-key,\
XAI_API_KEY=your-key,\
GROQ_API_KEY=your-key,\
NODE_ENV=production" \
  --project=intelligence-navi
```

### **9-2. Worker動作確認**

```bash
# Workerログを確認
gcloud logging read \
  "resource.type=cloud_run_revision AND resource.labels.service_name=navi-worker" \
  --limit=20 \
  --project=intelligence-navi

# 期待される出力:
# ✅ All workers are running
# - WorkflowWorker (workflow-generation)
# - PyramidWorker (pyramid-generation)
# - AIUsageWorker (ai-usage-generation)
# - MappingWorker (workflow-mapping)
# 🏥 Health check server listening on port 8080
```

---

## Phase 10: 動作確認

### **10-1. サインアップテスト**

```bash
# ブラウザで確認
open https://navi-app-lc2gn2tzha-an.a.run.app/sign-up

# 新規アカウント作成
# → /start にリダイレクトされればOK
```

### **10-2. ワークフロー生成テスト**

```bash
# 1. NAVIモードに移動
# 2. ヒアリング完了
# 3. ワークフロー生成開始
# 4. ジョブがRedisキューに追加される
# 5. Workerがバックグラウンドで処理
# 6. 完了通知

# Workerログで処理確認
gcloud logging tail \
  "resource.labels.service_name=navi-worker AND textPayload=~'WorkflowWorker'" \
  --project=intelligence-navi
```

---

## トラブルシューティング（実践的解決策）

### 🚨 **問題1: ページが真っ白（最重要）**

**症状:**
- URLにアクセスしても空白ページ
- `curl`で`content-length: 0`

**ログ:**
```
ERR_INVALID_URL
input: 'postgresql://postgres:pass@/navi?host=/cloudsql/...'
```

**根本原因:**
`postgres-js`ライブラリがCloud SQL Unix socket接続文字列を解析できない

**解決策:**

`lib/db/drizzle.ts`を以下のように修正：

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import dotenv from 'dotenv';

dotenv.config();

let client: ReturnType<typeof postgres>;

if (process.env.PGHOST && process.env.PGHOST.startsWith('/cloudsql/')) {
  // ✅ Cloud SQL Unix socket接続 - オプションオブジェクト形式
  client = postgres({
    host: process.env.PGHOST,
    database: process.env.PGDATABASE || 'navi',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD,
    ssl: false,
  });
} else if (process.env.POSTGRES_URL) {
  // 通常のURL形式
  client = postgres(process.env.POSTGRES_URL);
} else if (process.env.DATABASE_URL) {
  client = postgres(process.env.DATABASE_URL);
} else {
  throw new Error('Database connection environment variables are not set');
}

export { client };
export const db = drizzle(client, { schema });
```

同様に`drizzle.config.ts`も修正：

```typescript
import type { Config } from 'drizzle-kit';

export default {
  schema: './lib/db/schema.ts',
  out: './lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: process.env.PGHOST && process.env.PGHOST.startsWith('/cloudsql/')
    ? {
        host: process.env.PGHOST,
        database: process.env.PGDATABASE || 'navi',
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD,
        ssl: false,
      }
    : {
        url: process.env.POSTGRES_URL!,
      },
} satisfies Config;
```

**修正後に再ビルド＆デプロイ:**
```bash
git add lib/db/drizzle.ts drizzle.config.ts
git commit -m "Fix: Cloud SQL Unix socket connection"
gcloud builds submit --config=cloudbuild.web.yaml --project=intelligence-navi
./scripts/deploy-cloudrun.sh
```

---

### 🚨 **問題2: Cloud SQL接続エラー（403 Forbidden）**

**症状:**
```
Error 403: NOT_AUTHORIZED
Possibly missing permission cloudsql.instances.get on resource instances/navi-db
```

**原因:**
Cloud RunサービスアカウントにCloud SQL Client権限がない

**解決策:**
```bash
# 権限付与
gcloud projects add-iam-policy-binding intelligence-navi \
  --member="serviceAccount:987798087912-compute@developer.gserviceaccount.com" \
  --role="roles/cloudsql.client"

# 再デプロイして権限を反映
./scripts/deploy-cloudrun.sh
```

---

### 🚨 **問題3: relation "users" does not exist**

**症状:**
サインアップ・サインイン時に500エラー

**ログ:**
```
PostgresError: relation "users" does not exist
```

**原因:**
データベースマイグレーションが実行されていない

**解決策:**
```bash
# 1. Cloud SQL Proxyで接続
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &
sleep 5

# 2. マイグレーション実行
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5433/navi" \
  pnpm db:migrate

# 3. テーブル確認
PGPASSWORD=NaviDB2025Secure psql -h localhost -p 5433 -U postgres -d navi -c "\dt"

# 4. Proxy停止
pkill -f cloud-sql-proxy

# 5. アプリ再起動（キャッシュクリア）
./scripts/deploy-cloudrun.sh
```

---

### 🚨 **問題4: Worker起動失敗（ヘルスチェックタイムアウト）**

**症状:**
```
Container failed to become healthy
Startup probes timed out after 4m
Default STARTUP TCP probe failed on port 8080
```

**原因:**
WorkerはバックグラウンドプロセスでHTTPサーバーがないため、Cloud Runのヘルスチェックが失敗

**解決策:**

`scripts/start-worker.ts`にヘルスチェック用HTTPサーバーを追加：

```typescript
// 既存のWorker起動コード...

// ヘルスチェックサーバーを追加
import http from 'http';
const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      workers: ['workflow-generation', 'pyramid-generation', 'ai-usage-generation', 'workflow-mapping'],
      timestamp: new Date().toISOString()
    }));
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`🏥 Health check server listening on port ${PORT}`);
});
```

デプロイスクリプトで`--port 8080`を指定：

```bash
gcloud run deploy navi-worker \
  --port 8080 \
  ...
```

---

### ⚠️ **警告: ローカルとリモートのDBを間違える**

**症状:**
マイグレーション実行時にローカルDB（localhost:54322）に接続してしまう

**原因:**
- Cloud SQL Proxyのポート競合（5432が使用中）
- 環境変数が曖昧

**解決策:**

```bash
# 1. ローカルPostgreSQLを停止
docker-compose down postgres

# 2. Cloud SQL Proxyを起動（ポート5432が空いている）
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db &

# 3. 明示的にlocalhost:5432を指定
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:migrate
```

**または別ポートを使用:**
```bash
# Cloud SQL Proxyを別ポートで起動
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &

# 別ポートで接続
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5433/navi" \
  pnpm db:migrate
```

---

### 🔍 **デバッグ方法**

#### **ログから原因を特定**

```bash
# 1. 最近のエラーログ
gcloud logging read \
  "resource.labels.service_name=navi-app AND severity>=ERROR AND timestamp>=\"$(date -u -v-10M +%Y-%m-%dT%H:%M:%SZ)\"" \
  --limit=30 \
  --project=intelligence-navi

# 2. 特定のキーワードで検索
gcloud logging read \
  "resource.labels.service_name=navi-app AND textPayload=~'ERR_INVALID_URL'" \
  --limit=10 \
  --project=intelligence-navi

# 3. リアルタイムログ
gcloud logging tail \
  "resource.labels.service_name=navi-app" \
  --project=intelligence-navi
```

#### **環境変数の確認**

```bash
# Cloud Runに設定された環境変数を確認
gcloud run services describe navi-app \
  --region=asia-northeast1 \
  --project=intelligence-navi \
  --format="value(spec.template.spec.containers[0].env)"
```

#### **Dockerイメージの中身を確認**

```bash
# イメージをpull
docker pull asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest

# ファイルが含まれているか確認
docker run --rm --entrypoint sh \
  asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest \
  -c "ls -la /app/ && cat /app/server.js | head -20"
```

---

## コスト最適化

### **現在の構成（実測）**

| サービス | 構成 | 月額（USD） |
|---------|------|-----------|
| Cloud Run (Web) | min=1, CPU:2, 2Gi | $20-30 |
| Cloud Run (Worker) | min=1, CPU:2, 2Gi | $20-30 |
| Cloud SQL | db-f1-micro, 10GB | $10-15 |
| Cloud Memorystore | Basic 1GB | $25-35 |
| Artifact Registry | ~120MB | $1-3 |
| VPC Connector | 使用時間 | $5-10 |
| **合計** | | **$81-123/月** |

### **コスト削減案（開発環境）**

```bash
# Min instancesを0に（コールドスタート許容）
--min-instances 0
# → 約50%削減（$40-60/月）

# CPUを1に
--cpu 1
# → 約20%削減

# Workerを停止（使わない時）
gcloud run services update navi-worker \
  --min-instances=0 \
  --region=asia-northeast1
```

### **パフォーマンス重視（本番環境）**

```bash
# Cloud SQLをアップグレード
gcloud sql instances patch navi-db \
  --tier=db-n1-standard-1 \
  --project=intelligence-navi
# → $50/月

# Redisをアップグレード
# Standard tier（高可用性）
# → $100/月

合計: $180-220/月
```

---

## 継続的デプロイ（CI/CD）

### **GitHub Actions設定例**

`.github/workflows/deploy-production.yml`:

```yaml
name: Deploy to GCP Production

on:
  push:
    branches:
      - main

jobs:
  deploy-web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - id: auth
        uses: google-github-actions/auth@v2
        with:
          credentials_json: ${{ secrets.GCP_SA_KEY }}
      
      - name: Set up Cloud SDK
        uses: google-github-actions/setup-gcloud@v2
      
      - name: Build Web Image
        run: |
          gcloud builds submit \
            --config=cloudbuild.web.yaml \
            --project=intelligence-navi
      
      - name: Deploy to Cloud Run
        run: |
          gcloud run deploy navi-app \
            --image asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web:latest \
            --region asia-northeast1 \
            --project=intelligence-navi
  
  deploy-worker:
    runs-on: ubuntu-latest
    needs: deploy-web
    steps:
      - uses: actions/checkout@v4
      
      - id: auth
        uses: google-github-actions/auth@v2
        with:
          credentials_json: ${{ secrets.GCP_SA_KEY }}
      
      - name: Set up Cloud SDK
        uses: google-github-actions/setup-gcloud@v2
      
      - name: Build Worker Image
        run: |
          gcloud builds submit \
            --config=cloudbuild.worker.yaml \
            --project=intelligence-navi
      
      - name: Deploy Worker
        run: |
          gcloud run deploy navi-worker \
            --image asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-worker:latest \
            --region asia-northeast1 \
            --project=intelligence-navi
```

### **必要なGitHub Secrets**

```bash
# GCP_SA_KEY: サービスアカウントのJSONキー
gcloud iam service-accounts create github-actions \
  --project=intelligence-navi

gcloud iam service-accounts keys create github-sa-key.json \
  --iam-account=github-actions@intelligence-navi.iam.gserviceaccount.com

# 必要な権限を付与
gcloud projects add-iam-policy-binding intelligence-navi \
  --member="serviceAccount:github-actions@intelligence-navi.iam.gserviceaccount.com" \
  --role="roles/run.admin"

gcloud projects add-iam-policy-binding intelligence-navi \
  --member="serviceAccount:github-actions@intelligence-navi.iam.gserviceaccount.com" \
  --role="roles/cloudbuild.builds.builder"

# github-sa-key.json の内容をGitHub Secretsに登録
```

---

## ロールバック手順

### **前のリビジョンに戻す**

```bash
# 1. リビジョン一覧を確認
gcloud run revisions list \
  --service=navi-app \
  --region=asia-northeast1 \
  --project=intelligence-navi \
  --limit=5

# 2. 安定していたリビジョンにトラフィックを移動
gcloud run services update-traffic navi-app \
  --to-revisions=navi-app-00013-6d4=100 \
  --region=asia-northeast1 \
  --project=intelligence-navi
```

### **特定のイメージに戻す**

```bash
# イメージ一覧を確認
gcloud artifacts docker images list \
  asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web \
  --project=intelligence-navi

# 特定のSHA256でデプロイ
gcloud run deploy navi-app \
  --image asia-northeast1-docker.pkg.dev/intelligence-navi/navi-docker/navi-web@sha256:... \
  --region=asia-northeast1 \
  --project=intelligence-navi
```

---

## データ管理

### **ローカル→GCPへのデータ移行**

```bash
# 1. ローカルPostgreSQLを起動
docker-compose up -d postgres
sleep 3

# 2. Cloud SQL Proxyを起動（別ポート）
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &
sleep 5

# 3. ローカルデータをダンプ
docker exec next_saas_starter_postgres pg_dump \
  -U postgres -d postgres \
  --data-only \
  --column-inserts > /tmp/local_data.sql

# 4. GCPにインポート
PGPASSWORD=NaviDB2025Secure psql \
  -h localhost -p 5433 \
  -U postgres -d navi \
  -f /tmp/local_data.sql

# 5. クリーンアップ
pkill -f cloud-sql-proxy
rm /tmp/local_data.sql
```

### **GCP→ローカルへのデータ取得**

```bash
# 1. Cloud SQL Proxyを起動
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &

# 2. GCPからダンプ
PGPASSWORD=NaviDB2025Secure pg_dump \
  -h localhost -p 5433 \
  -U postgres -d navi \
  --data-only \
  --column-inserts > /tmp/gcp_data.sql

# 3. ローカルにインポート
PGPASSWORD=postgres psql \
  -h localhost -p 54322 \
  -U postgres -d postgres \
  -f /tmp/gcp_data.sql

# 4. クリーンアップ
pkill -f cloud-sql-proxy
```

---

## 監視・アラート設定

### **Cloud Monitoringアラート**

```bash
# アップタイム監視
gcloud monitoring uptime-check-configs create \
  --display-name="NAVI Web Health Check" \
  --http-check-path="/" \
  --http-check-resource-type=url \
  --http-check-url="https://navi-app-lc2gn2tzha-an.a.run.app" \
  --project=intelligence-navi

# アラートポリシー作成（GCPコンソールから推奨）
```

### **推奨アラート項目**

- Cloud Run: レスポンスタイム > 1秒
- Cloud Run: エラーレート > 5%
- Cloud SQL: CPU使用率 > 80%
- Cloud SQL: ストレージ使用率 > 80%
- Redis: メモリ使用率 > 80%

---

## まとめ

### **デプロイ所要時間**

| フェーズ | 所要時間 | 状態 |
|---------|---------|------|
| 1. プロジェクトセットアップ | 5分 | ✅ 完了 |
| 2. Artifact Registry | 2分 | ✅ 完了 |
| 3. VPC Connector | 5分 | ✅ 完了 |
| 4. Cloud SQL | 10分 | ✅ 完了 |
| 5. Cloud Memorystore | 10分 | ✅ 完了 |
| 6. IAM権限設定 | 2分 | ✅ 完了 |
| 7. データベースマイグレーション | 5分 | ✅ 完了 |
| 8. Webデプロイ | 7分 | ✅ 完了 |
| 9. Workerデプロイ | 5分 | ✅ 完了 |
| 10. 動作確認 | 3分 | ✅ 完了 |
| **合計** | **約54分** | **✅ 全て完了** |

### **重要な学び**

1. **postgres-jsライブラリの制限**: Unix socket接続は文字列ではなくオプションオブジェクトで
2. **IAM権限が必須**: Cloud SQL Client権限を忘れずに
3. **Workerにヘルスチェック必須**: バックグラウンドプロセスでもHTTPサーバーが必要
4. **ローカルとリモートの混同に注意**: ポート競合に注意
5. **マイグレーションはデプロイ前に**: テーブルがないとアプリが起動しない

### **次回のデプロイ（コード更新時）**

```bash
# 1. コミット
git add .
git commit -m "Update: 機能追加"

# 2. Webビルド＆デプロイ
gcloud builds submit --config=cloudbuild.web.yaml --project=intelligence-navi
./scripts/deploy-cloudrun.sh

# 3. Workerビルド＆デプロイ（Workerコード変更時のみ）
./scripts/deploy-worker.sh

# 完了！ 約7-10分
```

---

## 参考リンク

- [Cloud Run ドキュメント](https://cloud.google.com/run/docs)
- [Cloud SQL for PostgreSQL](https://cloud.google.com/sql/docs/postgres)
- [Cloud Memorystore for Redis](https://cloud.google.com/memorystore/docs/redis)
- [postgres-js ドキュメント](https://github.com/porsager/postgres)
- [BullMQ ドキュメント](https://docs.bullmq.io/)

---

## サポート

問題が発生した場合：

1. **ログを確認**: `gcloud logging read ...`
2. **このドキュメントのトラブルシューティングを参照**
3. **GCPコンソールで状態確認**: https://console.cloud.google.com/
4. **docs/INFRASTRUCTURE.md**: インフラ全体の構成を確認

