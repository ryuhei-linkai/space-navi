// Note: server-only は削除（ワーカースクリプトとの互換性のため）
import { Agent, run } from '@openai/agents';
import { z } from 'zod';
import { AIUsageGenerationContext, AIUsageSuggestion } from './usage-types';
import { searchUseCasesTool, searchAiToolsTool } from './rag-tools';

// Zodスキーマ定義（引用情報付き）
const AIUsageSuggestionSchema = z.object({
  id: z.string(),
  targetNodeIds: z.array(z.string()),
  title: z.string(),
  description: z.string(),
  tool: z.string(),
  effect: z.string(),
  // 🆕 引用情報
  referencedUseCases: z.array(z.object({
    id: z.number(),
    title: z.string(),
    relevanceScore: z.number().optional(),
  })).optional().describe('参考にしたユースケースのID・タイトル・関連度'),
  referencedTools: z.array(z.object({
    id: z.number(),
    name: z.string(),
    assetType: z.string(),
    iconUrl: z.string().nullable(),
  })).describe('使用するツールのID・名前・アイコンURL'),
});

const AIUsageResponseSchema = z.object({
  suggestions: z.array(AIUsageSuggestionSchema),
});

/**
 * ワークフローとヒアリング結果からAI活用提案を生成（RAG対応版）
 * OpenAI Agents SDK + Structured Outputs + Function Calling (RAG)
 */
export async function generateAIUsageSuggestions(
  context: AIUsageGenerationContext
): Promise<AIUsageSuggestion[]> {
  try {
    console.log('=== AI Usage Generation with RAG (Agents SDK) ===');
    console.log('Nodes count:', context.workflowNodes.length);
    console.log('Hearing:', context.hearingResponses);
    console.log('================================================');

    // ノード情報をテキスト化
    const nodesText = context.workflowNodes
      .map((n) => `ID: ${n.id}, タスク: ${n.label}, 詳細: ${n.description}`)
      .join('\n');

    // ヒアリング情報をテキスト化
    const hearingText = Object.entries(context.hearingResponses)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');

    const prompt = `
あなたはAI導入コンサルタントです。ユーザーのワークフローとヒアリング結果を分析し、具体的なAI活用方法を提案してください。

# ワークフロー（日々のタスク）
${nodesText}

# ヒアリング結果（要望・環境）
${hearingText}

# あなたの使えるツール
1. **search_use_cases**: ユースケース広場から類似事例を検索
   - タスクに関連する実例・手順・プロンプト例を取得できます
   - 必ず検索して、参考にしてください

2. **search_ai_tools**: AIツール広場から最適なツールを検索
   - タスクに適したAIツール・サービス・モデルを取得できます
   - 必ず検索して、実在するツールを提案してください

# タスク（重要）
1. まずワークフローの各タスクを分析
2. **必ず search_use_cases を使って**関連する事例を検索
3. **必ず search_ai_tools を使って**最適なツールを検索
4. 検索結果を参考にして、3〜5個の具体的な活用提案を生成

# 提案の要件
1. **対象ノードの特定**: どのタスク（ノードID）に対する提案かを必ず指定
2. **具体的なツール**: 検索で見つかった実在のツールを提案（ツールID、名前、アイコンURLを含める）
3. **具体的な活用法**: 「ChatGPTに〇〇のプロンプトを入力して××を作成させる」のように具体的に
4. **効果の明示**: 時間短縮、品質向上などのメリットを簡潔に
5. **引用情報**: 参考にしたユースケースのIDとタイトルを含める

# 重要な注意事項
- **架空のツールを提案しない**: 必ず search_ai_tools で検索して、実在するツールのみを提案
- **ユースケースを引用**: search_use_cases で見つかった事例を参考にして、そのIDを記録
- **アイコンURLを含める**: referencedTools には必ず id, name, assetType, iconUrl を含める
    `.trim();

    // エージェント作成（RAGツール統合）
    const usageAgent = new Agent({
      name: 'AIUsageGeneratorWithRAG',
      instructions: `
あなたはAI導入コンサルタントです。

# あなたの役割
ユーザーのワークフローを分析し、各タスクに対するAI活用方法を提案します。
提案には必ず実在するツールと参考事例を含めてください。

# 使用可能なツール
- search_use_cases: ユースケース広場から事例検索
- search_ai_tools: AIツール広場からツール検索

# 重要な指示
1. 必ずツールを使って検索してから提案を作成
2. 架空のツールを提案しない（検索で見つかったツールのみ）
3. 参考にしたユースケースとツールのIDを必ず記録
4. ツールには必ず id, name, assetType, iconUrl を含める
      `.trim(),
      model: 'gpt-5-mini',
      tools: [searchUseCasesTool, searchAiToolsTool],
      outputType: AIUsageResponseSchema, // Structured Outputsを有効化
    });

    const result = await run(usageAgent, prompt);

    // outputTypeを指定した場合、finalOutputは既にパースされたオブジェクト
    const object = result.finalOutput as z.infer<typeof AIUsageResponseSchema>;

    console.log('=== Generated Suggestions (RAG) ===');
    console.log('Count:', object.suggestions.length);
    object.suggestions.forEach(s => {
      console.log(`- ${s.title}`);
      console.log(`  Referenced Use Cases: ${s.referencedUseCases?.length || 0}`);
      console.log(`  Referenced Tools: ${s.referencedTools?.length || 0}`);
    });
    console.log('===================================');

    return object.suggestions as AIUsageSuggestion[];
  } catch (error) {
    console.error('Failed to generate AI usage suggestions:', error);
    throw new Error('AI活用提案の生成に失敗しました');
  }
}
