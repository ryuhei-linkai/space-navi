'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Globe } from 'lucide-react';

interface MultimodalInputProps {
  onSubmit: (text: string) => void;
  isLoading?: boolean;
  placeholder?: string;
  className?: string;
}

export function MultimodalInput({ onSubmit, isLoading = false, placeholder = "質問や検索、何でも作成できます...", className = "" }: MultimodalInputProps) {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    onSubmit(input);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // テキストエリアの高さを自動調整
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  return (
    <div className={`border border-gray-300 rounded-3xl px-4 py-3 bg-white shadow-sm ${className}`}>
      {/* テキスト入力エリア */}
      <div className="relative mb-2">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          disabled={isLoading}
          className="w-full resize-none border-0 focus:outline-none focus:ring-0 p-0 text-gray-900 placeholder-gray-400 bg-transparent"
          style={{
            minHeight: '40px',
            maxHeight: '200px',
          }}
        />
      </div>

      {/* 下部のコントロール */}
      <div className="flex items-center justify-between">
        {/* 左側：ツールボタン */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
            title="コンテキストを追加"
          >
            <Paperclip className="h-4 w-4" />
            <span className="hidden sm:inline">コンテキストを追加</span>
          </button>
          <button
            type="button"
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
            title="インターネット検索"
          >
            <Globe className="h-4 w-4" />
          </button>
        </div>

        {/* 右側：送信ボタン */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleSubmit()}
            disabled={!input.trim() || isLoading}
            className="bg-black hover:bg-gray-800 text-white rounded-full p-2.5 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            title="送信"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

