'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Presentation,
  BarChart3,
  HelpCircle,
  FileText,
  ClipboardList,
  Loader2,
  Download,
} from 'lucide-react';

interface AgentSidebarProps {
  storeId: number;
  hasFiles: boolean;
}

type AgentType = 'slide' | 'infographic' | 'quiz' | 'summary' | 'report';

const agents = [
  {
    type: 'slide' as AgentType,
    name: 'スライド生成',
    description: 'プレゼン用スライドを作成',
    icon: Presentation,
    requiresTopic: true,
  },
  {
    type: 'infographic' as AgentType,
    name: 'インフォグラフィック',
    description: 'データを視覚化',
    icon: BarChart3,
    requiresTopic: true,
  },
  {
    type: 'quiz' as AgentType,
    name: 'クイズ生成',
    description: '学習用クイズを作成',
    icon: HelpCircle,
    requiresTopic: true,
  },
  {
    type: 'summary' as AgentType,
    name: '要約',
    description: '内容を要約',
    icon: FileText,
    requiresTopic: false,
  },
  {
    type: 'report' as AgentType,
    name: 'レポート生成',
    description: '詳細なレポートを作成',
    icon: ClipboardList,
    requiresTopic: true,
  },
];

export function AgentSidebar({ storeId, hasFiles }: AgentSidebarProps) {
  const [activeAgent, setActiveAgent] = useState<AgentType | null>(null);
  const [output, setOutput] = useState<string>('');
  const [topic, setTopic] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);

  const executeAgent = async (agentType: AgentType, requiresTopic: boolean) => {
    if (!hasFiles) {
      alert('まずファイルをアップロードしてください');
      return;
    }

    if (requiresTopic && !topic.trim()) {
      alert('トピックを入力してください');
      return;
    }

    setIsExecuting(true);
    setActiveAgent(agentType);

    try {
      const response = await fetch(
        `/api/tabi/stores/${storeId}/agents/${agentType}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: topic.trim() || undefined,
            language: 'ja',
            detailLevel: 'detailed',
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '実行に失敗しました');
      }

      const data = await response.json();
      setOutput(data.output);
    } catch (error: any) {
      console.error('Failed to execute agent:', error);
      alert(`エラーが発生しました: ${error.message}`);
    } finally {
      setIsExecuting(false);
    }
  };

  const downloadOutput = () => {
    const blob = new Blob([output], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeAgent}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col bg-gray-50 border-l border-gray-200">
      {/* ヘッダー */}
      <div className="p-4 border-b border-gray-200">
        <h2 className="font-semibold text-gray-900 mb-1">エージェント</h2>
        <p className="text-xs text-gray-500">ファイルから生成</p>
      </div>

      {/* エージェントカード一覧 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {agents.map((agent) => {
          const Icon = agent.icon;
          const isActive = activeAgent === agent.type;

          return (
            <Card
              key={agent.type}
              className={`cursor-pointer transition-all ${
                isActive ? 'ring-2 ring-black' : 'hover:shadow-md'
              }`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3 mb-3">
                  <div className="p-2 bg-gray-100 rounded-lg">
                    <Icon className="h-5 w-5 text-gray-700" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-sm text-gray-900 mb-1">
                      {agent.name}
                    </h3>
                    <p className="text-xs text-gray-600">
                      {agent.description}
                    </p>
                  </div>
                </div>

                {agent.requiresTopic && isActive && (
                  <input
                    type="text"
                    placeholder="トピックを入力..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black mb-2"
                    disabled={isExecuting}
                  />
                )}

                <Button
                  size="sm"
                  onClick={() => executeAgent(agent.type, agent.requiresTopic)}
                  disabled={isExecuting || !hasFiles}
                  className="w-full bg-black hover:bg-gray-800 text-white text-xs"
                >
                  {isExecuting && isActive ? (
                    <>
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                      実行中...
                    </>
                  ) : (
                    '実行'
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 出力エリア */}
      {output && (
        <div className="border-t border-gray-200 p-4 bg-white max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-medium text-sm text-gray-900">出力結果</h3>
            <Button
              size="sm"
              variant="outline"
              onClick={downloadOutput}
              className="text-xs"
            >
              <Download className="h-3 w-3 mr-1" />
              ダウンロード
            </Button>
          </div>
          <pre className="text-xs text-gray-700 whitespace-pre-wrap bg-gray-50 p-3 rounded-lg">
            {output}
          </pre>
        </div>
      )}
    </div>
  );
}

