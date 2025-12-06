# NAVIエージェントシステム

NAVIのAIエージェントシステムの構成と実装について説明します。

## 📁 ファイル構成

```
/lib/agents/
  ├── chat-agent.ts                      # チャット対話エージェント（OpenAI Agents SDK）
  ├── hearing-scenario.ts                # 役職別ヒアリングシナリオ（固定）
  ├── hearing-types.ts                   # ヒアリング型定義
  ├── workflow-generation-agent.ts       # ワークフロー生成（Vercel AI SDK）
  ├── workflow-types.ts                  # ワークフロー型定義
  ├── workflow-mapping-agent.ts          # ワークフロー→ピラミッドマッピング
  ├── pyramid-generation-agent.ts        # ピラミッド生成（Vercel AI SDK）
  ├── pyramid-types.ts                   # ピラミッド型定義
  ├── usage-generation-agent.ts          # AI活用提案生成（Vercel AI SDK）
  ├── usage-types.ts                     # AI活用提案型定義
  ├── usage-hearing-scenario.ts          # AI活用ヒアリングシナリオ（未使用）
  ├── types.ts                           # 共通型定義
  └── index.ts                           # エクスポートエントリーポイント
```

## 🤖 エージェント一覧

### 1. チャットエージェント（`chat-agent.ts`）

**用途**: 通常のチャット対話

**使用SDK**: OpenAI Agents SDK (`@openai/agents`)

**モデル**: `gpt-5-mini`

**特徴**:
- 親しみやすく頼れる「先輩」キャラクター
- AI活用提案への質問に対応
- 一般的なAI活用相談
- 技術的な質問への回答

**使用箇所**:
- `/api/chat` - 通常チャット
- `/api/global-chat` - グローバルチャット（AI活用提案付き）
- `/api/conversations/[id]/messages` - 会話履歴付きチャット
- `/api/conversations/[id]/stream` - ストリーミングチャット

**関数**:
```typescript
executeChat(prompt: string): Promise<ChatResult>
executeChatStream(prompt: string): Promise<Stream>
```

---

### 2. ヒアリングシナリオ（`hearing-scenario.ts`）

**用途**: 役職・職種に応じた固定質問フロー

**AI処理**: なし（純粋なロジック）

**特徴**:
- 役職別に最適化された質問シナリオ
- 4-5ステップの段階的ヒアリング
- カード選択形式

**役職カテゴリ**:
- 経営層・役員
- マネージャー・管理職
- 営業・マーケティング
- エンジニア・技術職
- バックオフィス・事務
- クリエイティブ・企画

**使用箇所**:
- `/api/navi/hearing` - NAVIヒアリングAPI

**関数**:
```typescript
getHearingScenarioForRole(roleId: string): HearingStep[]
```

---

### 3. ワークフロー生成エージェント（`workflow-generation-agent.ts`）

**用途**: ユーザーの日々の業務フローを可視化

**使用SDK**: Vercel AI SDK (`ai` パッケージの `generateObject`)

**モデル**: `gpt-5.1`

**特徴**:
- Zodスキーマによる構造化出力
- 10-15個のノードで詳細なワークフロー
- 並行処理、分岐、ループに対応
- 現実的な業務フローを生成

**出力構造**:
```typescript
{
  objectiveAndOutcome: {
    objective: string,
    outcomes: string[]
  },
  nodes: Node[],
  edges: Edge[]
}
```

**使用箇所**:
- `/api/navi/workflow-gen` - ワークフロー生成API

**関数**:
```typescript
generateWorkflow(context: WorkflowGenerationContext): Promise<Workflow>
```

---

### 4. ピラミッド生成エージェント（`pyramid-generation-agent.ts`）

**用途**: 仕事の目的をMECE（Mutually Exclusive, Collectively Exhaustive）で分解

**使用SDK**: Vercel AI SDK (`ai` パッケージの `generateObject`)

**モデル**: `gpt-5-mini`

**特徴**:
- MECE原則に基づく階層構造
- Level 0（大目的）→ Level 1（中間要素）→ Level 2（小要素）
- 3-5個の主要要素に分解

**出力構造**:
```typescript
{
  topObjective: string,
  nodes: PyramidNode[],
  edges: PyramidEdge[]
}
```

**使用箇所**:
- `/api/navi/pyramid-gen` - ピラミッド生成API

**関数**:
```typescript
generatePyramid(context: PyramidGenerationContext): Promise<Pyramid>
```

---

### 5. ワークフローマッピングエージェント（`workflow-mapping-agent.ts`）

**用途**: ワークフローノードをピラミッドの要素にマッピング

**AI処理**: なし（純粋なロジック）

**特徴**:
- テキストマッチングによる関連付け
- 複数ノードを1つのピラミッド要素にマッピング可能

**使用箇所**:
- `/api/navi/workflow-mapping` - マッピングAPI

**関数**:
```typescript
mapWorkflowToPyramid(workflow, pyramid): Promise<Mapping>
```

---

### 6. AI活用提案生成エージェント（`usage-generation-agent.ts`）

**用途**: ワークフローの各タスクに対するAI活用方法を提案

**使用SDK**: Vercel AI SDK (`ai` パッケージの `generateObject`)

**モデル**: `gpt-5.1`

**特徴**:
- ワークフローとヒアリング結果を統合分析
- 3-5個の具体的な活用提案
- 対象ノードID、ツール、効果を明示

**出力構造**:
```typescript
{
  suggestions: [
    {
      id: string,
      targetNodeIds: string[],
      title: string,
      description: string,
      tool: string,
      effect: string
    }
  ]
}
```

**使用箇所**:
- `/api/navi/usage-gen` - AI活用提案生成API

**関数**:
```typescript
generateAIUsageSuggestions(context: AIUsageGenerationContext): Promise<AIUsageSuggestion[]>
```

---

## 🔄 NAVIフロー全体図

```
【ステップ1: ヒアリング】
hearing-scenario.ts
↓ 固定シナリオで質問
↓ コンテキスト収集

【ステップ2: ワークフロー生成】
workflow-generation-agent.ts (Vercel AI SDK)
↓ 業務フローを可視化
↓ ノード＆エッジ生成

【ステップ3: ピラミッド生成】
pyramid-generation-agent.ts (Vercel AI SDK)
↓ 目的をMECE分解
↓ 階層構造生成

【ステップ4: マッピング】
workflow-mapping-agent.ts (ロジックのみ)
↓ ワークフロー→ピラミッドの関連付け

【ステップ5: AI活用提案】
usage-generation-agent.ts (Vercel AI SDK)
↓ 各タスクへのAI活用方法を提案
↓ 完成
```

---

## 📊 AI SDK使い分けの理由

| SDK | 用途 | 理由 |
|-----|------|------|
| **OpenAI Agents SDK** | チャット対話 | - エージェント機能が充実<br>- 会話管理が容易<br>- ツール実行（将来拡張）に対応 |
| **Vercel AI SDK** | 構造化出力 | - `generateObject`で型安全な出力<br>- Zodスキーマ連携<br>- JSONパースエラーが起きにくい |

---

## 🚧 未実装・準備中の機能

### 動的ヒアリング
- 当初計画では、OpenAI Agents SDKを使った動的ヒアリングを想定
- 現在は固定シナリオ（`hearing-scenario.ts`）で実装
- 将来的に動的ヒアリングに移行する可能性あり

### ストリーミング対応
- `chat-agent.ts`の`executeChatStream`は実装済み
- フロントエンドでの完全なストリーミング対応は未実装
- 現在はSSE形式で一度に全文を返している

---

## 💡 開発のヒント

### 新しいエージェントを追加する場合

1. **Vercel AI SDKを使う場合**（構造化出力が必要）
   ```typescript
   import { generateObject } from 'ai';
   import { openai } from '@ai-sdk/openai';
   import { z } from 'zod';
   
   const schema = z.object({
     // スキーマ定義
   });
   
   const { object } = await generateObject({
     model: openai('gpt-5.1'),
     schema,
     prompt: '...',
   });
   ```

2. **OpenAI Agents SDKを使う場合**（対話・ツール実行）
   ```typescript
   import { Agent, run } from '@openai/agents';
   
   const agent = new Agent({
     name: 'エージェント名',
     instructions: `...`,
     model: 'gpt-5-mini',
     tools: [...],
});
   
   const result = await run(agent, prompt);
   ```

### 型定義の追加
- 各エージェント用の型は`*-types.ts`ファイルに定義
- 共通型は`types.ts`に定義

---

## 📚 参考リンク

- [OpenAI Agents SDK ドキュメント](https://openai.github.io/openai-agents-js/ja/)
- [Vercel AI SDK ドキュメント](https://sdk.vercel.ai/docs)
- [Zod ドキュメント](https://zod.dev/)
