'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  ArrowRight,
  CheckCircle2,
  Loader2,
  X,
  Paperclip,
} from 'lucide-react';

// ツール呼び出しの型定義
type ToolCall = {
  type: 'show_cards' | 'show_text_input' | 'show_cards_with_text';
  question?: string;
  description?: string;
  options?: Array<{
    id: string;
    label: string;
    description?: string;
  }>;
};

type SelectedCard = {
  id: string;
  label: string;
  description?: string;
};

type ConversationMessage = {
  role: 'user' | 'assistant';
  content: string;
};

// 固定のカテゴリー選択肢（ステップ1: 役職・役割）- 宇宙業界向け
const INITIAL_CATEGORIES = [
  {
    id: 'satellite_engineer',
    label: '衛星設計エンジニア',
    description: '構造系、推進系、電気系など衛星システムの設計',
  },
  {
    id: 'systems_engineer',
    label: 'システムエンジニア',
    description: 'システム全体の統合、要求分析、検証など',
  },
  {
    id: 'project_manager',
    label: 'プロジェクトマネージャー',
    description: 'ミッション計画、スケジュール管理、チーム統括',
  },
  {
    id: 'researcher',
    label: '研究者',
    description: '宇宙科学、天文学、材料研究など',
  },
  {
    id: 'operator',
    label: 'オペレーター',
    description: '衛星運用、地上局管制、データ取得など',
  },
  {
    id: 'business_dev',
    label: 'ビジネス開発',
    description: '新規事業、市場開拓、パートナーシップ構築',
  },
];

export default function NaviStartPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<'category' | 'hearing'>('category');
  const [selectedRoleId, setSelectedRoleId] = useState<string>(''); // 選択された役職ID
  const [conversationHistory, setConversationHistory] = useState<ConversationMessage[]>([]);
  const [currentToolCall, setCurrentToolCall] = useState<ToolCall | null>(null);
  const [selectedCards, setSelectedCards] = useState<SelectedCard[]>([]);
  const [textInput, setTextInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  // カテゴリーカードをクリック（複数選択可能）
  const handleCategoryClick = (category: SelectedCard) => {
    const isSelected = selectedCards.some(c => c.id === category.id);
    if (isSelected) {
      setSelectedCards(selectedCards.filter(c => c.id !== category.id));
    } else {
      setSelectedCards([...selectedCards, category]);
    }
  };

  // 最初の送信でヒアリングを開始
  const startHearingFromCategory = async () => {
    setCurrentStep('hearing');
    setIsProcessing(true);
    
    const cardTexts = selectedCards.map(card => card.label).join(', ');
    const fullMessage = cardTexts 
      ? (textInput ? `${cardTexts}\n\n${textInput}` : cardTexts)
      : (textInput || 'スキップ');
    
    // 選択された役職IDを保存（最初の1つ）
    const roleId = selectedCards[0]?.id || 'common';
    setSelectedRoleId(roleId);
    
    const previousCards = selectedCards;
    const previousText = textInput;
    setSelectedCards([]);
    setTextInput('');
    
    try {
      const response = await fetch('/api/navi/hearing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: `役職・職種: ${fullMessage}`,
          conversationHistory: [],
          selectedRoleId: roleId, // 役職IDを渡す
        }),
      });

      if (!response.ok) throw new Error('ヒアリングの開始に失敗しました');

      const data = await response.json();
      
      if (data.conversationHistory) {
        setConversationHistory(data.conversationHistory);
      }
      
      handleAgentResponse(data);
    } catch (error) {
      console.error('Error:', error);
      alert('エラーが発生しました');
      setCurrentStep('category');
      setSelectedCards(previousCards);
      setTextInput(previousText);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAgentResponse = async (data: any) => {
    if (data.conversationHistory) {
      setConversationHistory(data.conversationHistory);
    }

    // ヒアリング完了の場合 → 非同期ワークフロー生成を開始し、My Flowsへリダイレクト
    if (data.isComplete) {
      setIsNavigating(true);
      
      try {
        // 非同期ワークフロー生成APIを呼び出し
        const response = await fetch('/api/navi/workflow-gen-async', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ context: data.context }),
        });

        if (!response.ok) throw new Error('ワークフロー生成の開始に失敗しました');

        const result = await response.json();
        const { workflowId } = result;

        console.log('Workflow generation started:', workflowId);

        // My Flows一覧ページへリダイレクト（生成中のカードが表示される）
        router.push('/my-flows');
      } catch (error) {
        console.error('Failed to start workflow generation:', error);
        alert('ワークフロー生成の開始に失敗しました');
        setIsNavigating(false);
      }
      return;
    }

    // ツール呼び出しがある場合は表示
    if (data.toolCalls && data.toolCalls.length > 0) {
      setCurrentToolCall(data.toolCalls[0]);
    }
  };

  const sendUserResponse = async () => {
    if (currentStep === 'category') {
      startHearingFromCategory();
      return;
    }

    const cardTexts = selectedCards.map(card => card.label).join(', ');
    const fullMessage = cardTexts 
      ? (textInput ? `${cardTexts}\n\n${textInput}` : cardTexts)
      : (textInput || 'スキップ');

    setIsProcessing(true);
    
    const previousCards = selectedCards;
    const previousText = textInput;
    setSelectedCards([]);
    setTextInput('');
    setCurrentToolCall(null);

    try {
      const apiResponse = await fetch('/api/navi/hearing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: fullMessage,
          conversationHistory,
          selectedRoleId, // 役職IDを渡す
        }),
      });

      if (!apiResponse.ok) throw new Error('応答の送信に失敗しました');

      const data = await apiResponse.json();
      handleAgentResponse(data);
    } catch (error) {
      console.error('Error:', error);
      alert('エラーが発生しました');
      setSelectedCards(previousCards);
      setTextInput(previousText);
    } finally {
      setIsProcessing(false);
    }
  };

  // カードを選択
  const handleCardClick = (card: SelectedCard) => {
    const isSelected = selectedCards.some(c => c.id === card.id);
    if (isSelected) {
      setSelectedCards(selectedCards.filter(c => c.id !== card.id));
    } else {
      setSelectedCards([...selectedCards, card]);
    }
  };

  // 選択カードを削除
  const removeSelectedCard = (cardId: string) => {
    setSelectedCards(selectedCards.filter(c => c.id !== cardId));
  };

  // 途中で活用法を聞く（スキップ）
  const handleEarlyCompletion = async () => {
    const collectedInfo = conversationHistory
      .filter(h => h.role === 'user')
      .map(h => h.content)
      .join('\n');

    const earlyContext = {
      role: collectedInfo,
      challenge: '',
      environment: '',
      isEarlyCompletion: true,
    };

    setIsNavigating(true);

    try {
      // 非同期ワークフロー生成APIを呼び出し
      const response = await fetch('/api/navi/workflow-gen-async', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: earlyContext }),
      });

      if (!response.ok) throw new Error('ワークフロー生成の開始に失敗しました');

      const result = await response.json();
      const { workflowId } = result;

      // My Flows一覧ページへリダイレクト
      router.push('/my-flows');
    } catch (error) {
      console.error('Failed to start workflow generation:', error);
      alert('ワークフロー生成の開始に失敗しました');
      setIsNavigating(false);
    }
  };

  // 進捗計算（役職により4-5ステップ）
  const totalSteps = 5; // 平均的なステップ数
  const currentStepNumber = currentStep === 'category' ? 0 : conversationHistory.filter(h => h.role === 'user').length;
  const progress = Math.min((currentStepNumber / totalSteps) * 100, 90);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pt-8">
      {/* ステップ表示 & プログレスバー（ステップ2以降で表示） */}
      {currentStep !== 'category' && (
        <>
          <div className="flex justify-between text-sm text-gray-600">
            <span>ステップ {currentStepNumber + 1} / {totalSteps}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-black rounded-full h-2 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </>
      )}

      {/* 質問テキスト（テキスト入力欄の上） */}
      <div className="text-center space-y-2">
        {currentStep === 'category' ? (
          <>
            <h2 className="text-xl font-semibold text-gray-900">
              まず、あなたの役割や職種を選んでください
            </h2>
            <p className="text-gray-600">
              最適なAI活用法を提案するために必要です
            </p>
          </>
        ) : currentToolCall ? (
          <>
            <h2 className="text-xl font-semibold text-gray-900">
              {currentToolCall.question}
            </h2>
            {currentToolCall.description && (
              <p className="text-gray-600">
                {currentToolCall.description}
              </p>
            )}
          </>
        ) : null}
      </div>

      {/* テキスト入力エリア（常時表示） */}
      <div>
        {/* 丸角の四角枠 */}
        <div className="border border-gray-300 rounded-3xl px-4 py-2.5 bg-white shadow-sm">
          {/* 選択されたカードをタグ表示 */}
          {selectedCards.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {selectedCards.map((card) => (
                <div
                  key={card.id}
                  className="inline-flex items-center gap-2 bg-black text-white px-3 py-1.5 rounded-full text-sm"
                >
                  <span>{card.label}</span>
                  <button
                    onClick={() => removeSelectedCard(card.id)}
                    className="hover:bg-gray-700 rounded-full p-0.5 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* テキスト入力欄 */}
          <div className="relative mb-2">
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="カードで選択できない場合や、補足情報があればここに入力してください"
              rows={1}
              disabled={isProcessing}
              className="w-full resize-none border-0 focus:outline-none focus:ring-0 p-0 text-gray-900 placeholder-gray-400 bg-transparent"
              style={{
                minHeight: '32px',
                maxHeight: '200px',
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  sendUserResponse();
                }
              }}
            />
          </div>

          {/* 下部のコントロール */}
          <div className="flex items-center justify-between">
            {/* 左側：ツールボタン */}
            <div className="flex items-center gap-1">
              <label className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-full transition-colors cursor-pointer">
                <Paperclip className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">コンテキストを追加</span>
                <input type="file" className="hidden" onChange={(e) => {
                  if (e.target.files?.length) {
                    alert('ファイルが選択されました（アップロード機能は未実装です）');
                  }
                }} />
              </label>
            </div>

            {/* 右側：ボタングループ */}
            <div className="flex items-center gap-2">
              {/* 次へボタン */}
              <button
                onClick={sendUserResponse}
                disabled={isProcessing || (selectedCards.length === 0 && !textInput.trim())}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-black hover:bg-gray-800 text-white rounded-full text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    送信中...
                  </>
                ) : (
                  <>
                    次へ
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {/* 活用法を聞くボタン（ステップ2以降のみ表示） */}
              {currentStep === 'hearing' && conversationHistory.filter(h => h.role === 'user').length > 0 && (
                <button
                  onClick={handleEarlyCompletion}
                  disabled={isProcessing}
                  className="relative px-4 py-1.5 text-sm font-medium text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl overflow-hidden group"
                  style={{
                    background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 50%, #FFFFFF 100%)',
                  }}
                >
                  <div 
                    className="absolute inset-0 opacity-30 group-hover:opacity-50 transition-opacity"
                    style={{
                      background: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%)',
                    }}
                  />
                  <span className="relative z-10">活用法を聞く</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ヘルプテキスト */}
        <p className="text-xs text-gray-500 mt-2 text-center">
          {selectedCards.length > 0 && `${selectedCards.length}個選択中 • `}
          Cmd/Ctrl + Enter で送信
        </p>
      </div>

      {/* ステップ1: 固定のカテゴリー選択 */}
      {currentStep === 'category' && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {INITIAL_CATEGORIES.map((category) => {
              const isSelected = selectedCards.some(c => c.id === category.id);
              
              return (
                <Card
                  key={category.id}
                  className={`cursor-pointer transition-all ${
                    isSelected
                      ? 'border-black border-2 shadow-md bg-gray-50'
                      : 'border-gray-200 hover:shadow-lg hover:border-gray-400'
                  }`}
                  onClick={() => !isProcessing && handleCategoryClick(category)}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className={`font-semibold mb-1 ${
                          isSelected ? 'text-black' : 'text-gray-900'
                        }`}>
                          {category.label}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {category.description}
                        </p>
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="h-5 w-5 text-black flex-shrink-0 ml-2" />
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* カード選択肢（ステップ2以降） */}
      {currentToolCall?.type === 'show_cards' && currentStep === 'hearing' && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentToolCall.options?.map((option) => {
              const isSelected = selectedCards.some(c => c.id === option.id);
              
              return (
                <Card
                  key={option.id}
                  className={`cursor-pointer transition-all ${
                    isSelected
                      ? 'border-black border-2 shadow-md bg-gray-50'
                      : 'border-gray-200 hover:shadow-lg hover:border-gray-400'
                  }`}
                  onClick={() => !isProcessing && handleCardClick(option)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className={`font-semibold mb-1 ${
                          isSelected ? 'text-black' : 'text-gray-900'
                        }`}>
                          {option.label}
                        </h3>
                        {option.description && (
                          <p className="text-sm text-gray-600">
                            {option.description}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="h-5 w-5 text-black flex-shrink-0 ml-2" />
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <p className="text-center text-sm text-gray-500">
            複数選択可能です。選択したら上の送信ボタンを押してください。
          </p>
        </div>
      )}

      {/* ローディングオーバーレイ（遷移中） */}
      {isNavigating && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-black mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900">ワークフロー生成を開始しました</h2>
            <p className="text-gray-500 mt-2">My Flowsページへ移動します...</p>
          </div>
        </div>
      )}

      {/* ローディング中（カードなし・AI思考中） */}
      {isProcessing && !isNavigating && !currentToolCall && (
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin text-black" />
              <p className="text-gray-600">考え中...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* フッター */}
      {currentStep === 'category' && !isProcessing && (
        <div className="text-center pt-8">
          <p className="text-sm text-gray-500 mb-3">または</p>
          <div className="flex justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => router.push('/chat')}
              className="rounded-full"
            >
              通常のチャットを開始
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push('/use-cases')}
              className="rounded-full"
            >
              ユースケースを見る
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
