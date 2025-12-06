// Note: server-only は削除（ワーカースクリプトとの互換性のため）
import { Agent, run } from '@openai/agents';
import { z } from 'zod';
import { Pyramid, PyramidGenerationContext } from './pyramid-types';

// Zodスキーマ定義
const PyramidNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string(),
  level: z.number(),
  position: z.object({
    x: z.number(),
    y: z.number(),
  }),
  parentId: z.string().nullable(),
});

const PyramidEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
});

const PyramidSchema = z.object({
  topObjective: z.string(),
  nodes: z.array(PyramidNodeSchema),
  edges: z.array(PyramidEdgeSchema),
});

/**
 * ピラミッドビュー生成エージェント
 * 大目的をMECEで分解し、階層構造を生成
 * OpenAI Agents SDK + Structured Outputsを使用
 */
export async function generatePyramid(
  context: PyramidGenerationContext
): Promise<Pyramid> {
  try {
    console.log('=== Pyramid Generation (Agents SDK) ===');
    console.log('Objective:', context.objective);
    console.log('Outcomes:', context.outcomes);
    console.log('=======================================');

    const { objective, outcomes, role } = context;

    const prompt = `
あなたは戦略コンサルタントです。以下の仕事の目的を、**MECE（Mutually Exclusive, Collectively Exhaustive）の原則**に従って、実行可能な要素に分解してください。

# 入力情報
- **大目的（仕事の目的）**: ${objective}
- **追っている成果・KPI**: ${outcomes.join(', ')}
- **役職**: ${role}

# 出力要件

## MECEの原則
- **Mutually Exclusive（相互排他）**: 各要素は重複しない
- **Collectively Exhaustive（全体網羅）**: 全ての要素が大目的を100%カバー

## ピラミッド構造

### Level 0: 大目的（トップノード）
- **id**: "pyramid_0"
- **label**: 大目的をそのまま（またはより簡潔に）
- **description**: 大目的の詳細説明
- **level**: 0
- **position**: { x: 400, y: 50 }（画面中央上部）

### Level 1: 中間要素（MECE分解）
大目的を達成するために必要な **3〜5個** の主要な要素に分解してください。

**分解の例**:
- 「売上を上げる」 → 「商談数を増やす」「受注率を上げる」「LTV（顧客生涯価値）を上げる」
- 「顧客満足度を高める」 → 「品質を向上させる」「サポート体制を強化する」「価格満足度を高める」
- 「業務効率を改善する」 → 「作業時間を削減する」「ミスを減らす」「自動化を進める」

各ノード:
- **id**: "pyramid_1_1", "pyramid_1_2", "pyramid_1_3"...
- **label**: 簡潔な要素名（5〜10文字）
- **description**: その要素が大目的にどう貢献するか（2〜3文）
- **level**: 1
- **position**: 横に均等配置
  - 3個の場合: { x: 200, y: 250 }, { x: 400, y: 250 }, { x: 600, y: 250 }
  - 4個の場合: { x: 150, y: 250 }, { x: 300, y: 250 }, { x: 450, y: 250 }, { x: 600, y: 250 }
  - 5個の場合: { x: 100, y: 250 }, { x: 250, y: 250 }, { x: 400, y: 250 }, { x: 550, y: 250 }, { x: 700, y: 250 }
- **parentId**: "pyramid_0"

### Level 2: 小要素（オプション・必要な場合のみ）
Level 1の各要素をさらに分解する必要がある場合、2〜4個の小要素に分解してください。

各ノード:
- **id**: "pyramid_2_1_1", "pyramid_2_1_2"...（親のIDを反映）
- **label**: より具体的な要素名
- **description**: 詳細説明
- **level**: 2
- **position**: 親ノードの真下、横に均等配置
  - 親が { x: 200, y: 250 } で子が2個の場合:
    - { x: 150, y: 450 }, { x: 250, y: 450 }
- **parentId**: 親ノードのID（例: "pyramid_1_1"）

**Level 2 は必須ではありません。Level 1 で十分に具体的であれば、Level 2 は省略可能です。**

## エッジ（親子関係）
全ての親子関係をエッジで接続してください。

- **id**: "edge_[親ID]_[子ID]" の形式
- **source**: 親ノードのID
- **target**: 子ノードのID

## 重要な注意事項
1. **MECE原則を厳守**: 要素の重複や漏れがないように
2. **バランス**: 各Level 1要素が同程度の重要度を持つように
3. **具体性**: 抽象的すぎず、実行可能なレベルまで分解
4. **役職に適合**: その役職の人が実際にコントロールできる要素に
5. **成果と整合**: 提示された成果・KPIと矛盾しないように
    `.trim();

    const pyramidAgent = new Agent({
      name: 'PyramidGenerator',
      instructions: 'あなたは戦略コンサルタントです。仕事の目的をMECEに分解し、階層構造を生成します。',
      model: 'gpt-5-mini',
      outputType: PyramidSchema, // Structured Outputsを有効化
    });

    const result = await run(pyramidAgent, prompt);

    // outputTypeを指定した場合、finalOutputは既にパースされたオブジェクト
    const object = result.finalOutput as Pyramid;

    console.log('=== Generated Pyramid ===');
    console.log('Top Objective:', object.topObjective);
    console.log('Nodes count:', object.nodes.length);
    console.log('Edges count:', object.edges.length);
    console.log('Level 0 nodes:', object.nodes.filter((n) => n.level === 0).length);
    console.log('Level 1 nodes:', object.nodes.filter((n) => n.level === 1).length);
    console.log('Level 2 nodes:', object.nodes.filter((n) => n.level === 2).length);
    console.log('==========================');

    return object;
  } catch (error) {
    console.error('Failed to generate pyramid:', error);
    throw new Error('ピラミッドビューの生成に失敗しました');
  }
}
