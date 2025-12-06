# 🚀 NAVI - クイックスタートデプロイガイド

エンジニア向けの簡潔なデプロイ手順です。

---

## 📦 既存環境へのデプロイ（7分）

インフラが既に構築されている場合：

```bash
cd /path/to/saas-starter

# 1. コミット
git add .
git commit -m "Update: 変更内容"

# 2. Webデプロイ（約7分）
gcloud builds submit --config=cloudbuild.web.yaml --project=intelligence-navi
./scripts/deploy-cloudrun.sh

# 3. Workerデプロイ（Workerコード変更時のみ、約5分）
./scripts/deploy-worker.sh

# 完了！
open https://navi-app-lc2gn2tzha-an.a.run.app
```

---

## 🗄️ データベースマイグレーション

スキーマを変更した場合：

```bash
# 1. マイグレーション生成
pnpm db:generate

# 2. ローカルPostgreSQL停止（ポート競合回避）
docker-compose down postgres

# 3. Cloud SQL Proxyで接続
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db &
sleep 5

# 4. マイグレーション実行
POSTGRES_URL="postgresql://postgres:NaviDB2025Secure@localhost:5432/navi" \
  pnpm db:migrate

# 5. 確認
PGPASSWORD=NaviDB2025Secure psql -h localhost -p 5432 -U postgres -d navi -c "\dt"

# 6. Proxy停止
pkill -f cloud-sql-proxy

# 7. アプリ再デプロイ
./scripts/deploy-cloudrun.sh
```

---

## 📊 ローカルデータをGCPに移行

```bash
# 1. ローカルPostgreSQL起動
docker-compose up -d postgres
sleep 3

# 2. Cloud SQL Proxy起動（別ポート）
./cloud-sql-proxy intelligence-navi:asia-northeast1:navi-db --port 5433 &
sleep 5

# 3. ダンプ
docker exec next_saas_starter_postgres pg_dump \
  -U postgres -d postgres --data-only --column-inserts > /tmp/data.sql

# 4. インポート
PGPASSWORD=NaviDB2025Secure psql \
  -h localhost -p 5433 -U postgres -d navi -f /tmp/data.sql

# 5. クリーンアップ
pkill -f cloud-sql-proxy
rm /tmp/data.sql
```

---

## 🔍 動作確認

```bash
# サービス状態
gcloud run services list --region=asia-northeast1 --project=intelligence-navi

# Webログ
gcloud logging read \
  "resource.labels.service_name=navi-app" \
  --limit=20 --project=intelligence-navi

# Workerログ
gcloud logging read \
  "resource.labels.service_name=navi-worker AND textPayload=~'workers are running'" \
  --limit=5 --project=intelligence-navi

# エラーチェック
gcloud logging read \
  "severity>=ERROR AND timestamp>=\"$(date -u -v-5M +%Y-%m-%dT%H:%M:%SZ)\"" \
  --limit=10 --project=intelligence-navi
```

---

## ⚡ ロールバック（緊急時）

```bash
# リビジョン確認
gcloud run revisions list --service=navi-app --region=asia-northeast1 --project=intelligence-navi --limit=5

# 前のリビジョンに戻す
gcloud run services update-traffic navi-app \
  --to-revisions=navi-app-00013-6d4=100 \
  --region=asia-northeast1 \
  --project=intelligence-navi
```

---

## 🐛 よくあるエラーと解決策

### エラー1: ERR_INVALID_URL

**症状:** ページが真っ白

**解決:** `lib/db/drizzle.ts`が修正済みか確認。再ビルド＆デプロイ。

### エラー2: 403 Forbidden (Cloud SQL)

**症状:** Cloud SQL接続エラー

**解決:**
```bash
gcloud projects add-iam-policy-binding intelligence-navi \
  --member="serviceAccount:987798087912-compute@developer.gserviceaccount.com" \
  --role="roles/cloudsql.client"
./scripts/deploy-cloudrun.sh
```

### エラー3: relation "users" does not exist

**症状:** サインアップ時500エラー

**解決:** 上記のマイグレーション手順を実行

### エラー4: Worker起動失敗

**症状:** ヘルスチェックタイムアウト

**解決:** `scripts/start-worker.ts`にHTTPサーバーが含まれているか確認（修正済み）

---

## 📚 詳細ドキュメント

問題が発生したら以下を参照：

- **`docs/GCP_DEPLOYMENT.md`** - 詳細な手順とトラブルシューティング（30以上の解決策）
- **`docs/INFRASTRUCTURE.md`** - インフラ全体の構成・監視・コスト
- **`docs/DEPLOYMENT_GUIDE.md`** - 運用ガイド・ロールバック手順

---

## 🎯 本番環境情報

| 項目 | 値 |
|-----|---|
| **Project ID** | intelligence-navi |
| **Region** | asia-northeast1 |
| **Web URL** | https://navi-app-lc2gn2tzha-an.a.run.app |
| **最終デプロイ** | 2025-12-02 |
| **ステータス** | ✅ All systems operational |

