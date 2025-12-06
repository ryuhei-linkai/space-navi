# NAVI 非同期処理アーキテクチャ

## 概要

NAVIでは、ワークフロー生成、ピラミッド生成、AI活用提案、タスク紐付けの全ての重い処理をバックグラウンドで実行します。

## アーキテクチャ

```
┌─────────────────────────────────────────────────────────────┐
│                      ユーザー体験                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  クリック → 0.1秒でレスポンス → 画面を閉じてもOK          │
│                                                             │
│  完了 → My Flowsに通知（未読バッジ） → 自動表示            │
│                                                             │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                      システム構成                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Next.js (Web Server)                                       │
│    ├─ API: ジョブ登録のみ（高速）                          │
│    ├─ UI: ポーリングで状態確認                            │
│    └─ DB: ステータス管理                                   │
│                 ↕                                           │
│  Redis (Job Queue)                                          │
│    ├─ workflow-generation                                   │
│    ├─ pyramid-generation                                    │
│    ├─ ai-usage-generation                                   │
│    └─ workflow-mapping                                      │
│                 ↕                                           │
│  BullMQ Workers (4プロセス)                                │
│    ├─ WorkflowWorker (concurrency: 2)                      │
│    ├─ PyramidWorker (concurrency: 2)                       │
│    ├─ AIUsageWorker (concurrency: 3)                       │
│    └─ MappingWorker (concurrency: 5)                       │
│                 ↕                                           │
│  PostgreSQL (Data Storage)                                  │
│    └─ saved_workflows テーブル                             │
│        ├─ status (ワークフロー生成状態)                    │
│        ├─ pyramid_status (ピラミッド生成状態)              │
│        ├─ ai_suggestions_status (AI提案状態)               │
│        └─ mapping_status (紐付け状態)                      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## データフロー

### 1. ワークフロー生成

```
1. ユーザー: /navi でヒアリング完了
   ↓
2. API: POST /api/navi/workflow-gen-async
   - DB: プレースホルダー作成 (status: 'generating')
   - Redis: ジョブ追加
   - レスポンス: { workflowId: 12 }（0.1秒）
   ↓
3. リダイレクト: /my-flows
   ↓
4. Worker: バックグラウンド処理（30秒）
   - OpenAI Agents SDK でワークフロー生成
   - DB更新: workflowData, title, description
   - status: 'completed', isUnread: true
   ↓
5. フロントエンド: ポーリング（2秒間隔）
   - status が 'completed' になったら未読バッジ表示
```

### 2. ピラミッド生成

```
1. ユーザー: 「ピラミッドビューを生成」クリック
   ↓
2. API: POST /api/navi/pyramid-gen-async
   - DB: pyramidStatus = 'generating'
   - Redis: ジョブ追加
   - レスポンス: 即座に返却
   ↓
3. UI: ローディング状態（isPyramidGenerating = true）
   - カードに「ピラミッド生成中」タグ表示（NAVIブルー）
   ↓
4. Worker: バックグラウンド処理（20〜40秒）
   - OpenAI Agents SDK でピラミッド生成
   - DB更新: pyramidData
   - pyramidStatus: 'completed'
   ↓
5. フロントエンド: ポーリング
   - pyramidStatus が 'completed' になったら表示
```

### 3. AI活用提案

```
1. ユーザー: 「AI活用法を提案する」クリック
   ↓
2. ヒアリング（3ステップ）
   - 最後のボタン: 「活用法を生成」（TABIオレンジ）
   ↓
3. 生成開始
   - ヒアリングサイドバーを閉じる
   - ボタンを「提案を作成中...」に変更
   ↓
4. API: POST /api/navi/usage-gen-async
   - DB: aiSuggestionsStatus = 'generating'
   - Redis: ジョブ追加
   ↓
5. UI: ローディング状態（isProcessing = true）
   - カードに「AI活用法生成中」タグ表示（TABIオレンジ）
   ↓
6. Worker: バックグラウンド処理（15〜30秒）
   - OpenAI Agents SDK でAI提案生成
   - 🆕 ハイブリッドRAG検索（自動実行）
     → search_use_cases: ユースケース広場から関連事例を検索
     → search_ai_tools: AIツール広場から最適なツールを検索
     → セマンティック検索（70%）+ キーワード検索（30%）
   - 検索結果を元に提案を生成（引用情報付き）
   - DB更新: aiSuggestionsData
   - aiSuggestionsStatus: 'completed'
   ↓
7. フロントエンド: ポーリング
   - aiSuggestionsStatus が 'completed' になったら
   - 提案ノードを画面に追加
```

### 4. タスク紐付け

```
1. ユーザー: 「ワークフローと紐付け」クリック
   ↓
2. API: POST /api/navi/workflow-mapping-async
   - DB: mappingStatus = 'generating'
   - Redis: ジョブ追加
   ↓
3. UI: ローディング状態（isMappingWorkflow = true）
   - カードに「紐付け中」タグ表示（NAVIブルー）
   ↓
4. Worker: バックグラウンド処理（5〜10秒）
   - OpenAI Agents SDK でマッピング
   - DB更新: mappingData
   - mappingStatus: 'completed'
   ↓
5. フロントエンド: ポーリング
   - mappingStatus が 'completed' になったら表示
```

## DBスキーマ

### saved_workflows テーブル

| カラム | 型 | 説明 |
|--------|-----|------|
| id | serial | PK |
| user_id | integer | ユーザーID |
| title | varchar | タイトル（自動生成） |
| description | text | 説明（目的） |
| **status** | varchar | ワークフロー生成状態 |
| **pyramid_status** | varchar | ピラミッド生成状態 |
| **ai_suggestions_status** | varchar | AI提案生成状態 |
| **mapping_status** | varchar | 紐付け状態 |
| workflow_data | jsonb | ワークフローデータ |
| pyramid_data | jsonb | ピラミッドデータ |
| ai_suggestions_data | jsonb | AI提案データ |
| mapping_data | jsonb | マッピングデータ |
| **is_unread** | boolean | 未読フラグ |
| context | jsonb | ヒアリング結果 |
| error_message | text | エラーメッセージ |
| created_at | timestamp | 作成日時 |
| updated_at | timestamp | 更新日時 |

### ステータス値

| ステータス | 説明 |
|-----------|------|
| `not_started` | 未開始 |
| `generating` | 生成中 |
| `completed` | 完了 |
| `failed` | 失敗 |

## BullMQキュー

| キュー名 | ワーカー | 処理時間 | 同時実行数 |
|---------|---------|---------|-----------|
| workflow-generation | WorkflowWorker | 30秒〜1分 | 2 |
| pyramid-generation | PyramidWorker | 20〜40秒 | 2 |
| ai-usage-generation | AIUsageWorker | 15〜30秒 | 3 |
| workflow-mapping | MappingWorker | 5〜10秒 | 5 |

## UI状態管理

### My Flowsカードの表示

```typescript
// 生成中タグ
{isPyramidGenerating && (
  <div style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}>
    ピラミッド生成中
  </div>
)}

{isAIGenerating && (
  <div style={{ background: 'linear-gradient(135deg, #FF7722 0%, #FFB088 100%)' }}>
    AI活用法生成中
  </div>
)}

// 未読バッジ
{isUnread && !isAnyProcessing && (
  <div className="w-6 h-6 bg-red-500 rounded-full">
    <span className="w-3 h-3 bg-white rounded-full"></span>
  </div>
)}
```

### ポーリング

```typescript
// 生成中の場合、2秒ごとにステータス確認
refreshInterval: (latestData) => {
  if (wf?.status === 'generating' || 
      wf?.pyramidStatus === 'generating' ||
      wf?.aiSuggestionsStatus === 'generating' ||
      wf?.mappingStatus === 'generating') {
    return 2000;
  }
  return 0; // ポーリング停止
}
```

## デプロイ構成

### ローカル開発

```bash
Terminal 1: pnpm dev      # Next.js開発サーバー
Terminal 2: pnpm worker   # BullMQワーカー
Docker: PostgreSQL + Redis
```

### GCP本番環境

```bash
Cloud Run: navi-app
  - Process 1: Next.js (Port 3000)
  - Process 2: BullMQ Workers
  - Supervisord で両方管理

Cloud SQL: PostgreSQL
Cloud Memorystore: Redis
VPC Connector: 接続用
```

## トラブルシューティング

### ワーカーのログが見えない

**問題**: ワーカーの処理状況が分からない

**解決**: 
- ローカル: Terminal 2 (`pnpm worker`) のログを確認
- GCP: Cloud Runのログを確認
  ```bash
  gcloud logging read "resource.type=cloud_run_revision" --limit=50
  ```

### 生成中のまま完了しない

**問題**: ステータスが 'generating' のままDB更新されない

**確認**:
```sql
SELECT id, status, pyramid_status, ai_suggestions_status 
FROM saved_workflows 
WHERE id = X;
```

**解決**: ワーカーのログでエラーを確認

### ポーリングが止まる

**問題**: ページを離れると結果が反映されない

**解決**: ページを再度開けば、完了した処理は自動的に表示される

## 参考

- BullMQ: https://docs.bullmq.io/
- OpenAI Agents SDK: https://github.com/openai/agents-sdk
- Cloud Run: https://cloud.google.com/run
- **ハイブリッドRAG実装**: `docs/HYBRID_RAG_IMPLEMENTATION.md`
- **AI活用法提案（RAG対応版）**: `docs/AI_USAGE_PROPOSAL_WITH_RAG.md`

