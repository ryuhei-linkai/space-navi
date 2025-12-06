# AI活用法提案機能（RAG対応版）

## 📋 概要

NAVIのAI活用法提案機能は、ユーザーのワークフローを分析し、各タスクに対する具体的なAI活用方法を提案します。
**2025年12月実装のRAG機能により、ユースケース広場とAIツール広場の実データを自動検索・引用**して提案を生成します。

---

## 🎯 主な特徴

| 特徴 | 説明 |
|------|------|
| **ハイブリッドRAG検索** | セマンティック検索（70%）+ キーワード検索（30%） |
| **Agentic RAG** | OpenAI Agents SDKのFunction Callingで自律的に検索 |
| **引用情報付き提案** | 参考にしたユースケースとツールのIDを含む |
| **非同期処理** | BullMQによるバックグラウンド生成（15-30秒） |
| **リアルタイム更新** | ポーリングで生成状態をリアルタイム表示 |

---

## 🔄 全体フロー

```
┌─────────────────────────────────────────────────────────────┐
│              AI活用法提案フロー（RAG対応版）                 │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. ユーザー操作（フロントエンド）                          │
│     └─ 「AI活用法を提案する」クリック                       │
│                                                             │
│  2. APIリクエスト                                           │
│     POST /api/navi/usage-gen-async                          │
│     {                                                       │
│       workflowId: 123,                                      │
│       workflowNodes: [...],                                 │
│       hearingResponses: {...}                               │
│     }                                                       │
│                                                             │
│  3. API処理（usage-gen-async/route.ts）                     │
│     ├─ DBステータス更新: aiSuggestionsStatus = 'generating'│
│     ├─ BullMQジョブ追加                                     │
│     └─ 即座にレスポンス返却（0.1秒）                        │
│                                                             │
│  4. バックグラウンド処理（ai-usage-worker.ts）              │
│     ├─ ジョブ取得                                           │
│     ├─ generateAIUsageSuggestions() 呼び出し               │
│     │                                                       │
│     │  【🆕 RAG検索の自動実行】                            │
│     │  ├─ search_use_cases() ツール                        │
│     │  │   → PostgreSQL + pgvector でハイブリッド検索      │
│     │  │   → 関連ユースケースを取得                        │
│     │  │                                                   │
│     │  ├─ search_ai_tools() ツール                         │
│     │  │   → PostgreSQL + pgvector でハイブリッド検索      │
│     │  │   → 最適なAIツールを取得                          │
│     │  │                                                   │
│     │  └─ OpenAI Agents SDK (gpt-5-mini)                  │
│     │      → 検索結果を元に提案生成                        │
│     │      → 引用情報を含む構造化出力                      │
│     │                                                       │
│     ├─ ReactFlowノード形式に変換                           │
│     ├─ DBに保存: aiSuggestionsData                         │
│     └─ ステータス更新: aiSuggestionsStatus = 'completed'   │
│                                                             │
│  5. フロントエンド（ポーリング）                            │
│     ├─ 2秒ごとにステータス確認                             │
│     ├─ 'completed' になったら提案を取得                    │
│     └─ オレンジ色のカードで表示                            │
│         ├─ タイトル・説明                                   │
│         ├─ 🆕 関連ツールのアイコン                          │
│         └─ 🆕 参考ユースケースへのリンク                    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 📂 ファイル構成

### 1. APIエンドポイント

| ファイル | 役割 |
|---------|------|
| `app/api/navi/usage-gen-async/route.ts` | 非同期AI活用提案API（推奨） |
| `app/api/navi/usage-gen/route.ts` | 同期AI活用提案API（旧版） |

### 2. バックグラウンドワーカー

| ファイル | 役割 |
|---------|------|
| `lib/queue/ai-usage-worker.ts` | BullMQワーカー（AI活用提案生成） |
| `lib/queue/workflow-queue.ts` | ジョブ追加関数 |
| `lib/queue/index.ts` | エクスポート |

### 3. AIエージェント（RAG対応）

| ファイル | 役割 |
|---------|------|
| `lib/agents/usage-generation-agent.ts` | **RAG対応AI活用提案エージェント** |
| `lib/agents/rag-tools.ts` | **ハイブリッド検索ツール** |
| `lib/agents/usage-types.ts` | 型定義（引用情報含む） |

### 4. Embeddingサービス

| ファイル | 役割 |
|---------|------|
| `lib/embeddings/service.ts` | OpenAI Embeddings API |
| `scripts/generate-embeddings.ts` | バッチ生成スクリプト |

---

## 🛠️ 実装詳細

### 1. APIエンドポイント

#### POST `/api/navi/usage-gen-async`

**リクエスト:**
```typescript
{
  workflowId: number;
  workflowNodes: Array<{
    id: string;
    label: string;
    description: string;
  }>;
  hearingResponses: {
    role: string;
    goal: string;
    tools: string;
    // ... その他ヒアリング結果
  };
}
```

**レスポンス（即座）:**
```typescript
{
  workflowId: number;
  status: 'generating';
  message: 'AI活用提案の生成を開始しました';
}
```

**処理:**
1. ユーザー認証確認
2. ワークフローの存在確認
3. DBステータス更新: `aiSuggestionsStatus = 'generating'`
4. BullMQジョブ追加
5. 即座にレスポンス返却

---

### 2. BullMQワーカー

#### `lib/queue/ai-usage-worker.ts`

**処理フロー:**

```typescript
async function processAIUsageJob(job: Job<AIUsageJobData>) {
  // 1. プログレス更新: 10%
  await job.updateProgress(10);
  
  // 2. AI活用提案生成（RAG検索含む）
  const suggestions = await generateAIUsageSuggestions({
    workflowNodes,
    hearingResponses,
  });
  // → この中で search_use_cases, search_ai_tools が自動実行される
  
  // 3. プログレス更新: 70%
  await job.updateProgress(70);
  
  // 4. ReactFlowノード形式に変換
  const suggestionNodes = suggestions.map((suggestion, index) => ({
    id: `suggestion_${index}`,
    type: 'aiSuggestion',
    position: { x: 0, y: 0 },
    data: suggestion, // 引用情報を含む
  }));
  
  // 5. DBに保存
  await db.update(savedWorkflows).set({
    aiSuggestionsData: { suggestions, nodes, edges },
    aiSuggestionsStatus: 'completed',
    isUnread: true,
  });
  
  // 6. プログレス更新: 100%
  await job.updateProgress(100);
}
```

**同時実行数:** 3

---

### 3. AI活用提案エージェント（RAG対応）

#### `lib/agents/usage-generation-agent.ts`

**使用モデル:** `gpt-5-mini`

**ツール:**
- `search_use_cases` - ユースケース検索
- `search_ai_tools` - AIツール検索

**出力スキーマ:**
```typescript
{
  suggestions: [
    {
      id: string;
      targetNodeIds: string[];
      title: string;
      description: string;
      tool: string;
      effect: string;
      
      // 🆕 RAG引用情報
      referencedUseCases?: [
        {
          id: number;
          title: string;
          relevanceScore: number;
        }
      ];
      referencedTools: [
        {
          id: number;
          name: string;
          assetType: string;
          iconUrl: string | null;
        }
      ];
    }
  ]
}
```

**エージェントの指示:**
```
1. まずワークフローの各タスクを分析
2. **必ず search_use_cases を使って**関連する事例を検索
3. **必ず search_ai_tools を使って**最適なツールを検索
4. 検索結果を参考にして、3〜5個の具体的な活用提案を生成
5. 架空のツールを提案しない（検索で見つかったツールのみ）
6. 参考にしたユースケースとツールのIDを含める
```

---

### 4. ハイブリッド検索ツール

#### `lib/agents/rag-tools.ts`

##### `search_use_cases` ツール

**検索クエリ例:** "営業資料を作成したい"

**処理:**
1. クエリをOpenAI Embeddingでベクトル化
2. PostgreSQL + pgvectorでハイブリッド検索:
   ```sql
   SELECT 
     uc.*,
     COALESCE(semantic_score, 0) * 0.7 + COALESCE(keyword_score, 0) * 0.3 as combined_score
   FROM use_cases uc
   LEFT JOIN (
     SELECT id, (1 - (embedding <=> query_vector)) as semantic_score
     FROM use_cases
   ) s ON uc.id = s.id
   LEFT JOIN (
     SELECT id, ts_rank(...) as keyword_score
     FROM use_cases
   ) k ON uc.id = k.id
   ORDER BY combined_score DESC
   LIMIT 5
   ```
3. 関連ステップとツール情報を取得
4. 結果を返す

**返却データ:**
```typescript
[
  {
    id: 1,
    title: "ChatGPTで営業資料を自動生成",
    relevanceScore: 0.38,
    difficulty: "beginner",
    estimatedTime: "30分",
    steps: [...],
    relatedTools: [
      { id: 3, name: "ChatGPT", iconUrl: "..." },
      { id: 5, name: "GPT-5", iconUrl: "..." }
    ]
  }
]
```

##### `search_ai_tools` ツール

**検索クエリ例:** "文章を生成するAI"

**処理:** ユースケース検索と同様のハイブリッド検索

**返却データ:**
```typescript
[
  {
    id: 3,
    name: "ChatGPT",
    assetType: "service",
    shortDescription: "...",
    iconUrl: "...",
    relevanceScore: 0.85
  }
]
```

---

## 📊 データフロー

### 入力データ

```typescript
// ワークフローノード
workflowNodes = [
  {
    id: "node1",
    label: "営業資料作成",
    description: "顧客向けの提案書を作成する"
  },
  {
    id: "node2",
    label: "コードレビュー",
    description: "プルリクエストのレビュー"
  }
];

// ヒアリング結果
hearingResponses = {
  role: "営業",
  goal: "業務効率化",
  tools: "ChatGPT, Cursor"
};
```

### RAG検索の実行

```typescript
// エージェントが自動で実行
1. search_use_cases("営業資料作成")
   → [
       { id: 1, title: "ChatGPTで営業資料を自動生成", score: 0.38 }
     ]

2. search_ai_tools("営業資料を作成する")
   → [
       { id: 3, name: "ChatGPT", assetType: "service" },
       { id: 5, name: "GPT-5", assetType: "model" },
       { id: 1, name: "OpenAI", assetType: "provider" }
     ]
```

### 出力データ（提案）

```typescript
{
  suggestions: [
    {
      id: "suggestion_1",
      title: "ChatGPTで営業資料を自動生成",
      description: "提案書のテンプレートをChatGPTに入力し、顧客情報に基づいた資料を自動生成します。",
      targetNodeIds: ["node1"],
      tool: "ChatGPT (GPT-5)",
      effect: "資料作成時間を60%短縮、品質の均一化",
      
      // 🆕 引用情報
      referencedUseCases: [
        { id: 1, title: "ChatGPTで営業資料を自動生成", relevanceScore: 0.38 }
      ],
      referencedTools: [
        { id: 3, name: "ChatGPT", assetType: "service", iconUrl: "/uploads/chatgpt.png" },
        { id: 5, name: "GPT-5", assetType: "model", iconUrl: "/uploads/gpt5.png" },
        { id: 1, name: "OpenAI", assetType: "provider", iconUrl: "/uploads/openai.png" }
      ]
    }
  ]
}
```

---

## 🎨 UI表示

### 提案カード（オレンジ色）

```tsx
<div className="bg-gradient-to-r from-[#FF7722] to-[#FFB088] p-4 rounded-lg">
  <h3>{suggestion.title}</h3>
  <p>{suggestion.description}</p>
  
  {/* 🆕 関連ツールのアイコン表示 */}
  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/20">
    <span className="text-xs text-white/80">関連ツール:</span>
    <div className="flex -space-x-2">
      {suggestion.referencedTools.slice(0, 3).map(tool => (
        <img 
          key={tool.id}
          src={tool.iconUrl || '/default-icon.png'} 
          alt={tool.name}
          className="w-6 h-6 rounded-full border-2 border-white"
          title={tool.name}
        />
      ))}
      {suggestion.referencedTools.length > 3 && (
        <div>+{suggestion.referencedTools.length - 3}</div>
      )}
    </div>
  </div>
  
  {/* 🆕 参考ユースケースへのリンク */}
  {suggestion.referencedUseCases?.length > 0 && (
    <div className="mt-2 text-xs text-white/70">
      参考: 
      <a href={`/use-cases/${suggestion.referencedUseCases[0].id}`}>
        {suggestion.referencedUseCases[0].title}
      </a>
    </div>
  )}
</div>
```

---

## ⚙️ 設定・環境変数

| 変数 | 説明 | 必須 |
|------|------|------|
| `OPENAI_API_KEY` | OpenAI API キー | ✅ |
| `DATABASE_URL` | PostgreSQL接続文字列 | ✅ |
| `REDIS_URL` | Redis接続文字列 | ✅ |

---

## 📈 パフォーマンス

| 項目 | 時間/コスト |
|------|-----------|
| API応答時間 | 0.1秒（即座） |
| バックグラウンド処理 | 15-30秒 |
| RAG検索（1回） | 200-500ms |
| Embedding生成 | 50-100ms/件 |
| **総コスト（1提案）** | **約$0.0015** |

内訳:
- ユースケース検索（Embedding生成）: $0.0001
- AIツール検索（Embedding生成）: $0.0001
- GPT-5-mini（提案生成）: $0.0013

---

## 🔧 トラブルシューティング

### Q: 提案が生成されない

**確認:**
```sql
-- ワークフローのステータス確認
SELECT id, title, ai_suggestions_status, ai_suggestions_error_message 
FROM saved_workflows 
WHERE id = <workflow_id>;
```

**対処:**
- `ai_suggestions_status = 'failed'` の場合、エラーメッセージを確認
- ワーカーのログを確認: `pnpm worker`

### Q: RAG検索結果が0件

**確認:**
```sql
-- Embedding生成状況確認
SELECT COUNT(*) as total, COUNT(embedding) as with_embedding 
FROM use_cases;

SELECT COUNT(*) as total, COUNT(embedding) as with_embedding 
FROM ai_assets;
```

**対処:**
```bash
# Embedding生成
pnpm embeddings:generate
```

### Q: 関連度スコアが低い

**調整:**
- `lib/agents/rag-tools.ts` の閾値を変更
- セマンティック vs キーワードの重み調整（現在 0.7:0.3）

---

## 📚 関連ドキュメント

- [ハイブリッドRAG実装ガイド](./HYBRID_RAG_IMPLEMENTATION.md)
- [非同期処理アーキテクチャ](./ASYNC_ARCHITECTURE.md)
- [エージェントシステム](../lib/agents/README.md)

---

**最終更新:** 2025年12月3日


