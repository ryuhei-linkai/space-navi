# ピラミッドビュー機能 実装概要

## 🎯 実装済み

### ✅ バックエンド（完了）
1. **型定義** (`lib/agents/pyramid-types.ts`)
   - PyramidNode, PyramidEdge, Pyramid
   - PyramidGenerationContext
   - WorkflowMappingContext, TaskMapping

2. **ピラミッド生成エージェント** (`lib/agents/pyramid-generation-agent.ts`)
   - MECE原則に基づく目的の分解
   - 3層構造（Level 0: 大目的, Level 1: 中間要素, Level 2: 小要素）
   - gpt-5-mini使用、Structured Output

3. **ワークフロー紐付けエージェント** (`lib/agents/workflow-mapping-agent.ts`)
   - 各タスクがピラミッドのどの要素に貢献するか判定
   - 直接貢献・間接貢献・支援タスクの分類
   - gpt-5-mini使用

4. **APIエンドポイント**
   - `/api/navi/pyramid-gen` - ピラミッド生成
   - `/api/navi/workflow-mapping` - ワークフロー紐付け

---

## 🚧 実装必要（フロントエンド）

### 1. ピラミッドノードコンポーネント
```typescript
// ピラミッドの各要素を表示するカスタムノード
function PyramidElementNode({ data, id }: { data: any; id: string }) {
  // Level 0: 大目的 - 最上部、大きめ、ポラリスブルー
  // Level 1: 中間要素 - 中央、通常サイズ、ブルー
  // Level 2: 小要素 - 下部、小さめ、ライトブルー
  // 編集・削除機能付き
}
```

### 2. ワークフロータスクノード（ピラミッドビュー用）
```typescript
// ピラミッドビューでワークフロータスクを表示
function WorkflowTaskNodeInPyramid({ data, id }: { data: any; id: string }) {
  // グレーの小さなノード
  // 紐付けられたピラミッド要素への接続線
}
```

### 3. 状態管理（WorkflowEditorContent内に追加）
```typescript
// ビュー切り替え
const [currentView, setCurrentView] = useState<'workflow' | 'pyramid'>('workflow');

// ピラミッドデータ
const [pyramid, setPyramid] = useState<Pyramid | null>(null);
const [isPyramidGenerating, setIsPyramidGenerating] = useState(false);

// ピラミッドノード・エッジ（ReactFlow用）
const [pyramidNodes, setPyramidNodes] = useNodesState([]);
const [pyramidEdges, setPyramidEdges] = useNodesState([]);

// ワークフロー紐付け
const [isMappingWorkflow, setIsMappingWorkflow] = useState(false);
const [taskMappings, setTaskMappings] = useState<TaskMapping[]>([]);
```

### 4. API呼び出し関数
```typescript
// ピラミッド生成
const handleGeneratePyramid = async () => {
  setIsPyramidGenerating(true);
  try {
    const response = await fetch('/api/navi/pyramid-gen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        objective: workflow.objectiveAndOutcome.objective,
        outcomes: workflow.objectiveAndOutcome.outcomes,
        role: context.role,
      }),
    });
    const data = await response.json();
    setPyramid(data.pyramid);
    
    // ReactFlowノードに変換
    const pyramidReactFlowNodes = data.pyramid.nodes.map((node) => ({...}));
    const pyramidReactFlowEdges = data.pyramid.edges.map((edge) => ({...}));
    
    setPyramidNodes(pyramidReactFlowNodes);
    setPyramidEdges(pyramidReactFlowEdges);
    
    // ビューを切り替え
    setCurrentView('pyramid');
  } catch (error) {
    console.error('Pyramid generation error:', error);
  } finally {
    setIsPyramidGenerating(false);
  }
};

// ワークフロー紐付け
const handleMapWorkflow = async () => {
  setIsMappingWorkflow(true);
  try {
    const workflowTasks = nodes.map((node) => ({
      id: node.id,
      label: node.data.label,
      description: node.data.description,
    }));
    
    const response = await fetch('/api/navi/workflow-mapping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pyramid: pyramid,
        workflowTasks: workflowTasks,
      }),
    });
    const data = await response.json();
    setTaskMappings(data.mappingResult.mappings);
    
    // ピラミッドビューにワークフロータスクノードを追加
    const taskNodes = workflowTasks.map((task, idx) => ({...}));
    const mappingEdges = data.mappingResult.mappings.flatMap((mapping) => 
      mapping.mappedToPyramidNodeIds.map((pyramidNodeId) => ({...}))
    );
    
    setPyramidNodes((prev) => [...prev, ...taskNodes]);
    setPyramidEdges((prev) => [...prev, ...mappingEdges]);
  } catch (error) {
    console.error('Workflow mapping error:', error);
  } finally {
    setIsMappingWorkflow(false);
  }
};
```

### 5. UI変更

#### A. ビュー切り替えボタン（画面右上）
```typescript
<div className="absolute top-4 right-4 z-10 flex gap-2">
  <div className="bg-white rounded-lg shadow-md border border-gray-200 p-1 flex gap-1">
    <Button
      onClick={() => setCurrentView('workflow')}
      size="sm"
      variant={currentView === 'workflow' ? 'default' : 'outline'}
      className={currentView === 'workflow' ? 'bg-black hover:bg-gray-800' : ''}
    >
      ワークフロービュー
    </Button>
    <Button
      onClick={() => setCurrentView('pyramid')}
      size="sm"
      variant={currentView === 'pyramid' ? 'default' : 'outline'}
      className={currentView === 'pyramid' ? 'bg-blue-600 hover:bg-blue-700' : ''}
      disabled={!pyramid}
    >
      <Target className="h-4 w-4 mr-1" />
      ピラミッドビュー
    </Button>
  </div>
  {/* 既存のノード追加・整理ボタン */}
</div>
```

#### B. 左サイドバーのボタン追加
```typescript
{/* 既存の「AI活用法を見る」ボタンの後に */}
<Button
  onClick={handleGeneratePyramid}
  disabled={isPyramidGenerating || isProcessing}
  variant="outline"
  className="w-full rounded-full border-blue-600 text-blue-600 hover:bg-blue-50"
>
  {isPyramidGenerating ? (
    <>
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      生成中...
    </>
  ) : (
    <>
      <Target className="mr-2 h-4 w-4" />
      ピラミッドビューを生成
    </>
  )}
</Button>

{/* ピラミッドビューが生成済みの場合のみ表示 */}
{pyramid && currentView === 'pyramid' && (
  <Button
    onClick={handleMapWorkflow}
    disabled={isMappingWorkflow}
    variant="outline"
    className="w-full rounded-full border-blue-600 text-blue-600 hover:bg-blue-50"
  >
    {isMappingWorkflow ? (
      <>
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        紐付け中...
      </>
    ) : (
      <>
        <Link className="mr-2 h-4 w-4" />
        ワークフローと紐付け
      </>
    )}
  </Button>
)}
```

#### C. ReactFlowキャンバスの切り替え
```typescript
{/* メインエリア */}
<div className="flex-1 relative">
  {/* ビュー切り替えボタン */}
  {/* ... */}
  
  {currentView === 'workflow' ? (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      nodeTypes={nodeTypes}
      fitView
    >
      <Controls />
      <MiniMap />
      <Background variant={BackgroundVariant.Dots} />
    </ReactFlow>
  ) : (
    <ReactFlow
      nodes={pyramidNodes}
      edges={pyramidEdges}
      onNodesChange={onPyramidNodesChange}
      onEdgesChange={onPyramidEdgesChange}
      nodeTypes={pyramidNodeTypes}
      fitView
    >
      <Controls />
      <MiniMap />
      <Background variant={BackgroundVariant.Dots} />
    </ReactFlow>
  )}
</div>
```

---

## 🎨 カラートンマナ

### ポラリスブルー（NAVIモード）
- **Level 0（大目的）**: `bg-blue-600 text-white` - 濃いブルー
- **Level 1（中間要素）**: `bg-blue-100 border-blue-600` - 明るいブルー
- **Level 2（小要素）**: `bg-blue-50 border-blue-400` - 薄いブルー
- **接続線**: `stroke: '#0066cc'` - ブルー
- **ボタン**: `bg-blue-600 hover:bg-blue-700` - ブルー

### ワークフロータスク（ピラミッドビュー内）
- **背景**: `bg-gray-100 border-gray-400` - グレー
- **接続線**: `stroke: '#9ca3af', strokeDasharray: '5,5'` - 点線グレー

---

## 📝 実装上の注意点

1. **ノードの配置**: ピラミッド構造なので、上から下へ階層的に配置
2. **編集機能**: ピラミッドノードも編集・削除可能にする（ワークフロータスクと同様）
3. **自動レイアウト**: dagreを使って綺麗に配置
4. **接続線の種類**:
   - ピラミッド内の親子関係: 実線
   - ワークフロータスク → ピラミッド要素: 点線

---

## 🚀 次のステップ

この設計で進めてよろしいでしょうか？
承認いただければ、UIの実装を完成させます。

