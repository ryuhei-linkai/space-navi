'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Send, Loader2, Sparkles } from 'lucide-react';

type Message = {
  role: 'user' | 'model';
  parts: string;
};

interface ChatAreaProps {
  storeId: number;
  hasFiles: boolean;
}

export function ChatArea({ storeId, hasFiles }: ChatAreaProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !hasFiles) return;

    const userMessage: Message = { role: 'user', parts: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch(`/api/tabi/stores/${storeId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.parts,
          history: messages,
          stream: true,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || '応答の取得に失敗しました');
      }

      // ストリーミング応答を受信
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';

      // アシスタントメッセージの枠を追加
      setMessages((prev) => [...prev, { role: 'model', parts: '' }]);

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') {
                break;
              }
              try {
                const parsed = JSON.parse(data);
                if (parsed.content) {
                  assistantContent += parsed.content;
                  setMessages((prev) => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1] = {
                      role: 'model',
                      parts: assistantContent,
                    };
                    return newMessages;
                  });
                }
              } catch (e) {
                // JSON parse error - skip
              }
            }
          }
        }
      }

      setIsLoading(false);
    } catch (error: any) {
      console.error('Error:', error);
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          parts: `エラーが発生しました: ${error.message || '不明なエラー'}`,
        },
      ]);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* メッセージエリア */}
      <div className="flex-1 overflow-y-auto p-6">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center max-w-2xl">
              <Sparkles className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                {hasFiles
                  ? 'アップロードされたファイルについて質問してください'
                  : 'まずファイルをアップロードしてください'}
              </h2>
              <p className="text-gray-500">
                {hasFiles
                  ? 'AIが文書の内容を理解して回答します'
                  : '左サイドバーからファイルをアップロードできます'}
              </p>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] px-4 py-3 rounded-2xl ${
                    message.role === 'user'
                      ? 'bg-gray-100 text-gray-900'
                      : 'bg-white text-gray-900 border border-gray-200'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">
                    {message.parts}
                  </p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="px-4 py-3">
                  <div className="flex space-x-2">
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0ms' }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '150ms' }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '300ms' }}
                    ></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 入力エリア */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
          <div className="border border-gray-300 rounded-3xl px-4 py-3 bg-white shadow-sm">
            <div className="relative mb-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder={
                  hasFiles
                    ? '質問を入力...'
                    : 'まずファイルをアップロードしてください'
                }
                rows={1}
                disabled={isLoading || !hasFiles}
                className="w-full resize-none border-0 focus:outline-none focus:ring-0 p-0 text-gray-900 placeholder-gray-400 bg-transparent disabled:opacity-50"
                style={{
                  minHeight: '40px',
                  maxHeight: '200px',
                }}
              />
            </div>

            <div className="flex items-center justify-end">
              <Button
                type="submit"
                disabled={!input.trim() || isLoading || !hasFiles}
                className="bg-black hover:bg-gray-800 text-white rounded-full p-2.5 disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">
            Enterで送信、Shift + Enterで改行
          </p>
        </form>
      </div>
    </div>
  );
}

