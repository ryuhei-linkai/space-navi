'use client';

import { useState, useRef, useEffect } from 'react';
import useSWR from 'swr';
import { 
  Sparkles, X, PenSquare, ChevronsRight, MessageSquare, Plus, Loader2, ChevronDown 
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MultimodalInput } from '@/components/chat/multimodal-input';

// AI活用提案の型定義（簡易版）
type AIUsageSuggestion = {
  id: string;
  title: string;
  description: string;
  tool: string;
};

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeSuggestions, setActiveSuggestions] = useState<AIUsageSuggestion[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'assistant', content: string}[]>([]);
  const [isChatSending, setIsChatSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // 会話履歴の取得
  const { data: conversations } = useSWR('/api/conversations', async (url) => {
    const res = await fetch(url);
    return res.json();
  });

  // カスタムイベントのリッスン（ワークフロー画面からの連携用）
  useEffect(() => {
    const handleAddSuggestion = (event: CustomEvent<AIUsageSuggestion>) => {
      const suggestion = event.detail;
      setActiveSuggestions(prev => {
        if (prev.some(s => s.id === suggestion.id)) return prev;
        return [...prev, suggestion];
      });
      setIsOpen(true);
      
      if (chatHistory.length === 0) {
        setChatHistory([
          { role: 'assistant', content: 'こんにちは！NAVIアシスタントです 👋\n\nワークフローのAI活用について、具体的な実装方法や使い方を一緒に考えていきましょう。\n\n「この提案、どうやって実現するの？」\n「もっと効率的な方法はある？」\n「初めてで何から始めればいいか分からない」\n\nどんな質問でも大丈夫です。あなたの「やりたい」を、一緒に「できる」に変えていきましょう！✨' }
        ]);
      }
    };

    window.addEventListener('add-ai-suggestion', handleAddSuggestion as EventListener);
    return () => {
      window.removeEventListener('add-ai-suggestion', handleAddSuggestion as EventListener);
    };
  }, [chatHistory.length]);

  const handleRemoveSuggestion = (suggestionId: string) => {
    setActiveSuggestions(prev => prev.filter(s => s.id !== suggestionId));
  };

  const handleSwitchConversation = async (conversationId: string) => {
    setCurrentConversationId(conversationId);
    // TODO: 実際の会話履歴をAPIから取得
    setChatHistory([{ role: 'assistant', content: 'こんにちは！会話を再開しますね。前回の続きからでも、新しい質問でも、お気軽にどうぞ！' }]);
  };

  const handleNewChat = () => {
    setActiveSuggestions([]);
    setChatHistory([{ role: 'assistant', content: '新しいチャットを開始します！👋\n\nAI活用やワークフローについて、何でもお聞きください。具体的な実装方法から、「こんなことできる？」という相談まで、なんでもOKです！' }]);
    setCurrentConversationId(null);
  };

  const handleSendChat = async (text: string) => {
    if (!text.trim() || isChatSending) return;

    const userMessage = { role: 'user' as const, content: text };
    setChatHistory(prev => [...prev, userMessage]);
    setIsChatSending(true);

    try {
      // 全チャット履歴とAI提案を含めてAPIに送信
      const response = await fetch('/api/global-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...chatHistory, userMessage],
          suggestions: activeSuggestions,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '応答の生成に失敗しました');
      }

      const data = await response.json();

        setChatHistory(prev => [...prev, { 
          role: 'assistant', 
        content: data.message.content 
        }]);
    } catch (error: any) {
      console.error('Chat error:', error);
      
      // エラーメッセージをチャットに表示
      setChatHistory(prev => [...prev, { 
        role: 'assistant', 
        content: `申し訳ございません。エラーが発生しました。\n\n${error.message || '不明なエラー'}\n\nもう一度お試しください。` 
      }]);
    } finally {
      setIsChatSending(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isOpen]);

  return (
    <div className="flex min-h-screen overflow-hidden">
      {/* メインコンテンツエリア */}
      <div className={`flex-1 transition-all duration-300 ease-in-out ${isOpen ? 'sm:mr-[400px]' : ''}`}>
        {children}
      </div>

      {/* 常駐ボタン（青背景・白アイコンに変更） */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 p-4 rounded-full shadow-xl hover:scale-105 transition-all z-[9999] group border-0"
          style={{
            background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
          }}
        >
          <Sparkles className="h-6 w-6 text-white group-hover:rotate-12 transition-transform" fill="white" />
        </button>
      )}

      {/* チャットサイドバー */}
      <div 
        className={`fixed right-0 top-0 bottom-0 w-full sm:w-[400px] flex flex-col transition-transform duration-300 ease-in-out z-[9999] ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ 
          backgroundColor: '#f9f8f7',
          boxShadow: 'none',
          borderLeft: '0.5px solid #d1d5db' 
        }}
      >
        {/* ヘッダー */}
        <div className="p-4 flex justify-between items-center sticky top-0 z-10" style={{ backgroundColor: '#f9f8f7' }}>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1 text-sm font-semibold text-gray-900 hover:text-gray-600 transition-colors">
                  {currentConversationId 
                    ? (conversations?.conversations?.find((c: any) => c.id === currentConversationId)?.title || '会話履歴')
                    : '新しいAIチャット'}
                  <ChevronDown className="h-4 w-4 text-gray-500" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64 max-h-80 overflow-y-auto z-[10000]">
                <DropdownMenuItem onClick={handleNewChat} className="cursor-pointer font-medium">
                  <Plus className="mr-2 h-4 w-4" /> 新しいチャット
                </DropdownMenuItem>
                {conversations?.conversations?.map((conv: any) => (
                  <DropdownMenuItem 
                    key={conv.id} 
                    onClick={() => handleSwitchConversation(conv.id)}
                    className="cursor-pointer"
                  >
                    <MessageSquare className="mr-2 h-4 w-4 text-gray-400" />
                    <span className="truncate">{conv.title}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="flex items-center gap-1">
            <button 
              onClick={handleNewChat}
              className="p-1.5 hover:bg-gray-200 rounded-full text-gray-500 transition-colors"
              title="新規チャット"
            >
              <PenSquare className="h-4 w-4" />
            </button>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-gray-200 rounded-full text-gray-500 transition-colors"
              title="サイドバーを閉じる"
            >
              <ChevronsRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* チャット履歴 */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-6" style={{ backgroundColor: '#f9f8f7' }}>
          {chatHistory.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[90%] px-4 py-3 text-sm ${
                msg.role === 'user' 
                  ? 'bg-gray-200 text-gray-900 rounded-2xl' 
                  : 'bg-transparent text-gray-900'
              }`}>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              </div>
            </div>
          ))}
          {isChatSending && (
            <div className="flex justify-start px-4 py-3">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* 入力エリア */}
        <div className="p-4" style={{ backgroundColor: '#f9f8f7' }}>
          {/* 選択中のAI活用提案タグ */}
          <div className="flex flex-wrap gap-2 mb-3">
            {activeSuggestions.map((suggestion) => (
              <div 
                key={suggestion.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium shadow-sm animate-in slide-in-from-bottom-2 max-w-full group cursor-pointer hover:opacity-90 transition-opacity"
                style={{
                  background: 'linear-gradient(135deg, #FF7722 0%, #FFB088 100%)',
                  color: 'white',
                }}
              >
                <Sparkles className="h-3.5 w-3.5 text-white flex-shrink-0" fill="white" />
                <span className="truncate max-w-[150px]">{suggestion.title}</span>
                <button
                  onClick={() => handleRemoveSuggestion(suggestion.id)}
                  className="ml-1 p-0.5 rounded-full hover:bg-white/20 text-white transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <MultimodalInput 
            onSubmit={handleSendChat} 
            isLoading={isChatSending} 
            placeholder="AI活用について質問する..." 
          />
        </div>
      </div>
    </div>
  );
}
