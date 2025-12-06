// Note: server-only は削除（ワーカースクリプトとの互換性のため）
import { Agent, run } from '@openai/agents';
import { z } from 'zod';
import { Workflow, WorkflowGenerationContext } from './workflow-types';

// Zodスキーマ定義（Structured Output用）
const WorkflowNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string(),
  position: z.object({
    x: z.number(),
    y: z.number(),
  }),
});

const WorkflowEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
});

const ObjectiveAndOutcomeSchema = z.object({
  objective: z.string(),
  outcomes: z.array(z.string()),
});

const WorkflowSchema = z.object({
  objectiveAndOutcome: ObjectiveAndOutcomeSchema,
  nodes: z.array(WorkflowNodeSchema),
  edges: z.array(WorkflowEdgeSchema),
});

/**
 * ヒアリング結果からワークフローを生成
 * OpenAI Agents SDK経由でVercel AI SDKを使用
 */
export async function generateWorkflow(
  context: WorkflowGenerationContext
): Promise<Workflow> {
  try {
    console.log('=== Workflow Generation (Agents SDK) ===');
    console.log('Context:', context);
    console.log('========================================');

    const { role, responses = [], customObjective, customOutcomes, rawHistory = [] } = context;

    // 会話履歴から詳細情報を抽出（responses配列またはrawHistoryから）
    const allResponses = responses.length > 0 ? responses : rawHistory
      .filter((m: any) => m.role === 'user')
      .slice(1) // 最初の役職選択を除く
      .map((m: any) => m.content);

    const hearingDetails = allResponses.join('\n');

    // カスタムの目的・成果が指定されている場合（再生成時）
    const isRegeneration = !!customObjective || !!customOutcomes;

    let prompt = '';

    if (isRegeneration) {
      // 再生成モード：目的・成果は固定、ノードとエッジのみ生成
      prompt = `
あなたは業務プロセスコンサルタントです。以下の**固定された目的と成果**に基づいて、ワークフローのノードとエッジのみを生成してください。

# 基本情報
- **役職・職種**: ${role}
- **ヒアリング結果**:
${hearingDetails}

# ユーザーが定義した目的と成果（変更不可）
- **仕事の目的**: ${customObjective}
- **追っている成果**: ${customOutcomes ? JSON.stringify(customOutcomes) : ''}

# 出力要件

**重要：objectiveAndOutcomeは上記のユーザー定義をそのまま使用してください。変更しないこと。**

## 1. objectiveAndOutcome
- **objective**: "${customObjective}" （そのまま出力）
- **outcomes**: ${JSON.stringify(customOutcomes)} （そのまま出力）
      `.trim();
    } else {
      // 初回生成モード：目的・成果も含めて全て生成
      prompt = `
あなたは業務プロセスコンサルタントです。以下のヒアリング結果から、ユーザーの**実際の日々のワークフロー**を詳細に構造化してください。

# ヒアリング結果
- **役職・職種**: ${role}
- **詳細情報**:
${hearingDetails}

# 出力要件

## 1. objectiveAndOutcome
- **objective**: この役職・業務内容から推測される仕事の主な目的（1文で簡潔に）
- **outcomes**: 日々追っている成果・KPI（3-5個の配列、具体的な数値目標やアウトプットを含めて）
  例：「月間新規契約5件以上」「顧客満足度90%以上」「リリース品質（バグ率1%以下）」など
      `.trim();
    }

    // 共通のノード・エッジ仕様を追加
    prompt += `

**重要：より現実的で詳細なワークフローを作成してください**

この役職の人が**実際に1日/1週間で行う具体的なタスク**を10-15個のノードで表現してください：

- **朝のルーティン**：メールチェック、Slackチェック、タスク確認など
- **定例業務**：朝礼、日報、週報、定例MTG、進捗報告など
- **メイン業務**：資料作成、分析、提案、実装、顧客対応など（役職に応じて）
- **並行業務**：複数のプロジェクトを並行して進める場合は分岐を使用
- **レビュー・承認フロー**：上司への報告、承認待ち、フィードバック対応など
- **繰り返し作業**：改善サイクル、PDCAループなど

各ノード：
- **id**: "node_1", "node_2" ... "node_15" のような連番
- **label**: 具体的なタスク名（例：「朝礼参加」「顧客ヒアリング資料作成」「上司レビュー」）
- **description**: そのタスクの詳細（何をするか、所要時間、注意点など、2-3文）
- **position**: キャンバス上の位置
  - 基本フロー：上から下へ（y座標を150pxずつ増やす）
  - 並行タスク：同じy座標でx座標を300pxずらす
  - 例：
    - node_1: { x: 100, y: 100 }
    - node_2: { x: 100, y: 250 }
    - node_3（並行分岐）: { x: 400, y: 250 }
    - node_4（合流）: { x: 100, y: 400 }

## 3. edges（ノード間の接続）**【必須：フローを完全に接続】**

**以下のパターンを積極的に使用してください：**

### A. 順次フロー（基本）
\`\`\`
node_1 → node_2 → node_3 → node_4
\`\`\`

### B. 並行分岐（複数タスクの同時進行）
\`\`\`
node_2 → node_3（メインフロー）
node_2 → node_4（サブタスク）
node_3 → node_5（合流点）
node_4 → node_5（合流点）
\`\`\`
例：資料作成しながら、並行してデータ収集も行う

### C. 条件分岐（レビュー・承認フロー）
\`\`\`
node_5（レビュー提出） → node_6（承認）
node_5（レビュー提出） → node_7（差し戻し・修正）
node_7（修正完了） → node_5（再提出）
\`\`\`

### D. ループ・サイクル（繰り返し作業）
\`\`\`
node_10（実行） → node_11（測定） → node_12（分析） → node_13（改善）
node_13（改善） → node_10（再実行）※PDCAサイクル
\`\`\`

### E. 日次ループ（1日の終わりから翌日へ）
\`\`\`
node_15（日報・振り返り） → node_1（翌日の朝のタスク）
\`\`\`

各エッジ：
- **id**: "edge_X_Y" の形式（X: source, Y: target）
- **source**: 開始ノードのID
- **target**: 終了ノードのID

**必須：全てのノードが何らかの形で接続されていること**

# 具体例（営業職の場合）

## ノード例：
1. 朝のメール・Slackチェック
2. 今日のアポ・タスク確認
3. 朝礼（チーム共有）
4. **【分岐】** 顧客訪問準備 OR 社内資料作成
5. 顧客訪問・商談
6. 社内資料作成（提案書）
7. **【合流】** 上司への報告・相談
8. フィードバック受領
9. 修正対応
10. CRM入力・更新
11. 日報作成
12. 明日の予定確認
13. **【ループ】** → 翌日の朝へ

# 注意事項
- **現実的であること**：その役職が実際に行う業務を反映
- **具体的であること**：抽象的なタスク名ではなく、具体的なアクション
- **複雑さを恐れない**：並行処理、分岐、ループを積極的に使用
- **環境を反映**：リモート（オンラインMTG）、対面（会議室）など
- **課題解決を意識**：ヒアリングで挙がった課題に関連するタスクを含める

# 出力形式
JSON形式のみを出力してください。以下の形式に従ってください：

{
  "objectiveAndOutcome": {
    "objective": "仕事の主な目的",
    "outcomes": ["成果1", "成果2", "成果3"]
  },
  "nodes": [
    {
      "id": "node_1",
      "label": "タスク名",
      "description": "タスクの詳細説明",
      "position": { "x": 100, "y": 100 }
    }
  ],
  "edges": [
    {
      "id": "edge_1_2",
      "source": "node_1",
      "target": "node_2"
    }
  ]
}
    `.trim();

    // Agents SDKでワークフロー生成エージェントを作成
    // outputTypeにZodスキーマを指定することで、Structured Outputsを有効化
    const workflowAgent = new Agent({
      name: 'WorkflowGenerator',
      instructions: 'あなたは業務プロセスコンサルタントです。与えられた情報から、ユーザーの実際の日々のワークフローを詳細に構造化してJSON形式で返します。',
      model: 'gpt-5-mini', // チャットエージェントと同じモデル
      outputType: WorkflowSchema, // Structured Outputsを有効化
    });

    // エージェントを実行
    const result = await run(workflowAgent, prompt);

    console.log('=== Agent Result ===');
    console.log('finalOutput type:', typeof result.finalOutput);
    console.log('finalOutput preview:', JSON.stringify(result.finalOutput).substring(0, 200));
    console.log('===================');

    // outputTypeを指定した場合、finalOutputは既にパースされたオブジェクト
    const object = result.finalOutput as Workflow;

    console.log('=== Generated Workflow ===');
    console.log('Objective:', object.objectiveAndOutcome.objective);
    console.log('Nodes count:', object.nodes.length);
    console.log('Edges count:', object.edges.length);
    console.log('==========================');
    
    return object;
  } catch (error) {
    console.error('Failed to generate workflow:', error);
    throw new Error('ワークフローの生成に失敗しました');
  }
}
