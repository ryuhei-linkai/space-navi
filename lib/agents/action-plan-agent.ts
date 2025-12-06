// Note: server-only は削除（ワーカースクリプトとの互換性のため）
import { Agent, run } from '@openai/agents';
import { z } from 'zod';
import { ActionPlan, ActionPlanGenerationContext } from './action-plan-types';

// Zodスキーマ定義
const ActionPlanSchema = z.object({
  id: z.string(),
  type: z.enum(['habit', 'notification', 'share']),
  title: z.string(),
  description: z.string(),
  actions: z.array(z.string()).describe('具体的なアクション項目（3-5個）'),
  tools: z.array(z.string()).nullable().optional().describe('使用するツール名（習慣計画の場合）'),
  businessScenarios: z.array(z.string()).nullable().optional().describe('業務シーン（習慣計画の場合）'),
  notificationTopics: z.array(z.string()).nullable().optional().describe('通知を受け取るトピック（通知設定の場合）'),
  shareMessage: z.string().nullable().optional().describe('共有する宣言メッセージ（共有の場合）'),
});

const ActionPlansResponseSchema = z.object({
  plans: z.array(ActionPlanSchema).length(3).describe('必ず3つのアクションプランを生成: 習慣計画、通知設定、共有'),
});

/**
 * ワークフローとAI活用提案からアクションプランを生成
 * OpenAI Agents SDK + Structured Outputs
 */
export async function generateActionPlans(
  context: ActionPlanGenerationContext
): Promise<ActionPlan[]> {
  try {
    console.log('=== Action Plan Generation (Agents SDK) ===');
    console.log('Workflow nodes count:', context.workflowNodes.length);
    console.log('AI suggestions count:', context.aiSuggestions.length);
    console.log('===========================================');

    // ワークフローノード情報をテキスト化
    const nodesText = context.workflowNodes
      .map((n) => `- ${n.label}: ${n.description}`)
      .join('\n');

    // AI活用提案をテキスト化
    const suggestionsText = context.aiSuggestions
      .map((s) => `- ${s.title}: ${s.description}\n  ツール: ${s.tool}\n  効果: ${s.effect}`)
      .join('\n\n');

    // ヒアリング情報をテキスト化
    const hearingText = Object.entries(context.hearingResponses)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');

    const prompt = `
あなたはAI活用の習慣化を支援するコーチです。ユーザーのワークフローとAI活用提案を分析し、今日から始められる具体的なアクションプランを3つ提案してください。

# ワークフロー（日々のタスク）
${nodesText}

# AI活用提案
${suggestionsText}

# ヒアリング結果
${hearingText}

# 生成するアクションプラン（必ず3つ）

## 1. 習慣計画 (type: 'habit')
- **目的**: AI活用を具体的にどうやって習慣にしていくか
- **内容**: どのツールを使って、どの業務の時にどういうアクションをするのか、どういう習慣を作っていくのか
- **actions**: 今日から始められる具体的なアクション3-5個
- **tools**: 使用するツール名のリスト
- **businessScenarios**: 適用する業務シーンのリスト

例:
- 毎朝9時にChatGPTで今日のタスクを整理する
- 会議前にNotionでアジェンダを作成し、Geminiで要点をまとめる
- 週次レポート作成時にCopilotでドラフトを生成する

## 2. 通知設定 (type: 'notification')
- **目的**: 関心領域・業務領域に関連するユースケースとAIメディアが投稿されたときに通知を受け取る
- **内容**: どのトピックの通知を受け取るか
- **actions**: 通知を有効にすることで得られるメリット3-5個
- **notificationTopics**: 通知を受け取るトピックのリスト（ユーザーの役職や課題から推測）

例:
- 「営業効率化」「プレゼン資料作成」「顧客管理」などのトピック
- 最新のAI活用事例をキャッチアップできる
- 他社の成功事例から学べる

## 3. 他者への共有 (type: 'share')
- **目的**: AI活用の学びをアウトプットすることで、組織のAI活用を促進し、自分の学習も深める
- **内容**: これから○○のようなAI活用をします、という宣言を他の人に共有
- **actions**: 共有することで得られるメリット3-5個
- **shareMessage**: 共有する具体的な宣言メッセージ（100-200文字程度）

例:
- 宣言することでやらざるを得ない状況になる
- 他のメンバーも真似してくれる
- アウトプットすることで自分の理解が深まる
- 組織全体のAI活用レベルが向上する

# 重要な指示
1. 必ず3つのアクションプランを生成（habit, notification, share）
2. 各プランは具体的で実行可能なものにする
3. ユーザーの業務内容とAI活用提案に基づいてカスタマイズする
4. actionsは「今日から始められる」具体的なステップにする
5. 前向きで実行しやすいトーンで書く
    `.trim();

    // エージェント作成
    const actionPlanAgent = new Agent({
      name: 'ActionPlanGenerator',
      instructions: `
あなたはAI活用の習慣化を支援するコーチです。

# あなたの役割
ユーザーのワークフローとAI活用提案を分析し、今日から始められる具体的なアクションプランを3つ提案します。

# 生成するプラン
1. **習慣計画**: AI活用を習慣化する具体的な計画
2. **通知設定**: 関心領域の情報を受け取る設定
3. **他者への共有**: AI活用の宣言と共有

# 重要な指示
- 各プランは具体的で実行可能なものにする
- ユーザーの業務内容に基づいてカスタマイズする
- 前向きで実行しやすいトーンで書く
- actionsは「今日から始められる」具体的なステップにする
      `.trim(),
      model: 'gpt-5-mini',
      outputType: ActionPlansResponseSchema, // Structured Outputsを有効化
    });

    const result = await run(actionPlanAgent, prompt);

    // outputTypeを指定した場合、finalOutputは既にパースされたオブジェクト
    const object = result.finalOutput as z.infer<typeof ActionPlansResponseSchema>;

    console.log('=== Generated Action Plans ===');
    console.log('Plans count:', object.plans.length);
    object.plans.forEach(p => {
      console.log(`- [${p.type}] ${p.title}`);
      console.log(`  Actions: ${p.actions.length}`);
    });
    console.log('==============================');

    return object.plans as ActionPlan[];
  } catch (error) {
    console.error('Failed to generate action plans:', error);
    throw new Error('アクションプランの生成に失敗しました');
  }
}

