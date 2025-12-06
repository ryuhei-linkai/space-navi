'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { 
  X,
  ArrowRight,
  CheckCircle2,
  Loader2
} from 'lucide-react';

type ToolCall = {
  type: 'show_cards';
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

type NaviHearingModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (generatedPrompt: string) => void;
};

const INITIAL_CATEGORIES = [
  { id: 'consultation', label: '壁打ち・相談', description: 'アイデアの整理、方向性の相談' },
  { id: 'document', label: '文書・資料作成', description: 'レポート、プレゼン資料など' },
  { id: 'analysis', label: '分析・調査', description: 'データ分析、市場調査など' },
  { id: 'ideation', label: 'アイデア創出', description: '新しいコンセプトの発想' },
  { id: 'coding', label: 'コーディング支援', description: '新機能開発、バグ修正など' },
  { id: 'business_doc', label: 'ビジネス文書', description: 'メール、稟議、提案書など' },
];

export function NaviHearingModal({ isOpen, onClose, onComplete }: NaviHearingModalProps) {
  const [currentStep, setCurrentStep] = useState<'category' | 'hearing'>('category');
  const [conversationHistory, setConversationHistory] = useState<any[]>([]);
  const [currentToolCall, setCurrentToolCall] = useState<ToolCall | null>(null);
  const [selectedCards, setSelectedCards] = useState<SelectedCard[]>([]);
  const [textInput, setTextInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // モーダルを開いた時にリセット
  useEffect(() => {
    if (isOpen) {
      setCurrentStep('category');
      setConversationHistory([]);
      setCurrentToolCall(null);
      setSelectedCards([]);
      setTextInput('');
      setIsProcessing(false);
    }
  }, [isOpen]);

  const handleCategoryClick = (category: SelectedCard) => {
    const isSelected = selectedCards.some(c => c.id === category.id);
    if (isSelected) {
      setSelectedCards(selectedCards.filter(c => c.id !== category.id));
    } else {
      setSelectedCards([...selectedCards, category]);
    }
  };

  const startHearing = async () => {
    setCurrentStep('hearing');
    setIsProcessing(true);
    
    const cardTexts = selectedCards.map(card => card.label).join(', ');
    const fullMessage = cardTexts 
      ? (textInput ? `${cardTexts}\n\n${textInput}` : cardTexts)
      : (textInput || 'スキップ');
    
    setSelectedCards([]);
    setTextInput('');
    
    try {
      const response = await fetch('/api/navi/hearing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: `選択したカテゴリー: ${fullMessage}。このカテゴリーについて、次に必要な情報をヒアリングしてください。`,
          conversationHistory: []
        }),
      });

      if (!response.ok) throw new Error('ヒアリングの開始に失敗しました');

      const data = await response.json();
      
      if (data.conversationHistory) {
        setConversationHistory(data.conversationHistory);
      }
      
      if (data.toolCalls && data.toolCalls.length > 0) {
        setCurrentToolCall(data.toolCalls[0]);
      }
      
      if (data.isComplete && data.context) {
        // ヒアリング完了：プロンプトを生成
        await generateAndInsertPrompt(data.context, data.recommendedMode);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('エラーが発生しました');
      setCurrentStep('category');
    } finally {
      setIsProcessing(false);
    }
  };

  const sendResponse = async () => {
    setIsProcessing(true);
    
    const cardTexts = selectedCards.map(card => card.label).join(', ');
    const fullMessage = cardTexts 
      ? (textInput ? `${cardTexts}\n\n${textInput}` : cardTexts)
      : (textInput || 'スキップ');
    
    setSelectedCards([]);
    setTextInput('');
    setCurrentToolCall(null);

    try {
      const response = await fetch('/api/navi/hearing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: fullMessage,
          conversationHistory
        }),
      });

      if (!response.ok) throw new Error('応答の送信に失敗しました');

      const data = await response.json();
      
      if (data.conversationHistory) {
        setConversationHistory(data.conversationHistory);
      }
      
      if (data.toolCalls && data.toolCalls.length > 0) {
        setCurrentToolCall(data.toolCalls[0]);
      }
      
      if (data.isComplete && data.context) {
        // ヒアリング完了：プロンプトを生成
        await generateAndInsertPrompt(data.context, data.recommendedMode);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('エラーが発生しました');
    } finally {
      setIsProcessing(false);
    }
  };

  const generateAndInsertPrompt = async (context: any, mode: string) => {
    try {
      const response = await fetch('/api/navi/prompt-gen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context,
          recommendedMode: mode,
        }),
      });

      if (!response.ok) throw new Error('プロンプト生成に失敗しました');

      const data = await response.json();
      
      // 最初のプロンプトを使用
      if (data.prompts && data.prompts.length > 0) {
        onComplete(data.prompts[0].content);
        onClose();
      }
    } catch (error) {
      console.error('Prompt generation error:', error);
      alert('プロンプト生成に失敗しました');
    }
  };

  const handleCardClick = (card: SelectedCard) => {
    const isSelected = selectedCards.some(c => c.id === card.id);
    if (isSelected) {
      setSelectedCards(selectedCards.filter(c => c.id !== card.id));
    } else {
      setSelectedCards([...selectedCards, card]);
    }
  };

  const removeSelectedCard = (cardId: string) => {
    setSelectedCards(selectedCards.filter(c => c.id !== cardId));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* ヘッダー */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6">
              <Image 
                src="/images/navi.png" 
                alt="NAVI" 
                width={24} 
                height={24}
                className="w-full h-full object-contain"
              />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">NAVIヒアリング</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="h-6 w-6 text-gray-600" />
          </button>
        </div>

        {/* コンテンツ */}
        <div className="p-6 space-y-6">
          {/* 質問テキスト */}
          <div className="text-center space-y-2">
            {currentStep === 'category' ? (
              <>
                <h3 className="text-xl font-semibold text-gray-900">
                  まず、やりたいことのカテゴリーを選んでください
                </h3>
                <p className="text-gray-600">
                  最も近いものを1つお選びください
                </p>
              </>
            ) : currentToolCall ? (
              <>
                <h3 className="text-xl font-semibold text-gray-900">
                  {currentToolCall.question}
                </h3>
                {currentToolCall.description && (
                  <p className="text-gray-600">
                    {currentToolCall.description}
                  </p>
                )}
              </>
            ) : null}
          </div>

          {/* テキスト入力エリア */}
          <div className="border border-gray-300 rounded-3xl px-4 py-2.5 bg-white">
            {selectedCards.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {selectedCards.map((card) => (
                  <div
                    key={card.id}
                    className="inline-flex items-center gap-2 text-white px-3 py-1.5 rounded-full text-sm"
                    style={{ background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)' }}
                  >
                    <span>{card.label}</span>
                    <button
                      onClick={() => removeSelectedCard(card.id)}
                      className="hover:bg-white/20 rounded-full p-0.5 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="カードを選択するか、ここに詳細を入力してください..."
              rows={1}
              disabled={isProcessing}
              className="w-full resize-none border-0 focus:outline-none focus:ring-0 p-0 text-gray-900 placeholder-gray-400 bg-transparent mb-2"
              style={{ minHeight: '32px', maxHeight: '120px' }}
            />

            <div className="flex items-center justify-end">
              <button
                onClick={currentStep === 'category' ? startHearing : sendResponse}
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
            </div>
          </div>

          {/* カテゴリーカード（ステップ1） */}
          {currentStep === 'category' && (
            <div className="grid grid-cols-2 gap-3">
              {INITIAL_CATEGORIES.map((category) => {
                const isSelected = selectedCards.some(c => c.id === category.id);
                
                return (
                  <Card
                    key={category.id}
                    className={`cursor-pointer transition-all ${
                      isSelected
                        ? 'border-2 shadow-md bg-gray-50'
                        : 'border-gray-200 hover:shadow-lg hover:border-gray-400'
                    }`}
                    style={isSelected ? { borderColor: '#0080FF' } : {}}
                    onClick={() => !isProcessing && handleCategoryClick(category)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold text-sm mb-1">
                            {category.label}
                          </h4>
                          <p className="text-xs text-gray-600">
                            {category.description}
                          </p>
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="h-5 w-5 flex-shrink-0 ml-2" style={{ color: '#0080FF' }} />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* AIが生成したカード（ステップ2以降） */}
          {currentToolCall?.type === 'show_cards' && currentStep === 'hearing' && (
            <div className="grid grid-cols-2 gap-3">
              {currentToolCall.options?.map((option) => {
                const isSelected = selectedCards.some(c => c.id === option.id);
                
                return (
                  <Card
                    key={option.id}
                    className={`cursor-pointer transition-all ${
                      isSelected
                        ? 'border-2 shadow-md bg-gray-50'
                        : 'border-gray-200 hover:shadow-lg hover:border-gray-400'
                    }`}
                    style={isSelected ? { borderColor: '#0080FF' } : {}}
                    onClick={() => !isProcessing && handleCardClick(option)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold text-sm mb-1">
                            {option.label}
                          </h4>
                          {option.description && (
                            <p className="text-xs text-gray-600">
                              {option.description}
                            </p>
                          )}
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="h-5 w-5 flex-shrink-0 ml-2" style={{ color: '#0080FF' }} />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* ローディング */}
          {isProcessing && !currentToolCall && (
            <div className="flex flex-col items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin mb-2" style={{ color: '#0080FF' }} />
              <p className="text-gray-600">考え中...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

