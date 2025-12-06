// Note: server-only は削除（ワーカースクリプトとの互換性のため）
import { Agent, run } from '@openai/agents';
import { z } from 'zod';
import { Pyramid, WorkflowMappingResult } from './pyramid-types';

// Zodスキーマ定義
const TaskMappingSchema = z.object({
  taskId: z.string(),
  taskLabel: z.string(),
  mappedToPyramidNodeIds: z.array(z.string()),
  reasoning: z.string(),
});

const WorkflowMappingResultSchema = z.object({
  mappings: z.array(TaskMappingSchema),
});

// マッピング用の簡易タスク型（positionは不要）
interface WorkflowTaskForMapping {
  id: string;
  label: string;
  description: string;
}

interface MappingContext {
  workflowTasks: WorkflowTaskForMapping[];
  pyramid: Pyramid;
}

/**
 * ワークフローの各タスクをピラミッドの要素に紐付ける
 * OpenAI Agents SDK + Structured Outputsを使用
 */
export async function mapWorkflowToPyramid(
  context: MappingContext
): Promise<WorkflowMappingResult> {
  try {
    const { workflowTasks, pyramid } = context;

    console.log('=== Workflow Mapping (Agents SDK) ===');
    console.log('Pyramid nodes:', pyramid.nodes?.length);
    console.log('Workflow tasks:', workflowTasks?.length);
    console.log('=====================================');

    if (!pyramid?.nodes || !workflowTasks) {
      throw new Error('Invalid input data for mapping');
    }

    // ピラミッドのノード情報をテキスト化（親子関係も含める）
    const pyramidText = pyramid.nodes
      .map((n) => {
        const children = pyramid.nodes.filter(child => child.parentId === n.id).map(c => c.id);
        const hasChildren = children.length > 0;
        return `ID: ${n.id}, レベル: ${n.level}, 要素: ${n.label}, 説明: ${n.description}, 子要素あり: ${hasChildren}`;
      })
      .join('\n');

    // ワークフローのタスク情報をテキスト化
    const workflowText = workflowTasks
      .map((n) => `ID: ${n.id}, タスク: ${n.label}, 詳細: ${n.description}`)
      .join('\n');

    const prompt = `
あなたは業務分析コンサルタントです。以下の「日々のタスク（ワークフロー）」が、「仕事の目的（ピラミッド）」のどの要素に貢献しているかを分析し、紐付けてください。

# ピラミッド構造（仕事の目的分解）
${pyramidText}

# ワークフロー（日々のタスク）
${workflowText}

# 指示
各ワークフロータスクについて、最も関連性の高いピラミッド要素を1〜2個選び、紐付けてください。

## 紐付けの絶対ルール（重要）
1. **末端の要素にのみ紐付けること**: 
   - 子要素（Level 2）を持つ親要素（Level 1）には**絶対に紐付けないでください**。
   - その親要素に紐付けたい場合は、その下の**最も適切な子要素（Level 2）**を選んでください。
   - Level 1の要素に紐付けてよいのは、その要素が子要素を持たない場合のみです。

2. **Level 0（大目的）禁止**:
   - Level 0には絶対に紐付けないでください。

# 判定基準
- タスクの実行が、その要素の達成に直接寄与するか
- タスクの内容が、その要素の定義に含まれるか

# 出力要件
各タスクについて以下を出力してください：
- **taskId**: タスクのID
- **taskLabel**: タスク名
- **mappedToPyramidNodeIds**: 紐付けたピラミッド要素のIDリスト
- **reasoning**: 紐付けの理由

# 出力形式
JSON形式で出力してください（スキーマに従う）
    `.trim();

    const mappingAgent = new Agent({
      name: 'WorkflowMapper',
      instructions: 'あなたは業務分析コンサルタントです。タスクと目的の関連性を分析し、必ず末端の要素（Level 2優先）にマッピングを行います。',
      model: 'gpt-5-mini',
      outputType: WorkflowMappingResultSchema, // Structured Outputsを有効化
    });

    const result = await run(mappingAgent, prompt);

    // outputTypeを指定した場合、finalOutputは既にパースされたオブジェクト
    const object = result.finalOutput as z.infer<typeof WorkflowMappingResultSchema>;

    console.log('=== Generated Mappings ===');
    console.log('Count:', object.mappings.length);
    console.log('Sample:', JSON.stringify(object.mappings[0], null, 2));
    console.log('==========================');

    return object;
  } catch (error) {
    console.error('Failed to map workflow to pyramid:', error);
    throw new Error('ワークフロー紐付けに失敗しました');
  }
}
