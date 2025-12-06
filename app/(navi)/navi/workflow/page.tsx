'use client';

import { useState, useCallback, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  NodeTypes,
  BackgroundVariant,
  Handle,
  Position,
  useReactFlow,
  ReactFlowProvider,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import dagre from 'dagre';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowRight, Loader2, Edit2, Check, Plus, Trash2, Grid3x3, Sparkles, Lightbulb, CheckCircle2, ChevronDown, ChevronUp, Target, Link } from 'lucide-react';
import type { Workflow } from '@/lib/agents/workflow-types';
import { USAGE_HEARING_SCENARIO } from '@/lib/agents/usage-hearing-scenario';
import type { AIUsageSuggestion } from '@/lib/agents/usage-types';
import type { Pyramid, PyramidNode as PyramidNodeType } from '@/lib/agents/pyramid-types';

// ピラミッドノード（カスタム）
function PyramidElementNode({ data, id }: { data: any; id: string }) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data.label);
  const [description, setDescription] = useState(data.description);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSave = () => {
    data.onUpdate?.(id, { label, description });
    setIsEditing(false);
  };

  const handleDelete = () => {
    if (confirm('この要素を削除しますか？')) {
      data.onDelete?.(id);
    }
  };

  // Level別のスタイル
  const getStyleByLevel = () => {
    switch (data.level) {
      case 0: // 大目的
        return {
          gradient: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
          text: 'text-white',
          border: 'border-blue-600',
          width: 'w-[300px]',
        };
      case 1: // 中間要素
        return {
          gradient: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)',
          text: 'text-gray-900',
          border: 'border-blue-500',
          width: 'w-[250px]',
        };
      case 2: // 小要素
        return {
          gradient: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)',
          text: 'text-gray-900',
          border: 'border-blue-400',
          width: 'w-[200px]',
        };
      default:
        return {
          gradient: 'white',
          text: 'text-gray-900',
          border: 'border-gray-300',
          width: 'w-[250px]',
        };
    }
  };

  const style = getStyleByLevel();

  return (
    <div 
      className={`${style.text} border-2 ${style.border} rounded-lg shadow-lg p-3 ${style.width} relative transition-all duration-300 ${
        isExpanded ? 'h-auto' : 'h-[120px]'
      }`}
      style={{ background: style.gradient }}
    >
      <Handle type="target" position={Position.Top} className="w-3 h-3 !bg-blue-500" />
      
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          {isEditing ? (
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full font-semibold text-sm border rounded px-1 text-gray-900 bg-white"
            />
          ) : (
            <h3 className={`font-semibold text-sm ${data.level === 0 ? 'text-lg' : ''}`}>
              {data.label}
            </h3>
          )}
        </div>
        
        {!isEditing && (
          <div className="flex gap-1 ml-2">
            <button onClick={() => setIsEditing(true)} className={`p-1 hover:bg-black/10 rounded ${data.level === 0 ? 'text-white' : 'text-gray-500'}`}>
              <Edit2 className="h-3 w-3" />
            </button>
            <button onClick={handleDelete} className="p-1 hover:bg-red-100 rounded text-red-500">
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {isEditing ? (
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full text-xs text-gray-900 bg-white border rounded px-2 py-1 mb-2"
          rows={3}
        />
      ) : (
        <p className={`text-xs ${data.level === 0 ? 'text-white/90' : 'text-gray-700'} mb-2 ${isExpanded ? '' : 'line-clamp-2'}`}>
          {data.description}
        </p>
      )}

      {/* 展開ボタン */}
      {!isEditing && (
        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className={`absolute bottom-2 left-1/2 -translate-x-1/2 p-1 hover:bg-black/10 rounded-full transition-colors ${
            data.level === 0 ? 'text-white' : 'text-gray-500'
          }`}
        >
          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      )}

      {/* 編集モードのアクション */}
      {isEditing && (
        <div className="flex gap-2 mt-2">
          <button onClick={handleSave} className="flex-1 bg-black text-white text-xs py-1 rounded">保存</button>
          <button onClick={() => setIsEditing(false)} className="flex-1 bg-gray-200 text-gray-700 text-xs py-1 rounded">キャンセル</button>
        </div>
      )}
      {/* 親子関係用のsourceハンドル */}
      <Handle type="source" position={Position.Bottom} id="bottom-source" className="w-3 h-3 !bg-blue-500" />
      
      {/* タスクからの紐付け用のtargetハンドル（下部） */}
      <Handle type="target" position={Position.Bottom} id="bottom-target" className="w-3 h-3 !bg-gray-500" style={{ left: '20%' }} />
    </div>
  );
}

// ワークフロータスクノード（ピラミッドビュー用・小型）
function WorkflowTaskNodeInPyramid({ data, id }: { data: any; id: string }) {
  // AI統合済みかどうか
  const isIntegrated = !!data.aiSuggestion;

  return (
    <div className={`${isIntegrated ? 'bg-yellow-50 border-yellow-400' : 'bg-white border-gray-300'} border-2 rounded-lg shadow-md p-2 w-[180px] relative`}>
      <Handle type="source" position={Position.Top} className={`w-2 h-2 ${isIntegrated ? '!bg-yellow-500' : '!bg-gray-500'}`} />
      
      <div className="flex items-center gap-1 mb-1">
        {isIntegrated ? <Sparkles className="h-3 w-3 text-yellow-600" /> : <span className="text-xs">📋</span>}
        <h4 className={`font-semibold text-xs line-clamp-1 ${isIntegrated ? 'text-yellow-900' : 'text-gray-900'}`}>{data.label}</h4>
      </div>
      <p className="text-[10px] text-gray-600 line-clamp-2">{data.description}</p>
      
      {isIntegrated && (
        <div className="mt-1 pt-1 border-t border-yellow-200">
          <p className="text-[9px] text-yellow-700 font-medium line-clamp-1">
            ✨ {data.aiSuggestion.title}
          </p>
        </div>
      )}
      
      {data.mappedToPyramidNodeIds && data.mappedToPyramidNodeIds.length > 0 && (
        <div className={`mt-1 pt-1 border-t ${isIntegrated ? 'border-yellow-200' : 'border-gray-300'}`}>
          <span className="text-[9px] text-gray-500">紐付け: {data.mappedToPyramidNodeIds.length}個</span>
        </div>
      )}
    </div>
  );
}

// AI活用提案ノード（カスタム）
function AISuggestionNode({ data, id }: { data: any; id: string }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className={`bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-400 rounded-lg shadow-lg p-3 w-[250px] relative group transition-all duration-300 ${
      isExpanded ? 'h-auto' : 'h-[180px]'
    }`}>
      <div className="flex items-center gap-2 mb-2 border-b border-orange-300 pb-1">
        <div className="p-1 bg-orange-200 rounded">
          <Sparkles className="h-3 w-3 text-orange-700" />
        </div>
        <span className="font-bold text-xs text-orange-800">AI活用提案</span>
      </div>
      <h4 className="font-bold text-sm text-gray-900 mb-1 line-clamp-1">{data.title}</h4>
      <div className={`text-xs text-gray-700 mb-2 overflow-hidden ${isExpanded ? '' : 'line-clamp-2'}`}>
        {data.description}
      </div>
      
      {/* ツールアイコン表示 */}
      {data.referencedTools && data.referencedTools.length > 0 && (
        <div className="flex items-center gap-1 mb-2 flex-wrap">
          {data.referencedTools.slice(0, 3).map((tool: any) => (
            <div key={tool.id} className="flex items-center gap-1 bg-white rounded px-1.5 py-0.5 border border-orange-200">
              {tool.iconUrl ? (
                <img 
                  src={tool.iconUrl} 
                  alt={tool.name}
                  className="w-3 h-3 object-contain rounded"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <span className="text-[10px]">🛠</span>
              )}
              <span className="text-[10px] font-medium text-gray-700">{tool.name}</span>
            </div>
          ))}
          {data.referencedTools.length > 3 && (
            <span className="text-[10px] text-gray-500">+{data.referencedTools.length - 3}</span>
          )}
        </div>
      )}
      
      {/* ツール名のフォールバック（referencedToolsがない場合） */}
      {(!data.referencedTools || data.referencedTools.length === 0) && data.tool && (
        <div className="text-[10px] bg-white bg-opacity-50 rounded px-1.5 py-0.5 inline-block text-gray-600 border border-orange-200 mb-2">
          🛠 {data.tool}
        </div>
      )}

      {/* 展開ボタン */}
      <button 
        onClick={(e) => {
          e.stopPropagation();
          setIsExpanded(!isExpanded);
        }}
        className="absolute bottom-2 left-1/2 -translate-x-1/2 p-1 hover:bg-orange-100 rounded-full text-orange-600 transition-colors"
      >
        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {/* アクションボタン */}
      <div className={`flex justify-end gap-2 mt-1 absolute right-2 ${isExpanded ? 'bottom-2' : 'bottom-8'}`}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            // グローバルチャットサイドバーにイベントを通知
            const event = new CustomEvent('add-ai-suggestion', { detail: data });
            window.dispatchEvent(event);
          }}
          className="p-1.5 bg-white rounded-full border border-orange-300 hover:bg-orange-100 text-orange-600 shadow-sm transition-colors"
          title="AIとチャットする"
        >
          <Sparkles className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            data.onAccept?.(id, data);
          }}
          className="p-1.5 bg-orange-500 rounded-full border border-orange-600 hover:bg-orange-600 text-white shadow-sm transition-colors"
          title="提案を採用して統合"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
      </div>
      
      {/* 接続用ハンドル */}
      <Handle type="source" position={Position.Left} id="left-source" className="w-3 h-3 !bg-orange-500" style={{ top: '50%' }} />
    </div>
  );
}

// カスタムノードコンポーネント（タスク）
function WorkflowTaskNode({ data, id }: { data: any; id: string }) {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data.label);
  const [description, setDescription] = useState(data.description);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAIExpanded, setIsAIExpanded] = useState(false);

  const handleSave = () => {
    data.onUpdate?.(id, { label, description });
    setIsEditing(false);
  };

  const handleDelete = () => {
    if (confirm('このノードを削除しますか？')) {
      data.onDelete?.(id);
    }
  };

  // AI統合済みかどうか
  const isIntegrated = !!data.aiSuggestion;

  return (
    <div className={`border-2 rounded-lg shadow-md hover:shadow-lg transition-all w-[250px] relative ${
      isIntegrated ? 'bg-orange-50 border-orange-400' : 'bg-white border-gray-300'
    } ${isExpanded ? 'h-auto' : 'h-[140px]'}`}>
      <Handle type="target" position={Position.Top} className={`w-3 h-3 ${isIntegrated ? '!bg-orange-500' : '!bg-blue-500'}`} />
      <Handle type="source" position={Position.Right} id="right-source" className="w-2 h-2 !bg-gray-400" style={{ top: '30%' }} />
      <Handle type="target" position={Position.Right} id="right-target" className="w-2 h-2 !bg-orange-500" style={{ top: '70%' }} />
      <Handle type="target" position={Position.Left} id="left" className="w-2 h-2 !bg-gray-400" style={{ top: '50%' }} />
      
      <div className="p-3 h-full flex flex-col">
        {/* ヘッダー部分 */}
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2 flex-1">
            {isIntegrated && <Sparkles className="h-4 w-4 text-orange-600 flex-shrink-0" />}
            {isEditing ? (
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full font-semibold text-sm border rounded px-1"
              />
            ) : (
              <h3 className={`font-semibold text-sm line-clamp-1 ${isIntegrated ? 'text-orange-900' : 'text-gray-900'}`}>
                {data.label}
              </h3>
            )}
          </div>
          
          <div className="flex gap-1 ml-2">
            {!isEditing && (
              <>
                <button onClick={() => setIsEditing(true)} className="p-1 hover:bg-black/5 rounded text-gray-500">
                  <Edit2 className="h-3 w-3" />
                </button>
                <button onClick={handleDelete} className="p-1 hover:bg-red-100 rounded text-red-500">
                  <Trash2 className="h-3 w-3" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* 説明文 */}
        {isEditing ? (
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full text-xs text-gray-600 border rounded px-2 py-1 mb-2 flex-1"
            rows={3}
          />
        ) : (
          <p className={`text-xs text-gray-600 mb-2 ${isExpanded ? '' : 'line-clamp-3'}`}>{data.description}</p>
        )}

        {/* 展開ボタン */}
        {!isEditing && (
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="mx-auto p-1 hover:bg-gray-100 rounded-full text-gray-400 transition-colors mt-auto"
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        )}

        {/* AI活用提案（統合時のみ表示） */}
        {isIntegrated && isExpanded && (
          <div className="mt-2 pt-2 border-t border-orange-200">
            <div className="flex items-center justify-between cursor-pointer" onClick={() => setIsAIExpanded(!isAIExpanded)}>
              <span className="text-xs font-bold text-orange-700">AI活用プラン</span>
              {isAIExpanded ? <ChevronUp className="h-3 w-3 ml-0.5 text-orange-600" /> : <ChevronDown className="h-3 w-3 ml-0.5 text-orange-600" />}
            </div>
            
            {isAIExpanded && (
              <div className="mt-2 text-xs text-gray-700 bg-white/50 p-2 rounded animate-in fade-in slide-in-from-top-1">
                <p className="font-semibold mb-1">{data.aiSuggestion.title}</p>
                <p className="mb-2 whitespace-pre-wrap">{data.aiSuggestion.description}</p>
                <div className="text-[10px] text-gray-500">
                  ツール: {data.aiSuggestion.tool}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 編集モードのアクション */}
        {isEditing && (
          <div className="flex gap-2 mt-2">
            <button onClick={handleSave} className="flex-1 bg-black text-white text-xs py-1 rounded">保存</button>
            <button onClick={() => setIsEditing(false)} className="flex-1 bg-gray-200 text-gray-700 text-xs py-1 rounded">キャンセル</button>
          </div>
        )}
      </div>
      
      <Handle type="source" position={Position.Bottom} className={`w-3 h-3 ${isIntegrated ? '!bg-orange-500' : '!bg-green-500'}`} />
    </div>
  );
}

const nodeTypes: NodeTypes = {
  workflowTask: WorkflowTaskNode,
  aiSuggestion: AISuggestionNode,
  pyramidElement: PyramidElementNode,
  workflowTaskInPyramid: WorkflowTaskNodeInPyramid,
};

function WorkflowEditorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const contextParam = searchParams.get('context') || '{}';
  const { fitView } = useReactFlow();

  const [context, setContext] = useState<any>(null);
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [workflowId, setWorkflowId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  // ヒアリング状態
  const [isHearingMode, setIsHearingMode] = useState(false);
  const [hearingStep, setHearingStep] = useState(0);
  const [hearingResponses, setHearingResponses] = useState<Record<string, string>>({});
  
  // ヒアリング入力用
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [hearingTextInput, setHearingTextInput] = useState('');

  // 目的と成果の編集状態
  const [isEditingObjective, setIsEditingObjective] = useState(false);
  const [editedObjective, setEditedObjective] = useState('');
  const [isEditingOutcomes, setIsEditingOutcomes] = useState(false);
  const [editedOutcomes, setEditedOutcomes] = useState<string[]>([]);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // ピラミッドビュー用の状態
  const [currentView, setCurrentView] = useState<'workflow' | 'pyramid'>('workflow');
  const [pyramid, setPyramid] = useState<Pyramid | null>(null);
  
  // スマホ用タブ状態（ワークフロービュー、ピラミッドビュー、コントロール）
  const [mobileTab, setMobileTab] = useState<'workflow' | 'pyramid' | 'control'>('workflow');
  const [isPyramidGenerating, setIsPyramidGenerating] = useState(false);
  const [pyramidNodes, setPyramidNodes, onPyramidNodesChange] = useNodesState([]);
  const [pyramidEdges, setPyramidEdges, onPyramidEdgesChange] = useEdgesState([]);
  const [isMappingWorkflow, setIsMappingWorkflow] = useState(false);
  const [taskMappings, setTaskMappings] = useState<any[]>([]);
  
  // アクションプラン生成の状態
  const [actionPlanStatus, setActionPlanStatus] = useState<string>('not_started');
  const [isGeneratingActionPlan, setIsGeneratingActionPlan] = useState(false);
  const [aiSuggestionsData, setAiSuggestionsData] = useState<any>(null);
  
  // 保存ボタンは削除（自動保存されるため不要）

  // AI提案の統合（採用）
  const handleAcceptSuggestion = useCallback((suggestionId: string, suggestion: AIUsageSuggestion) => {
    // 1. 提案ノードを削除
    setNodes((nds) => nds.filter((n) => n.id !== suggestionId));
    
    // 2. エッジを削除
    setEdges((eds) => eds.filter((e) => e.source !== suggestionId && e.target !== suggestionId));

    // 3. 全てのターゲットノードを更新（統合状態へ）
    setNodes((nds) => nds.map((node) => {
      if (suggestion.targetNodeIds.includes(node.id)) {
        return {
          ...node,
          data: {
            ...node.data,
            aiSuggestion: suggestion, // 提案データを統合
          },
        };
      }
      return node;
    }));

    // ワークフローデータも更新（必要であれば）
    if (workflow) {
      // ...
    }
  }, [workflow, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const handleNodeDelete = useCallback(
    (nodeId: string) => {
      setNodes((nds) => nds.filter((node) => node.id !== nodeId));
      setEdges((eds) => eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
      
      if (workflow) {
        setWorkflow({
          ...workflow,
          nodes: workflow.nodes.filter((n) => n.id !== nodeId),
          edges: workflow.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
        });
      }
    },
    [setNodes, setEdges, workflow]
  );

  const handleAddNode = useCallback(() => {
    const newNodeId = `node_${Date.now()}`;
    const newNode: Node = {
      id: newNodeId,
      type: 'workflowTask',
      position: { x: 250, y: 100 },
      data: {
        id: newNodeId,
        label: '新しいタスク',
        description: 'タスクの詳細を入力してください',
        onUpdate: handleNodeUpdate, // This will be undefined initially, see fix below
        onDelete: handleNodeDelete,
      },
    };
    setNodes((nds) => [...nds, newNode]);
  }, [setNodes, handleNodeDelete]); // handleNodeUpdate is defined below, should use ref or move definition

  const handleAutoLayout = useCallback(() => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    
    dagreGraph.setGraph({ 
      rankdir: 'TB', 
      nodesep: 100, 
      ranksep: 150,
      marginx: 50,
      marginy: 50,
    });

    nodes.forEach((node) => {
      // AI提案ノードとタスクノードでサイズを変える
      const width = node.type === 'aiSuggestion' ? 250 : 250;
      const height = node.type === 'aiSuggestion' ? 150 : 100;
      dagreGraph.setNode(node.id, { width, height });
    });

    edges.forEach((edge) => {
      dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    setNodes((nds) => {
      return nds.map((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        
        // 安全策
        if (!nodeWithPosition) {
          return node;
        }

        // AI提案ノードの場合、ターゲットノードの右側に配置するように位置を上書き
        if (node.type === 'aiSuggestion') {
          const suggestionData = node.data as AIUsageSuggestion;
          const targetId = suggestionData.targetNodeIds?.[0];
          if (targetId) {
            const targetPos = dagreGraph.node(targetId);
            if (targetPos) {
              return {
                ...node,
                position: {
                  x: targetPos.x + 200, // ターゲットの右側に配置（オフセット調整）
                  y: targetPos.y - 75,  // 高さは合わせる
                },
              };
            }
          }
        }

        return {
          ...node,
          position: {
            x: nodeWithPosition.x - 125,
            y: nodeWithPosition.y - 50,
          },
        };
      });
    });
    
    setTimeout(() => {
      fitView({ padding: 0.2, duration: 800 });
    }, 100);
  }, [nodes, edges, setNodes, fitView]);

  const handleNodeUpdate = useCallback(
    (nodeId: string, newData: { label: string; description: string }) => {
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === nodeId) {
            return {
              ...node,
              data: {
                ...node.data,
                label: newData.label,
                description: newData.description,
              },
            };
          }
          return node;
        })
      );

      if (workflow) {
        setWorkflow({
          ...workflow,
          nodes: workflow.nodes.map((n) =>
            n.id === nodeId ? { ...n, label: newData.label, description: newData.description } : n
          ),
        });
      }
    },
    [setNodes, workflow]
  );

  useEffect(() => {
    const loadData = async () => {
      const workflowId = searchParams.get('id');
      
      if (workflowId) {
        // 保存済みワークフローを読み込む
        setWorkflowId(parseInt(workflowId));
        setIsLoading(true);
        try {
          const response = await fetch(`/api/workflows/${workflowId}`);
          if (!response.ok) throw new Error('ワークフローの読み込みに失敗しました');
          
          const { workflow: savedData } = await response.json();
          
          // 既読処理（ワークフローが完了している場合のみ）
          if (savedData.isUnread && savedData.status === 'completed') {
            console.log('[DEBUG] Marking workflow as read:', workflowId);
            fetch(`/api/workflows/${workflowId}/mark-read`, {
              method: 'POST',
            }).catch(error => console.error('Failed to mark as read:', error));
          }
          const wfData = savedData.workflowData;
          const pyData = savedData.pyramidData;

          // ワークフローデータを復元
          if (wfData) {
            let restoredNodes = wfData.nodes.map((node: any) => ({
              ...node,
              data: {
                ...node.data,
                onUpdate: handleNodeUpdate,
                onDelete: handleNodeDelete,
                onAccept: handleAcceptSuggestion,
              }
            }));
            let restoredEdges = wfData.edges;
            
            // AI活用提案が完了している場合、提案ノードも復元
            if (savedData.aiSuggestionsStatus === 'completed' && savedData.aiSuggestionsData) {
              console.log('[DEBUG] Restoring AI suggestions from saved data');
              const suggestionsData = savedData.aiSuggestionsData as any;
              setAiSuggestionsData(suggestionsData);
              
              const suggestionNodes = suggestionsData.nodes.map((node: any) => ({
                ...node,
                data: {
                  ...node.data,
                  onChat: (suggestion: AIUsageSuggestion) => {
                    const event = new CustomEvent('add-ai-suggestion', { detail: suggestion });
                    window.dispatchEvent(event);
                  },
                  onAccept: handleAcceptSuggestion,
                },
              }));
              
              restoredNodes = [...restoredNodes, ...suggestionNodes];
              restoredEdges = [...restoredEdges, ...suggestionsData.edges];
            }
            
            // AI活用提案が生成中の場合、状態を設定
            if (savedData.aiSuggestionsStatus === 'generating') {
              console.log('[DEBUG] AI suggestions is generating, setting state');
              setIsProcessing(true);
            }
            
            // アクションプランのステータスを設定
            if (savedData.actionPlanStatus) {
              setActionPlanStatus(savedData.actionPlanStatus);
              if (savedData.actionPlanStatus === 'generating') {
                setIsGeneratingActionPlan(true);
                
                // ポーリングを開始
                const pollInterval = setInterval(async () => {
                  try {
                    const statusRes = await fetch(`/api/workflows/${savedData.id}`);
                    if (!statusRes.ok) return;
                    
                    const { workflow: updatedWorkflow } = await statusRes.json();
                    
                    if (updatedWorkflow.actionPlanStatus === 'completed') {
                      clearInterval(pollInterval);
                      setActionPlanStatus('completed');
                      setIsGeneratingActionPlan(false);
                      console.log('[DEBUG] Action plan generation completed!');
                    } else if (updatedWorkflow.actionPlanStatus === 'failed') {
                      clearInterval(pollInterval);
                      setActionPlanStatus('not_started');
                      setIsGeneratingActionPlan(false);
                      alert('アクションプランの生成に失敗しました: ' + updatedWorkflow.actionPlanErrorMessage);
                    }
                  } catch (error) {
                    console.error('Polling error:', error);
                  }
                }, 2000);
              } else if (savedData.actionPlanStatus === 'failed') {
                // 失敗状態の場合、リセット
                setActionPlanStatus('not_started');
              }
            }
            
            setNodes(restoredNodes);
            setEdges(restoredEdges);
            
            // ワークフローオブジェクトも復元
            const objectiveAndOutcome = wfData.objectiveAndOutcome || {
              objective: savedData.description || '',
              outcomes: [],
            };
            
            setWorkflow({
              objectiveAndOutcome,
              nodes: [], // ReactFlowのnodesを使用
              edges: [],
            });
            setEditedObjective(objectiveAndOutcome.objective);
            setEditedOutcomes(objectiveAndOutcome.outcomes || []);
          }

          // ピラミッド生成中の場合、状態を設定
          if (savedData.pyramidStatus === 'generating') {
            console.log('[DEBUG] Pyramid is generating, setting state');
            setIsPyramidGenerating(true);
          }
          
          // ピラミッドデータを復元
          if (pyData) {
            console.log('[DEBUG] Restoring pyramid data from saved workflow');
            let restoredPyNodes = pyData.nodes.map((node: any) => ({
              ...node,
              data: {
                ...node.data,
                onUpdate: handlePyramidNodeUpdate,
                onDelete: handlePyramidNodeDelete,
              }
            }));
            let restoredPyEdges = pyData.edges;
            
            // マッピング生成中の場合、状態を設定
            if (savedData.mappingStatus === 'generating') {
              console.log('[DEBUG] Mapping is generating, setting state');
              setIsMappingWorkflow(true);
            }
            
            // マッピングデータが完了している場合、タスクノードも復元
            if (savedData.mappingStatus === 'completed' && savedData.mappingData) {
              console.log('[DEBUG] Restoring mapping data');
              const mappingData = savedData.mappingData as any;
              const mappings = mappingData.mappings;
              setTaskMappings(mappings);
              
              // ワークフロータスクノードを追加
              const taskNodes = wfData.nodes.map((task: any, idx: number) => {
                const mapping = mappings.find((m: any) => m.taskId === task.id);
                
                return {
                  id: `task_${task.id}`,
                  type: 'workflowTaskInPyramid',
                  position: task.position || { x: 100 + (idx % 5) * 200, y: 600 + Math.floor(idx / 5) * 100 },
                  data: {
                    id: task.id,
                    label: task.data.label,
                    description: task.data.description,
                    mappedToPyramidNodeIds: mapping?.mappedToPyramidNodeIds || [],
                    aiSuggestion: task.data.aiSuggestion,
                  },
                };
              });
              
              // マッピングエッジを追加
              const mappingEdges = mappings.flatMap((mapping: any) =>
                mapping.mappedToPyramidNodeIds.map((pyramidNodeId: string, idx: number) => ({
                  id: `mapping_${mapping.taskId}_${pyramidNodeId}_${idx}`,
                  source: `task_${mapping.taskId}`,
                  target: pyramidNodeId,
                  targetHandle: 'bottom-target',
                  type: 'default',
                  animated: false,
                  style: { 
                    stroke: '#4b5563',
                    strokeWidth: 2, 
                    strokeDasharray: '5,5' 
                  },
                  markerEnd: {
                    type: 'ArrowClosed',
                    color: '#4b5563',
                  },
                }))
              );
              
              restoredPyNodes = [...restoredPyNodes, ...taskNodes];
              restoredPyEdges = [...restoredPyEdges, ...mappingEdges];
            }
            
            setPyramidNodes(restoredPyNodes);
            setPyramidEdges(restoredPyEdges);
            
            // AI処理用にピラミッドオブジェクトを復元
            // ReactFlowノードからPyramidNode形式に変換
            const rawPyramidNodes = pyData.nodes.map((node: any) => ({
              id: node.data.id,
              label: node.data.label,
              description: node.data.description,
              level: node.data.level,
              position: node.position,
              parentId: null, // ReactFlowノードには含まれていない可能性があるため、エッジから復元が必要だが一旦null
            }));

            // エッジからparentIdを復元
            const rawPyramidEdges = pyData.edges.map((edge: any) => ({
              id: edge.id,
              source: edge.source,
              target: edge.target,
            }));

            // parentIdを埋める
            rawPyramidNodes.forEach((node: any) => {
              const parentEdge = rawPyramidEdges.find((e: any) => e.target === node.id);
              if (parentEdge) {
                node.parentId = parentEdge.source;
              }
            });

            setPyramid({ 
              topObjective: savedData.description || '', 
              nodes: rawPyramidNodes, 
              edges: rawPyramidEdges 
            });
          }

          setTimeout(() => fitView({ padding: 0.2 }), 100);
        } catch (error) {
          console.error('Failed to load workflow:', error);
          alert('ワークフローの読み込みに失敗しました');
          router.push('/navi');
        } finally {
          setIsLoading(false);
        }
      } else {
        // コンテキストから生成
        try {
          const parsedContext = JSON.parse(decodeURIComponent(contextParam));
          setContext(parsedContext);
          generateWorkflowFromContext(parsedContext);
        } catch (error) {
          console.error('Failed to parse context:', error);
          alert('コンテキストの解析に失敗しました');
          router.push('/navi');
        }
      }
    };

    loadData();
  }, []);

  const generateWorkflowFromContext = async (ctx: any) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/navi/workflow-gen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: ctx }),
      });

      if (!response.ok) throw new Error('ワークフローの生成に失敗しました');

      const data = await response.json();
      const generatedWorkflow = data.workflow as Workflow;
      setWorkflow(generatedWorkflow);
      setEditedObjective(generatedWorkflow.objectiveAndOutcome.objective);
      setEditedOutcomes([...generatedWorkflow.objectiveAndOutcome.outcomes]);

      const reactFlowNodes: Node[] = generatedWorkflow.nodes.map((node) => ({
        id: node.id,
        type: 'workflowTask',
        position: node.position,
        data: {
          id: node.id,
          label: node.label,
          description: node.description,
          onUpdate: handleNodeUpdate,
          onDelete: handleNodeDelete,
        },
      }));

      const reactFlowEdges: Edge[] = generatedWorkflow.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#374151', strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#374151',
        },
      }));

      setNodes(reactFlowNodes);
      setEdges(reactFlowEdges);
      
      setTimeout(() => fitView({ padding: 0.2 }), 100);
    } catch (error) {
      console.error('Workflow generation error:', error);
      alert('エラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = async () => {
    if (!workflow || !context) return;
    setIsRegenerating(true);
    const updatedContext = {
      ...context,
      customObjective: editedObjective,
      customOutcomes: editedOutcomes,
    };
    try {
      await generateWorkflowFromContext(updatedContext);
    } finally {
      setIsRegenerating(false);
    }
  };

  // ピラミッド生成（非同期）
  const handleGeneratePyramid = async () => {
    console.log('[DEBUG] handleGeneratePyramid called');
    console.log('[DEBUG] workflow:', workflow ? 'exists' : 'null');
    console.log('[DEBUG] workflowId:', workflowId);
    
    if (!workflow || !workflowId) {
      console.error('[ERROR] Cannot generate pyramid: workflow or workflowId is missing');
      alert('ワークフローIDが設定されていません。先にワークフローを保存してください。');
      return;
    }
    setIsPyramidGenerating(true);
    try {
      const response = await fetch('/api/navi/pyramid-gen-async', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflowId,
          objective: editedObjective,
          outcomes: editedOutcomes,
          role: context?.role || '不明',
        }),
      });

      if (!response.ok) throw new Error('ピラミッドの生成開始に失敗しました');

      console.log('Pyramid generation started in background');
      
      // ポーリング開始（2秒ごとにステータスをチェック）
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/workflows/${workflowId}`);
          if (!statusRes.ok) return;
          
          const { workflow: updatedWorkflow } = await statusRes.json();
          
          if (updatedWorkflow.pyramidStatus === 'completed') {
            clearInterval(pollInterval);
            
            // ピラミッドデータを取得して表示
            const generatedPyramid = updatedWorkflow.pyramidData as any;
            if (!generatedPyramid) return;
            
            // ReactFlowノードとして復元
            const pyramidReactFlowNodes = generatedPyramid.nodes.map((node: any) => ({
              ...node,
              data: {
                ...node.data,
                onUpdate: handlePyramidNodeUpdate,
                onDelete: handlePyramidNodeDelete,
              },
            }));
            
            setPyramidNodes(pyramidReactFlowNodes);
            setPyramidEdges(generatedPyramid.edges);
            
            // Pyramidオブジェクトも復元（簡易版）
            const rawPyramidNodes = generatedPyramid.nodes.map((node: any) => ({
              id: node.data.id,
              label: node.data.label,
              description: node.data.description,
              level: node.data.level,
              position: node.position,
              parentId: null,
            }));
            
            setPyramid({
              topObjective: editedObjective,
              nodes: rawPyramidNodes,
              edges: generatedPyramid.edges,
            });
            
            setCurrentView('pyramid');
            setIsPyramidGenerating(false);
            
            setTimeout(() => fitView({ padding: 0.2 }), 100);
          } else if (updatedWorkflow.pyramidStatus === 'failed') {
            clearInterval(pollInterval);
            alert('ピラミッドの生成に失敗しました: ' + updatedWorkflow.pyramidErrorMessage);
            setIsPyramidGenerating(false);
          }
        } catch (error) {
          console.error('Polling error:', error);
        }
      }, 2000);
      
      // 5分でタイムアウト
      setTimeout(() => {
        clearInterval(pollInterval);
        if (isPyramidGenerating) {
          setIsPyramidGenerating(false);
          alert('ピラミッド生成がタイムアウトしました');
        }
      }, 300000);
      
    } catch (error) {
      console.error('Pyramid generation error:', error);
      alert('エラーが発生しました');
      setIsPyramidGenerating(false);
    }
  };

  // 旧コード（削除予定）
  const handleGeneratePyramidOld = async () => {
    if (!workflow) return;
    setIsPyramidGenerating(true);
    try {
      const response = await fetch('/api/navi/pyramid-gen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objective: editedObjective,
          outcomes: editedOutcomes,
          role: context?.role || '不明',
        }),
      });

      if (!response.ok) throw new Error('ピラミッドの生成に失敗しました');

      const data = await response.json();
      const generatedPyramid = data.pyramid as Pyramid;
      setPyramid(generatedPyramid);

      // ReactFlowノードに変換
      const pyramidReactFlowNodes: Node[] = generatedPyramid.nodes.map((node) => ({
        id: node.id,
        type: 'pyramidElement',
        position: node.position,
        data: {
          id: node.id,
          label: node.label,
          description: node.description,
          level: node.level,
          onUpdate: handlePyramidNodeUpdate,
          onDelete: handlePyramidNodeDelete,
        },
      }));

      const pyramidReactFlowEdges: Edge[] = generatedPyramid.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'smoothstep',
        animated: false,
        style: { stroke: '#0066cc', strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#0066cc',
        },
      }));

      setPyramidNodes(pyramidReactFlowNodes);
      setPyramidEdges(pyramidReactFlowEdges);

      // ビューを切り替え
      setCurrentView('pyramid');

      setTimeout(() => fitView({ padding: 0.2 }), 100);
    } catch (error) {
      console.error('Pyramid generation error:', error);
      alert('エラーが発生しました');
    } finally {
      setIsPyramidGenerating(false);
    }
  };

  // ワークフロー紐付け（非同期）
  const handleMapWorkflow = async () => {
    if (!pyramid || !workflowId) return;
    setIsMappingWorkflow(true);
    try {
      const workflowTasks = nodes
        .filter((n) => n.type === 'workflowTask')
        .map((n) => ({
          id: n.id,
          label: n.data.label,
          description: n.data.description,
        }));

      const response = await fetch('/api/navi/workflow-mapping-async', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflowId,
          pyramid: pyramid,
          workflowTasks: workflowTasks,
        }),
      });

      if (!response.ok) throw new Error('ワークフロー紐付けの開始に失敗しました');

      console.log('Workflow mapping started in background');
      
      // ポーリング開始
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/workflows/${workflowId}`);
          if (!statusRes.ok) return;
          
          const { workflow: updatedWorkflow } = await statusRes.json();
          
          if (updatedWorkflow.mappingStatus === 'completed') {
            clearInterval(pollInterval);
            
            const mappingData = updatedWorkflow.mappingData;
            if (!mappingData) return;
            
            const mappings = mappingData.mappings;
            setTaskMappings(mappings);

      // ピラミッドビューにワークフロータスクノードを追加
      const taskNodes: Node[] = workflowTasks.map((task, idx) => {
        const mapping = mappings.find((m: any) => m.taskId === task.id);
        // 元のノードからAI提案情報を取得
        const originalNode = nodes.find(n => n.id === task.id);
        const aiSuggestion = originalNode?.data?.aiSuggestion;

        console.log(`Task ${task.id} AI Suggestion:`, aiSuggestion); // デバッグログ

        return {
          id: `task_${task.id}`,
          type: 'workflowTaskInPyramid',
          position: { x: 100 + (idx % 5) * 200, y: 600 + Math.floor(idx / 5) * 100 },
          data: {
            id: task.id,
            label: task.label,
            description: task.description,
            mappedToPyramidNodeIds: mapping?.mappedToPyramidNodeIds || [],
            aiSuggestion: aiSuggestion, // AI提案情報を追加
          },
        };
      });

      // 紐付けのエッジを作成
      const mappingEdges: Edge[] = mappings.flatMap((mapping: any) =>
        mapping.mappedToPyramidNodeIds.map((pyramidNodeId: string, idx: number) => ({
          id: `mapping_${mapping.taskId}_${pyramidNodeId}_${idx}`,
          source: `task_${mapping.taskId}`,
          target: pyramidNodeId,
          targetHandle: 'bottom-target', // ピラミッドの下部に接続
          type: 'default',
          animated: false,
          style: { 
            stroke: '#4b5563', // 濃いグレー（Tailwindのgray-600）
            strokeWidth: 2, 
            strokeDasharray: '5,5' 
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#4b5563', // 濃いグレー
            width: 20, // 矢印を大きく
            height: 20,
          },
        }))
      );

      // ピラミッドビューの既存のタスクノードと紐付けエッジをクリアして再構築
      setPyramidNodes((prev) => [
        ...prev.filter(node => !node.id.startsWith('task_')), // 既存のタスクノードを削除
        ...taskNodes
      ]);
      
      setPyramidEdges((prev) => [
        ...prev.filter(edge => !edge.id.startsWith('mapping_')), // 既存の紐付けエッジを削除
        ...mappingEdges
      ]);

            setTimeout(() => fitView({ padding: 0.2 }), 100);
            
            setIsMappingWorkflow(false);
          } else if (updatedWorkflow.mappingStatus === 'failed') {
            clearInterval(pollInterval);
            alert('タスク紐付けに失敗しました: ' + updatedWorkflow.mappingErrorMessage);
            setIsMappingWorkflow(false);
          }
        } catch (error) {
          console.error('Polling error:', error);
        }
      }, 2000);
      
      // 3分でタイムアウト
      setTimeout(() => {
        clearInterval(pollInterval);
        if (isMappingWorkflow) {
          setIsMappingWorkflow(false);
          alert('タスク紐付けがタイムアウトしました');
        }
      }, 180000);
      
    } catch (error) {
      console.error('Workflow mapping error:', error);
      alert('エラーが発生しました');
      setIsMappingWorkflow(false);
    }
  };

  // ピラミッドノードの更新
  const handlePyramidNodeUpdate = useCallback(
    (nodeId: string, newData: { label: string; description: string }) => {
      setPyramidNodes((nds) =>
        nds.map((node) => {
          if (node.id === nodeId) {
            return {
              ...node,
              data: {
                ...node.data,
                label: newData.label,
                description: newData.description,
              },
            };
          }
          return node;
        })
      );

      if (pyramid) {
        setPyramid({
          ...pyramid,
          nodes: pyramid.nodes.map((n) =>
            n.id === nodeId ? { ...n, label: newData.label, description: newData.description } : n
          ),
        });
      }
    },
    [setPyramidNodes, pyramid]
  );

  // ピラミッドノードの削除
  const handlePyramidNodeDelete = useCallback(
    (nodeId: string) => {
      setPyramidNodes((nds) => nds.filter((node) => node.id !== nodeId));
      setPyramidEdges((eds) => eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));

      if (pyramid) {
        setPyramid({
          ...pyramid,
          nodes: pyramid.nodes.filter((n) => n.id !== nodeId),
          edges: pyramid.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
        });
      }
    },
    [setPyramidNodes, setPyramidEdges, pyramid]
  );

  // ピラミッドノードを追加
  const handleAddPyramidNode = useCallback(() => {
    const newNodeId = `pyramid_new_${Date.now()}`;
    const newNode: Node = {
      id: newNodeId,
      type: 'pyramidElement',
      position: { x: 250, y: 100 },
      data: {
        id: newNodeId,
        label: '新しい要素',
        description: '要素の詳細を入力してください',
        level: 1,
        onUpdate: handlePyramidNodeUpdate,
        onDelete: handlePyramidNodeDelete,
      },
    };
    setPyramidNodes((nds) => [...nds, newNode]);
  }, [setPyramidNodes, handlePyramidNodeUpdate, handlePyramidNodeDelete]);

  // ピラミッドレイアウト自動整理
  const handleAutoPyramidLayout = useCallback(() => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    
    dagreGraph.setGraph({ 
      rankdir: 'TB', 
      nodesep: 120, 
      ranksep: 180,
      marginx: 60,
      marginy: 60,
    });

    pyramidNodes.forEach((node) => {
      const width = node.data.level === 0 ? 300 : node.data.level === 1 ? 250 : 200;
      const height = 120;
      dagreGraph.setNode(node.id, { width, height });
    });

    pyramidEdges.forEach((edge) => {
      if (edge.id.startsWith('mapping_')) {
        // 紐付けエッジ（タスク→要素）の場合
        // レイアウト計算上は「要素(上) → タスク(下)」として配置したいので、
        // dagreには逆向き（target → source）で登録する
        dagreGraph.setEdge(edge.target, edge.source);
      } else {
        // ピラミッド構造のエッジ（親→子）はそのまま
        dagreGraph.setEdge(edge.source, edge.target);
      }
    });

    dagre.layout(dagreGraph);

    setPyramidNodes((nds) => {
      return nds.map((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        
        if (!nodeWithPosition) {
          return node;
        }

        return {
          ...node,
          position: {
            x: nodeWithPosition.x - (node.data.level === 0 ? 150 : node.data.level === 1 ? 125 : 100),
            y: nodeWithPosition.y - 60,
          },
        };
      });
    });
    
    setTimeout(() => {
      fitView({ padding: 0.2, duration: 800 });
    }, 100);
  }, [pyramidNodes, pyramidEdges, setPyramidNodes, fitView]);

  // カード選択（複数選択・トグル）
  const handleCardSelect = (id: string) => {
    setSelectedCards(prev => {
      if (prev.includes(id)) {
        return prev.filter(cardId => cardId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  // 次のヒアリングへ進む
  const handleNextHearing = () => {
    const currentQuestion = USAGE_HEARING_SCENARIO[hearingStep];
    
    // 選択された全てのオプションのラベルを取得
    const selectedLabels = selectedCards
      .map(id => currentQuestion.options.find(opt => opt.id === id)?.label)
      .filter(Boolean)
      .join(', ');
      
    const answer = selectedLabels;
    const fullAnswer = hearingTextInput ? `${answer}（補足: ${hearingTextInput}）` : answer;

    const newResponses = { ...hearingResponses, [currentQuestion.question]: fullAnswer };
    setHearingResponses(newResponses);

    // リセット
    setSelectedCards([]);
    setHearingTextInput('');

    if (hearingStep < USAGE_HEARING_SCENARIO.length - 1) {
      setHearingStep(hearingStep + 1);
    } else {
      // ヒアリング完了、AI提案生成へ
      // サイドバーを通常モードに戻してから生成開始
      setIsHearingMode(false);
      setHearingStep(0);
      setHearingResponses({});
      setSelectedCards([]);
      setHearingTextInput('');
      
      // 生成開始
      generateSuggestions(newResponses);
    }
  };

  // AI提案生成（非同期）
  const generateSuggestions = async (responses: Record<string, string>) => {
    console.log('[DEBUG] generateSuggestions called');
    console.log('[DEBUG] workflowId:', workflowId);
    
    if (!workflowId) {
      console.error('[ERROR] Cannot generate suggestions: workflowId is missing');
      alert('ワークフローIDが設定されていません。先にワークフローを保存してください。');
      return;
    }
    
    setIsProcessing(true);
    try {
      const workflowNodes = nodes
        .filter(n => n.type === 'workflowTask')
        .map(n => ({
          id: n.id,
          label: n.data.label,
          description: n.data.description,
        }));

      const response = await fetch('/api/navi/usage-gen-async', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflowId,
          workflowNodes,
          hearingResponses: responses,
        }),
      });

      if (!response.ok) throw new Error('AI提案の生成開始に失敗しました');

      console.log('AI usage generation started in background');
      
      // ポーリング開始
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/workflows/${workflowId}`);
          if (!statusRes.ok) return;
          
          const { workflow: updatedWorkflow } = await statusRes.json();
          
          console.log('[DEBUG] Polling AI suggestions status:', updatedWorkflow.aiSuggestionsStatus);
          
          if (updatedWorkflow.aiSuggestionsStatus === 'completed') {
            clearInterval(pollInterval);
            
            console.log('[DEBUG] AI suggestions completed! Loading results...');
            
            const suggestionsData = updatedWorkflow.aiSuggestionsData;
            if (!suggestionsData) {
              console.error('[ERROR] No suggestions data found');
              setIsProcessing(false);
              setIsHearingMode(false);
              return;
            }
            
            console.log('[DEBUG] Suggestions data:', suggestionsData);
            setAiSuggestionsData(suggestionsData);
            
            const suggestions: AIUsageSuggestion[] = suggestionsData.suggestions;
            const newNodes = suggestionsData.nodes.map((node: any) => ({
              ...node,
              data: {
                ...node.data,
                onChat: (suggestion: AIUsageSuggestion) => {
                  const event = new CustomEvent('add-ai-suggestion', { detail: suggestion });
                  window.dispatchEvent(event);
                },
                onAccept: handleAcceptSuggestion,
              },
            }));
            const newEdges = suggestionsData.edges;
            
            console.log('[DEBUG] Adding suggestion nodes:', newNodes.length);

            setNodes(prev => {
              console.log('[DEBUG] Previous nodes:', prev.length);
              return [...prev, ...newNodes];
            });
            setEdges(prev => {
              console.log('[DEBUG] Previous edges:', prev.length);
              return [...prev, ...newEdges];
            });
            
            setTimeout(handleAutoLayout, 100);
            
            setIsProcessing(false);
            
            console.log('[DEBUG] AI suggestions integration complete');
          } else if (updatedWorkflow.aiSuggestionsStatus === 'failed') {
            clearInterval(pollInterval);
            alert('AI活用提案の生成に失敗しました: ' + updatedWorkflow.aiSuggestionsErrorMessage);
            setIsProcessing(false);
          }
        } catch (error) {
          console.error('Polling error:', error);
        }
      }, 2000);
      
      // 5分でタイムアウト
      setTimeout(() => {
        clearInterval(pollInterval);
        if (isProcessing) {
          setIsProcessing(false);
          alert('AI提案生成がタイムアウトしました');
        }
      }, 300000);

    } catch (error) {
      console.error('Usage generation error:', error);
      alert('エラーが発生しました');
      setIsProcessing(false);
    }
    // finally ブロックを削除（ポーリング中は生成中状態を維持）
  };

  // アクションプラン生成（非同期）
  const handleGenerateActionPlan = async () => {
    if (!workflowId) {
      alert('ワークフローIDが設定されていません');
      return;
    }

    if (!aiSuggestionsData || !aiSuggestionsData.suggestions) {
      alert('AI活用提案が完了していません');
      return;
    }

    setIsGeneratingActionPlan(true);
    
    try {
      const workflowNodes = nodes
        .filter(n => n.type === 'workflowTask')
        .map(n => ({
          id: n.id,
          label: n.data.label,
          description: n.data.description,
        }));

      const response = await fetch('/api/navi/action-plan-async', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflowId,
          workflowNodes,
          aiSuggestions: aiSuggestionsData.suggestions,
          hearingResponses: hearingResponses,
        }),
      });

      if (!response.ok) throw new Error('アクションプラン生成の開始に失敗しました');

      console.log('Action plan generation started in background');
      
      // ポーリング開始
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/workflows/${workflowId}`);
          if (!statusRes.ok) return;
          
          const { workflow: updatedWorkflow } = await statusRes.json();
          
          console.log('[DEBUG] Polling action plan status:', updatedWorkflow.actionPlanStatus);
          
          if (updatedWorkflow.actionPlanStatus === 'completed') {
            clearInterval(pollInterval);
            setActionPlanStatus('completed');
            setIsGeneratingActionPlan(false);
            console.log('[DEBUG] Action plan generation completed!');
          } else if (updatedWorkflow.actionPlanStatus === 'failed') {
            clearInterval(pollInterval);
            setActionPlanStatus('not_started');
            setIsGeneratingActionPlan(false);
            alert('アクションプランの生成に失敗しました: ' + updatedWorkflow.actionPlanErrorMessage);
          }
        } catch (error) {
          console.error('Polling error:', error);
        }
      }, 2000);
      
      // 5分でタイムアウト
      setTimeout(() => {
        clearInterval(pollInterval);
        if (isGeneratingActionPlan) {
          setIsGeneratingActionPlan(false);
          alert('アクションプラン生成がタイムアウトしました');
        }
      }, 300000);

    } catch (error) {
      console.error('Action plan generation error:', error);
      alert('エラーが発生しました');
      setIsGeneratingActionPlan(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto mb-2"></div>
          <p className="text-sm text-gray-500">あなたのワークフローを生成しています...</p>
        </div>
      </div>
    );
  }

  if (!workflow) return null;

  return (
    <div className="h-screen flex flex-col">
      {/* ヘッダー（PC のみ表示） */}
      <div className="hidden sm:block bg-white border-b px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          あなたのワークフロー
        </h1>
        <p className="text-sm text-gray-600">
          ワークフローを確認・編集してください。ノードはドラッグで移動でき、クリックで編集できます。
        </p>
      </div>
      
      {/* スマホ用タブバー（640px以下のみ、ヒアリングモード時は非表示） */}
      {!isHearingMode && (
        <div className="sm:hidden bg-white border-b">
          <Tabs value={mobileTab} onValueChange={(value) => {
            setMobileTab(value as 'workflow' | 'pyramid' | 'control');
            // タブ切り替え時にビューも変更
            if (value === 'workflow') setCurrentView('workflow');
            if (value === 'pyramid') setCurrentView('pyramid');
          }}>
            <TabsList className="w-full grid grid-cols-3 h-12">
              <TabsTrigger value="workflow" className="text-xs">
                ワークフロー
              </TabsTrigger>
              <TabsTrigger value="pyramid" className="text-xs" disabled={!pyramid}>
                ピラミッド
              </TabsTrigger>
              <TabsTrigger value="control" className="text-xs">
                コントロール
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      )}

      {/* PC用レイアウト */}
      <div className="hidden sm:flex flex-1 overflow-hidden">
        {/* 左サイドバー */}
        <div className="w-80 bg-gray-50 border-r p-6 overflow-y-auto flex flex-col">
          
          {/* ヒアリングモードの場合 */}
          {isHearingMode ? (
            <div className="flex-1 flex flex-col animate-in slide-in-from-left duration-300">
              <div className="mb-4">
                <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Step {hearingStep + 1} / {USAGE_HEARING_SCENARIO.length}</span>
                <h2 className="text-lg font-bold text-gray-900 mt-1">
                  {USAGE_HEARING_SCENARIO[hearingStep].question}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {USAGE_HEARING_SCENARIO[hearingStep].description}
                </p>
              </div>

              {/* 選択肢エリア */}
              <div className="space-y-2 mb-4 flex-1 overflow-y-auto">
                {USAGE_HEARING_SCENARIO[hearingStep].options.map((option) => {
                  const isSelected = selectedCards.includes(option.id);
                  return (
                    <div
                      key={option.id}
                      onClick={() => handleCardSelect(option.id)}
                      className={`cursor-pointer p-3 rounded-lg border transition-all ${
                        isSelected 
                          ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' 
                          : 'border-gray-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-semibold text-sm text-gray-800">{option.label}</div>
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-blue-600" />}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">{option.description}</div>
                    </div>
                  );
                })}
              </div>

              {/* テキスト入力エリア */}
              <div className="mb-4">
                <label className="text-xs font-medium text-gray-700 mb-1 block">
                  補足情報（任意）
                </label>
                <textarea
                  value={hearingTextInput}
                  onChange={(e) => setHearingTextInput(e.target.value)}
                  className="w-full text-sm bg-white border border-gray-300 rounded-md p-2 h-20 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="詳細や補足があれば入力してください..."
                />
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsHearingMode(false);
                    setHearingStep(0);
                    setHearingResponses({});
                  }}
                  className="flex-1 text-gray-500"
                >
                  キャンセル
                </Button>
                <Button
                  onClick={handleNextHearing}
                  disabled={selectedCards.length === 0 && !hearingTextInput}
                  className="flex-1"
                  style={hearingStep === USAGE_HEARING_SCENARIO.length - 1 ? {
                    background: 'linear-gradient(135deg, #FF7722 0%, #FFB088 100%)',
                    color: 'white',
                  } : {}}
                >
                  {hearingStep < USAGE_HEARING_SCENARIO.length - 1 ? '次へ' : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      活用法を生成
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            /* 通常モード（目的・成果・アクション） */
            <>
              {/* 仕事の目的 */}
              <Card className="mb-4">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-semibold text-gray-900">仕事の目的</h2>
                    <button
                      onClick={() => {
                        if (isEditingObjective) {
                          setWorkflow({
                            ...workflow!,
                            objectiveAndOutcome: {
                              ...workflow!.objectiveAndOutcome,
                              objective: editedObjective,
                            },
                          });
                        }
                        setIsEditingObjective(!isEditingObjective);
                      }}
                      className="p-1 hover:bg-gray-100 rounded"
                      title={isEditingObjective ? "保存" : "編集"}
                    >
                      {isEditingObjective ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Edit2 className="h-4 w-4 text-gray-500" />
                      )}
                    </button>
                  </div>
                  {isEditingObjective ? (
                    <textarea
                      value={editedObjective}
                      onChange={(e) => setEditedObjective(e.target.value)}
                      className="w-full text-sm text-gray-700 border rounded px-2 py-1"
                      rows={3}
                    />
                  ) : (
                    <p className="text-sm text-gray-700">{editedObjective}</p>
                  )}
                </CardContent>
              </Card>

              {/* 追っている成果 */}
              <Card className="mb-4">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-semibold text-gray-900">追っている成果</h2>
                    <button
                      onClick={() => {
                        if (isEditingOutcomes) {
                          setWorkflow({
                            ...workflow!,
                            objectiveAndOutcome: {
                              ...workflow!.objectiveAndOutcome,
                              outcomes: editedOutcomes,
                            },
                          });
                        }
                        setIsEditingOutcomes(!isEditingOutcomes);
                      }}
                      className="p-1 hover:bg-gray-100 rounded"
                      title={isEditingOutcomes ? "保存" : "編集"}
                    >
                      {isEditingOutcomes ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Edit2 className="h-4 w-4 text-gray-500" />
                      )}
                    </button>
                  </div>
                  {isEditingOutcomes ? (
                    <div className="space-y-2">
                      {editedOutcomes.map((outcome, index) => (
                        <div key={index} className="flex items-start gap-2">
                          <span className="text-green-600 font-bold mt-1">•</span>
                          <input
                            type="text"
                            value={outcome}
                            onChange={(e) => {
                              const newOutcomes = [...editedOutcomes];
                              newOutcomes[index] = e.target.value;
                              setEditedOutcomes(newOutcomes);
                            }}
                            className="flex-1 text-sm text-gray-700 border rounded px-2 py-1"
                          />
                        </div>
                      ))}
                      <button
                        onClick={() => setEditedOutcomes([...editedOutcomes, ''])}
                        className="text-xs text-blue-600 hover:text-blue-800"
                      >
                        + 成果を追加
                      </button>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {editedOutcomes.map((outcome, index) => (
                        <li key={index} className="text-sm text-gray-700 flex items-start gap-2">
                          <span className="text-green-600 font-bold">•</span>
                          <span>{outcome}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <div className="space-y-3 mt-auto">
                {/* アクションプラン生成ボタン（AI活用提案完了後のみ表示） */}
                {aiSuggestionsData && aiSuggestionsData.suggestions && (
                  <Button
                    onClick={handleGenerateActionPlan}
                    disabled={isGeneratingActionPlan || actionPlanStatus === 'generating'}
                    className="w-full text-white rounded-full shadow-md transition-all hover:shadow-lg border-0"
                    style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)' }}
                  >
                    {isGeneratingActionPlan ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        生成中...
                      </>
                    ) : actionPlanStatus === 'completed' ? (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        アクションプランを確認
                      </>
                    ) : (
                      <>
                        <Target className="mr-2 h-4 w-4" />
                        アクションプランを生成
                      </>
                    )}
                  </Button>
                )}

                {/* アクションプラン確認ボタン（完了後） */}
                {actionPlanStatus === 'completed' && workflowId && (
                  <Button
                    onClick={() => router.push(`/navi/action-plan?workflowId=${workflowId}`)}
                    variant="outline"
                    className="w-full rounded-full bg-white hover:bg-blue-50"
                    style={{ 
                      borderColor: '#3B82F6', 
                      color: '#3B82F6'
                    }}
                  >
                    アクションプランを確認する
                  </Button>
                )}

                <Button
                  onClick={() => setIsHearingMode(true)}
                  disabled={isProcessing} // ピラミッド生成中やビューに関わらず実行可能に
                  className="w-full text-white rounded-full shadow-md transition-all hover:shadow-lg border-0"
                  style={{ background: 'linear-gradient(135deg, #FF7722 0%, #FFB088 100%)' }}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      提案を作成中...
                    </>
                  ) : (
                    <>
                      <Lightbulb className="mr-2 h-4 w-4" />
                      AI活用法を提案する
                    </>
                  )}
                </Button>

                <Button
                  onClick={handleGeneratePyramid}
                  disabled={isPyramidGenerating} // AI提案生成中でも実行可能に
                  variant="outline"
                  className="w-full rounded-full bg-white hover:bg-blue-50"
                  style={{ 
                    borderColor: '#0080FF', 
                    color: '#0080FF'
                  }}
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

                {pyramid && currentView === 'pyramid' && (
                  <Button
                    onClick={handleMapWorkflow}
                    disabled={isMappingWorkflow} // 独立して実行可能
                    variant="outline"
                    className="w-full rounded-full bg-white hover:bg-blue-50"
                    style={{ 
                      borderColor: '#0080FF', 
                      color: '#0080FF'
                    }}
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

                <Button
                  onClick={handleRegenerate}
                  disabled={isRegenerating || isProcessing || currentView === 'pyramid'}
                  variant="outline"
                  className="w-full rounded-full"
                >
                  {isRegenerating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      再生成中...
                    </>
                  ) : (
                    'ワークフローを再生成'
                  )}
                </Button>
              </div>
            </>
          )}
        </div>

        {/* メインエリア：ReactFlowキャンバス */}
        <div className="flex-1 relative">
          {/* 右上のコントロールボタン */}
          <div className="absolute top-4 right-4 z-10 flex flex-col gap-2 items-end">
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-1 flex gap-1">
              <Button
                onClick={() => setCurrentView('workflow')}
                size="sm"
                variant={currentView === 'workflow' ? 'default' : 'ghost'}
                className={currentView === 'workflow' ? 'bg-black hover:bg-gray-800 text-white' : 'text-gray-600'}
              >
                ワークフロービュー
              </Button>
              <Button
                onClick={() => setCurrentView('pyramid')}
                size="sm"
                variant={currentView === 'pyramid' ? 'default' : 'ghost'}
                style={currentView === 'pyramid' ? {
                  background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
                  color: 'white',
                } : {}}
                className={currentView === 'pyramid' ? '' : 'text-gray-600'}
                disabled={!pyramid}
              >
                <Target className="h-4 w-4 mr-1" />
                ピラミッドビュー
              </Button>
            </div>

            <div className="flex flex-col gap-2 w-48">
              {currentView === 'workflow' ? (
                <>
                  <Button
                    onClick={handleAddNode}
                    size="sm"
                    variant="outline"
                    className="bg-white shadow-md w-full justify-start"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    ノードを追加
                  </Button>
                  <Button
                    onClick={handleAutoLayout}
                    size="sm"
                    variant="outline"
                    className="bg-white shadow-md w-full justify-start"
                  >
                    <Grid3x3 className="h-4 w-4 mr-2" />
                    ノードを整理
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={handleAddPyramidNode}
                    size="sm"
                    variant="outline"
                    className="bg-white shadow-md w-full justify-start"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    要素を追加
                  </Button>
                  <Button
                    onClick={handleAutoPyramidLayout}
                    size="sm"
                    variant="outline"
                    className="bg-white shadow-md w-full justify-start"
                  >
                    <Grid3x3 className="h-4 w-4 mr-2" />
                    要素を整理
                  </Button>
                </>
              )}
            </div>
          </div>

          {currentView === 'workflow' ? (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              nodeTypes={nodeTypes}
              fitView
              attributionPosition="bottom-left"
            >
              <Controls />
              <MiniMap />
              <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
            </ReactFlow>
          ) : (
            <ReactFlow
              nodes={pyramidNodes}
              edges={pyramidEdges}
              onNodesChange={onPyramidNodesChange}
              onEdgesChange={onPyramidEdgesChange}
              nodeTypes={nodeTypes}
              fitView
              attributionPosition="bottom-left"
            >
              <Controls />
              <MiniMap />
              <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
            </ReactFlow>
          )}
        </div>
      </div>
      
      {/* スマホ用レイアウト（640px以下のみ） */}
      <div className="sm:hidden flex-1 overflow-hidden">
        {/* ヒアリングモード時は全画面表示 */}
        {isHearingMode ? (
          <div className="h-full overflow-y-auto p-4">
            {/* ヒアリングUI（既存のサイドバー内容を表示） */}
            <div className="flex-1 flex flex-col animate-in slide-in-from-left duration-300">
              <div className="mb-4">
                <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Step {hearingStep + 1} / {USAGE_HEARING_SCENARIO.length}</span>
                <h2 className="text-lg font-bold text-gray-900 mt-1">
                  {USAGE_HEARING_SCENARIO[hearingStep].question}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {USAGE_HEARING_SCENARIO[hearingStep].description}
                </p>
              </div>

              {/* 選択肢エリア */}
              <div className="space-y-2 mb-4 flex-1 overflow-y-auto">
                {USAGE_HEARING_SCENARIO[hearingStep].options.map((option) => {
                  const isSelected = selectedCards.includes(option.id);
                  return (
                    <div
                      key={option.id}
                      onClick={() => handleCardSelect(option.id)}
                      className={`cursor-pointer p-3 rounded-lg border transition-all ${
                        isSelected 
                          ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' 
                          : 'border-gray-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-semibold text-sm text-gray-800">{option.label}</div>
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-blue-600" />}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">{option.description}</div>
                    </div>
                  );
                })}
              </div>

              {/* テキスト入力エリア */}
              <div className="mb-4">
                <label className="text-xs font-medium text-gray-700 mb-1 block">
                  補足情報（任意）
                </label>
                <textarea
                  value={hearingTextInput}
                  onChange={(e) => setHearingTextInput(e.target.value)}
                  className="w-full text-sm bg-white border border-gray-300 rounded-md p-2 h-20 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="詳細や補足があれば入力してください..."
                />
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsHearingMode(false);
                    setHearingStep(0);
                    setHearingResponses({});
                  }}
                  className="flex-1 text-gray-500"
                >
                  キャンセル
                </Button>
                <Button
                  onClick={handleNextHearing}
                  disabled={selectedCards.length === 0 && !hearingTextInput}
                  className="flex-1"
                  style={hearingStep === USAGE_HEARING_SCENARIO.length - 1 ? {
                    background: 'linear-gradient(135deg, #FF7722 0%, #FFB088 100%)',
                    color: 'white',
                  } : {}}
                >
                  {hearingStep < USAGE_HEARING_SCENARIO.length - 1 ? '次へ' : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      活用法を生成
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* タブコンテンツ */}
            {mobileTab === 'control' ? (
              <div className="h-full overflow-y-auto p-4">
                {/* コントロールパネル（既存のサイドバー内容） */}
                <Card className="mb-4">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-semibold text-gray-900">仕事の目的</h2>
                      <button
                        onClick={() => {
                          if (isEditingObjective) {
                            setWorkflow({
                              ...workflow!,
                              objectiveAndOutcome: {
                                ...workflow!.objectiveAndOutcome,
                                objective: editedObjective,
                              },
                            });
                          }
                          setIsEditingObjective(!isEditingObjective);
                        }}
                        className="p-1 hover:bg-gray-100 rounded"
                        title={isEditingObjective ? "保存" : "編集"}
                      >
                        {isEditingObjective ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Edit2 className="h-4 w-4 text-gray-500" />
                        )}
                      </button>
                    </div>
                    {isEditingObjective ? (
                      <textarea
                        value={editedObjective}
                        onChange={(e) => setEditedObjective(e.target.value)}
                        className="w-full text-sm text-gray-700 border rounded px-2 py-1"
                        rows={3}
                      />
                    ) : (
                      <p className="text-sm text-gray-700">{editedObjective}</p>
                    )}
                  </CardContent>
                </Card>

                <Card className="mb-4">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-semibold text-gray-900">追っている成果</h2>
                      <button
                        onClick={() => {
                          if (isEditingOutcomes) {
                            setWorkflow({
                              ...workflow!,
                              objectiveAndOutcome: {
                                ...workflow!.objectiveAndOutcome,
                                outcomes: editedOutcomes,
                              },
                            });
                          }
                          setIsEditingOutcomes(!isEditingOutcomes);
                        }}
                        className="p-1 hover:bg-gray-100 rounded"
                        title={isEditingOutcomes ? "保存" : "編集"}
                      >
                        {isEditingOutcomes ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Edit2 className="h-4 w-4 text-gray-500" />
                        )}
                      </button>
                    </div>
                    {isEditingOutcomes ? (
                      <div className="space-y-2">
                        {editedOutcomes.map((outcome, index) => (
                          <div key={index} className="flex items-start gap-2">
                            <span className="text-green-600 font-bold mt-1">•</span>
                            <input
                              type="text"
                              value={outcome}
                              onChange={(e) => {
                                const newOutcomes = [...editedOutcomes];
                                newOutcomes[index] = e.target.value;
                                setEditedOutcomes(newOutcomes);
                              }}
                              className="flex-1 text-sm text-gray-700 border rounded px-2 py-1"
                            />
                          </div>
                        ))}
                        <button
                          onClick={() => setEditedOutcomes([...editedOutcomes, ''])}
                          className="text-xs text-blue-600 hover:text-blue-800"
                        >
                          + 成果を追加
                        </button>
                      </div>
                    ) : (
                      <ul className="space-y-2">
                        {editedOutcomes.map((outcome, index) => (
                          <li key={index} className="text-sm text-gray-700 flex items-start gap-2">
                            <span className="text-green-600 font-bold">•</span>
                            <span>{outcome}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                <div className="space-y-3">
                  {aiSuggestionsData && aiSuggestionsData.suggestions && (
                    <Button
                      onClick={handleGenerateActionPlan}
                      disabled={isGeneratingActionPlan || actionPlanStatus === 'generating'}
                      className="w-full text-white rounded-full shadow-md transition-all hover:shadow-lg border-0"
                      style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)' }}
                    >
                      {isGeneratingActionPlan ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          生成中...
                        </>
                      ) : actionPlanStatus === 'completed' ? (
                        <>
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          アクションプランを確認
                        </>
                      ) : (
                        <>
                          <Target className="mr-2 h-4 w-4" />
                          アクションプランを生成
                        </>
                      )}
                    </Button>
                  )}

                  {actionPlanStatus === 'completed' && workflowId && (
                    <Button
                      onClick={() => router.push(`/navi/action-plan?workflowId=${workflowId}`)}
                      variant="outline"
                      className="w-full rounded-full bg-white hover:bg-blue-50"
                      style={{ 
                        borderColor: '#3B82F6', 
                        color: '#3B82F6'
                      }}
                    >
                      アクションプランを確認する
                    </Button>
                  )}

                  <Button
                    onClick={() => setIsHearingMode(true)}
                    disabled={isProcessing}
                    className="w-full text-white rounded-full shadow-md transition-all hover:shadow-lg border-0"
                    style={{ background: 'linear-gradient(135deg, #FF7722 0%, #FFB088 100%)' }}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        提案を作成中...
                      </>
                    ) : (
                      <>
                        <Lightbulb className="mr-2 h-4 w-4" />
                        AI活用法を提案する
                      </>
                    )}
                  </Button>

                  <Button
                    onClick={handleGeneratePyramid}
                    disabled={isPyramidGenerating}
                    variant="outline"
                    className="w-full rounded-full bg-white hover:bg-blue-50"
                    style={{ 
                      borderColor: '#0080FF', 
                      color: '#0080FF'
                    }}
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

                  {pyramid && currentView === 'pyramid' && (
                    <Button
                      onClick={handleMapWorkflow}
                      disabled={isMappingWorkflow}
                      variant="outline"
                      className="w-full rounded-full bg-white hover:bg-blue-50"
                      style={{ 
                        borderColor: '#0080FF', 
                        color: '#0080FF'
                      }}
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

                  <Button
                    onClick={handleRegenerate}
                    disabled={isRegenerating || isProcessing || currentView === 'pyramid'}
                    variant="outline"
                    className="w-full rounded-full"
                  >
                    {isRegenerating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        再生成中...
                      </>
                    ) : (
                      'ワークフローを再生成'
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="h-full relative">
                {/* ReactFlowキャンバス */}
                {mobileTab === 'workflow' && (
                  <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onConnect={onConnect}
                    nodeTypes={nodeTypes}
                    fitView
                    attributionPosition="bottom-left"
                  >
                    <Controls />
                    <MiniMap />
                    <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
                  </ReactFlow>
                )}
                {mobileTab === 'pyramid' && pyramid && (
                  <ReactFlow
                    nodes={pyramidNodes}
                    edges={pyramidEdges}
                    onNodesChange={onPyramidNodesChange}
                    onEdgesChange={onPyramidEdgesChange}
                    nodeTypes={nodeTypes}
                    fitView
                    attributionPosition="bottom-left"
                  >
                    <Controls />
                    <MiniMap />
                    <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
                  </ReactFlow>
                )}
                
                {/* モバイル用フローティングアクションボタン */}
                <div className="absolute bottom-4 right-4 flex flex-col gap-2">
                  {mobileTab === 'workflow' && (
                    <>
                      <Button
                        onClick={handleAddNode}
                        size="sm"
                        className="rounded-full shadow-lg"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        ノード追加
                      </Button>
                      <Button
                        onClick={handleAutoLayout}
                        size="sm"
                        variant="outline"
                        className="rounded-full shadow-lg bg-white"
                      >
                        <Grid3x3 className="h-4 w-4 mr-1" />
                        整理
                      </Button>
                    </>
                  )}
                  {mobileTab === 'pyramid' && (
                    <>
                      <Button
                        onClick={handleAddPyramidNode}
                        size="sm"
                        className="rounded-full shadow-lg"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        要素追加
                      </Button>
                      <Button
                        onClick={handleAutoPyramidLayout}
                        size="sm"
                        variant="outline"
                        className="rounded-full shadow-lg bg-white"
                      >
                        <Grid3x3 className="h-4 w-4 mr-1" />
                        整理
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ページコンポーネント（ReactFlowProviderを使用するため分離）
export default function WorkflowEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
        </div>
      }
    >
      <ReactFlowProvider>
        <WorkflowEditorContent />
      </ReactFlowProvider>
    </Suspense>
  );
}
