#!/bin/bash

# ============================================
# NAVI - GCP Cloud SQL マイグレーションスクリプト
# ============================================

set -e

PROJECT_ID="intelligence-navi"
REGION="asia-northeast1"
INSTANCE_NAME="navi-db"

echo "🗄️ Starting database migration for Cloud SQL..."
echo "📦 Project: $PROJECT_ID"
echo "🌏 Instance: $INSTANCE_NAME"
echo ""

# Cloud SQL Proxyをダウンロード（まだの場合）
if [ ! -f ./cloud-sql-proxy ]; then
  echo "1️⃣ Downloading Cloud SQL Proxy..."
  curl -o cloud-sql-proxy https://storage.googleapis.com/cloud-sql-connectors/cloud-sql-proxy/v2.8.0/cloud-sql-proxy.darwin.amd64
  chmod +x cloud-sql-proxy
fi

# 接続名を取得
echo ""
echo "2️⃣ Getting connection name..."
CONNECTION_NAME=$(gcloud sql instances describe $INSTANCE_NAME --format="value(connectionName)" --project=$PROJECT_ID)
echo "   Connection: $CONNECTION_NAME"

# データベースを作成（まだの場合）
echo ""
echo "3️⃣ Creating database..."
gcloud sql databases create navi --instance=$INSTANCE_NAME --project=$PROJECT_ID 2>/dev/null || echo "   Database already exists"

# Cloud SQL Proxyを起動（バックグラウンド）
echo ""
echo "4️⃣ Starting Cloud SQL Proxy..."
./cloud-sql-proxy $CONNECTION_NAME &
PROXY_PID=$!
echo "   Proxy PID: $PROXY_PID"

# Proxyの起動を待つ
echo "   Waiting for proxy to be ready..."
sleep 5

# マイグレーション実行
echo ""
echo "5️⃣ Running migrations..."
export DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/navi"
pnpm db:migrate

echo ""
echo "6️⃣ Seeding data..."
pnpm db:seed
pnpm db:seed-tools
pnpm db:seed-usecases

# Cloud SQL Proxyを停止
echo ""
echo "7️⃣ Stopping Cloud SQL Proxy..."
kill $PROXY_PID

echo ""
echo "✅ Migration completed successfully!"
echo ""

