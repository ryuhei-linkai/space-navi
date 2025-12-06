'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowRight, ChevronLeft, ChevronRight, ChevronDown, Copy, Check, Lightbulb, MessageSquare, Zap, Package } from 'lucide-react';

type Suggestion = {
  id: string;
  title: string;
  content: string;
  targetNode?: string; // どのワークフローノードに適用するか
  executionMode: 'chat' | 'agent';
  referencedTools?: {
    id: number;
    name: string;
    assetType: string;
    iconUrl: string | null;
  }[];
};

// アイコンを取得
function getIcon(index: number) {
  const icons = [Lightbulb, MessageSquare, Zap];
  const Icon = icons[index % icons.length];
  return <Icon className="h-5 w-5" />;
}

// マークダウンをHTMLに変換（シンプル版）
function renderMarkdown(text: string) {
  // 改行を保持しつつ、基本的なマークダウンをレンダリング
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  
  lines.forEach((line, index) => {
    // 見出し
    if (line.startsWith('### ')) {
      elements.push(<h3 key={index} className="text-base font-bold mt-3 mb-1">{line.slice(4)}</h3>);
    } else if (line.startsWith('## ')) {
      elements.push(<h2 key={index} className="text-lg font-bold mt-3 mb-1">{line.slice(3)}</h2>);
    } else if (line.startsWith('# ')) {
      elements.push(<h1 key={index} className="text-xl font-bold mt-3 mb-1">{line.slice(2)}</h1>);
    }
    // リスト
    else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <li key={index} className="ml-4 list-disc">{processInlineMarkdown(line.slice(2))}</li>
      );
    }
    else if (/^\d+\.\s/.test(line)) {
      const match = line.match(/^\d+\.\s(.+)/);
      if (match) {
        elements.push(
          <li key={index} className="ml-4 list-decimal">{processInlineMarkdown(match[1])}</li>
        );
      }
    }
    // 空行
    else if (line.trim() === '') {
      elements.push(<br key={index} />);
    }
    // 通常のテキスト
    else {
      elements.push(<p key={index} className="mb-1">{processInlineMarkdown(line)}</p>);
    }
  });
  
  return <div>{elements}</div>;
}

// インラインマークダウン（太字、イタリック、コードなど）
function processInlineMarkdown(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let currentText = text;
  let key = 0;
  
  // **太字**
  const boldRegex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match;
  
  while ((match = boldRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(<strong key={`bold-${key++}`}>{match[1]}</strong>);
    lastIndex = match.index + match[0].length;
  }
  
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  
  return parts.length > 0 ? parts : text;
}

function AIUsageSuggestionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dataParam = searchParams.get('data') || '{}';

  const [data, setData] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExecuting, setIsExecuting] = useState(false);
  
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // クリップボードにコピー
  const handleCopy = async (id: string, content: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
      alert('コピーに失敗しました');
    }
  };

  useEffect(() => {
    try {
      const parsedData = JSON.parse(decodeURIComponent(dataParam));
      setData(parsedData);
      generateSuggestions(parsedData);
    } catch (error) {
      console.error('Failed to parse data:', error);
      alert('データの解析に失敗しました');
      router.push('/navi');
    }
  }, []);

  // スクロール状態を更新
  const updateScrollButtons = () => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [suggestions]);

  const scroll = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = 400;
      carouselRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
      setTimeout(updateScrollButtons, 300);
    }
  };

  const generateSuggestions = async (dataObj: any) => {
    setIsLoading(true);
    try {
      // ワークフローノードとヒアリング結果を送信
      const workflowNodes = dataObj.workflow?.nodes?.map((node: any) => ({
        id: node.id,
        label: node.data?.label || node.label,
        description: node.data?.description || node.description,
      })) || [];

      const response = await fetch('/api/navi/usage-gen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: {
            workflowNodes,
            hearingResponses: dataObj.context || {},
          },
        }),
      });

      if (!response.ok) throw new Error('AI活用方法の生成に失敗しました');

      const responseData = await response.json();
      // suggestionsをSuggestion型に変換
      const formattedSuggestions = responseData.suggestions.map((s: any) => ({
        id: s.id,
        title: s.title,
        content: s.description,
        executionMode: 'chat' as const,
        referencedTools: s.referencedTools,
      }));
      setSuggestions(formattedSuggestions);
      setSelectedId(formattedSuggestions[0]?.id || '');
    } catch (error) {
      console.error('Suggestion generation error:', error);
      alert('エラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTryIt = async () => {
    const selected = suggestions.find(s => s.id === selectedId);
    if (!selected) return;

    setIsExecuting(true);

    try {
      // 会話を作成
      const conversationResponse = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: selected.title.slice(0, 50)
        }),
      });

      if (!conversationResponse.ok) throw new Error('会話の作成に失敗しました');

      const { conversation } = await conversationResponse.json();

      // チャット画面に遷移（活用方法の説明を初期メッセージとして送信）
      const initialMessage = `${selected.title}について詳しく教えてください。具体的にどう始めればいいですか？`;
      router.push(`/chat/${conversation.id}?autoSend=${encodeURIComponent(initialMessage)}`);
    } catch (error) {
      console.error('Execution error:', error);
      alert('実行に失敗しました');
      setIsExecuting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto mb-2"></div>
          <p className="text-sm text-gray-500">ワークフローに基づいてAI活用方法を考えています...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 py-8 px-6 max-w-7xl mx-auto">
      {/* ヘッダー */}
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <div className="w-12 h-12">
            <Image 
              src="/images/nabi.png" 
              alt="NAVI" 
              width={48} 
              height={48}
              className="w-full h-full object-contain"
            />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">
          おすすめのAI活用方法
        </h1>
        <p className="text-gray-600">
          あなたのワークフローに合わせた活用方法を提案します
        </p>
      </div>

      {/* ワークフローサマリー */}
      {data?.workflow && (
        <div className="bg-gray-50 rounded-2xl p-4">
          <div className="flex flex-wrap gap-2 justify-center">
            <span className="px-3 py-1 bg-white rounded-full text-sm text-gray-700 border">
              🎯 {data.workflow.objectiveAndOutcome.objective}
            </span>
            <span className="px-3 py-1 bg-white rounded-full text-sm text-gray-700 border">
              📊 {data.workflow.nodes.length}個のタスク
            </span>
          </div>
        </div>
      )}

      {/* カルーセル */}
      <div className="relative py-8">
        {/* 左ボタン */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white rounded-full shadow-lg hover:shadow-xl transition-all"
          >
            <ChevronLeft className="h-6 w-6 text-gray-700" />
          </button>
        )}

        {/* 左フェード */}
        {canScrollLeft && (
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-white to-transparent z-[5] pointer-events-none" />
        )}

        {/* カードコンテナ */}
        <div
          ref={carouselRef}
          className="flex gap-6 overflow-x-auto scrollbar-hide px-4 py-4"
          onScroll={updateScrollButtons}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {suggestions.map((suggestion, index) => {
            const isSelected = selectedId === suggestion.id;
            const isExpanded = expandedId === suggestion.id;
            const isCopied = copiedId === suggestion.id;
            const maxLength = 200;
            const needsExpansion = suggestion.content.length > maxLength;

            return (
              <Card
                key={suggestion.id}
                className={`flex-shrink-0 w-80 cursor-pointer transition-all duration-300 ${
                  isSelected
                    ? 'border-orange-500 border-2 shadow-2xl scale-105 bg-gradient-to-br from-orange-50 via-white to-orange-50'
                    : 'border-orange-200 hover:border-orange-300 hover:shadow-xl bg-white'
                } ${isExpanded ? 'h-auto' : 'h-96'}`}
                onClick={() => setSelectedId(suggestion.id)}
              >
                <CardContent className="p-6 flex flex-col relative h-full">
                  {/* 右上：コピーボタン */}
                  <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                    <button
                      onClick={(e) => handleCopy(suggestion.id, suggestion.content, e)}
                      className="p-1.5 hover:bg-orange-100 rounded-lg transition-colors opacity-50 hover:opacity-100"
                      title="コピー"
                    >
                      {isCopied ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4 text-orange-600" />
                      )}
                    </button>
                  </div>

                  {/* アイコンとタイトル */}
                  <div className="flex items-start gap-3 mb-4 pr-12">
                    <div className="p-2 bg-gradient-to-br from-orange-100 to-orange-200 rounded-lg text-orange-700">
                      {getIcon(index)}
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">
                      {suggestion.title}
                    </h3>
                  </div>

                  {/* 使用ツールのアイコン */}
                  {suggestion.referencedTools && suggestion.referencedTools.length > 0 && (
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      <span className="text-xs text-gray-500 font-medium">使用ツール:</span>
                      {suggestion.referencedTools.map((tool) => (
                        <div key={tool.id} className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2 py-1">
                          {tool.iconUrl ? (
                            <img 
                              src={tool.iconUrl} 
                              alt={tool.name}
                              className="w-4 h-4 object-contain rounded"
                              onError={(e) => {
                                // 画像読み込みエラー時はアイコンにフォールバック
                                e.currentTarget.style.display = 'none';
                                const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                                if (fallback) fallback.style.display = 'block';
                              }}
                            />
                          ) : null}
                          <Package className="w-4 h-4 text-gray-400" style={{ display: tool.iconUrl ? 'none' : 'block' }} />
                          <span className="text-xs font-medium text-gray-700">{tool.name}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 活用方法の説明 */}
                  <div className={`${isExpanded ? 'mb-3' : 'flex-1 overflow-hidden mb-3'}`}>
                    <div className={`text-sm text-gray-700 prose prose-sm max-w-none ${
                      isExpanded ? '' : 'line-clamp-6'
                    }`}>
                      {renderMarkdown(suggestion.content)}
                    </div>
                  </div>

                  {/* もっと見るボタン */}
                  {needsExpansion && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedId(isExpanded ? null : suggestion.id);
                      }}
                      className="flex items-center gap-1 text-sm text-orange-600 hover:text-orange-800 font-medium mb-2 transition-colors"
                    >
                      {isExpanded ? (
                        <>閉じる</>
                      ) : (
                        <>
                          もっと見る
                          <ChevronDown className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  )}

                  {/* 選択インジケーター */}
                  {isSelected && (
                    <div className="absolute bottom-4 right-4">
                      <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-full p-2 shadow-lg">
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* 右フェード */}
        {canScrollRight && (
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-white to-transparent z-[5] pointer-events-none" />
        )}

        {/* 右ボタン */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white rounded-full shadow-lg hover:shadow-xl transition-all"
          >
            <ChevronRight className="h-6 w-6 text-gray-700" />
          </button>
        )}
      </div>

      {/* アクションボタン */}
      <div className="flex flex-col items-center gap-4 pt-4">
        <Button
          onClick={handleTryIt}
          disabled={!selectedId || isExecuting}
          className="bg-black hover:bg-gray-800 text-white px-8 py-3 text-lg rounded-full shadow-lg hover:shadow-xl transition-all"
        >
          {isExecuting ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              準備中...
            </>
          ) : (
            <>
              この活用方法を試してみる
              <ArrowRight className="ml-2 h-5 w-5" />
            </>
          )}
        </Button>

        <Button
          variant="outline"
          onClick={() => router.push('/navi')}
          className="rounded-full"
        >
          最初からやり直す
        </Button>
      </div>
    </div>
  );
}

export default function AIUsageSuggestionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
        </div>
      }
    >
      <AIUsageSuggestionContent />
    </Suspense>
  );
}

