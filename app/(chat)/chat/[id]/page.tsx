'use client';

import { use, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import useSWR, { mutate } from 'swr';
import { Loader2, ArrowLeft, Settings2, Edit2, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FileUploadSidebar } from '@/components/tabi/file-upload-sidebar';
import { ChatArea } from '@/components/tabi/chat-area';
import { AgentSidebar } from '@/components/tabi/agent-sidebar';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type FileStore = {
  id: number;
  title: string;
  description: string | null;
  files: any[];
};

export default function FileStorePage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const isImporting = searchParams.get('importing') === 'true';
  const [showImportingMessage, setShowImportingMessage] = useState(isImporting);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');

  const { data, error, isLoading } = useSWR<{ store: FileStore }>(
    `/api/tabi/stores/${id}`,
    fetcher,
    {
      refreshInterval: showImportingMessage ? 3000 : 0, // インポート中は3秒ごとにポーリング
    }
  );

  // インポート開始から30秒後にメッセージを消す
  useEffect(() => {
    if (isImporting) {
      const timer = setTimeout(() => {
        setShowImportingMessage(false);
      }, 30000);
      return () => clearTimeout(timer);
    }
  }, [isImporting]);

  const handleRefresh = () => {
    mutate(`/api/tabi/stores/${id}`);
  };

  const handleStartEditTitle = () => {
    if (data?.store) {
      setEditedTitle(data.store.title);
      setIsEditingTitle(true);
    }
  };

  const handleSaveTitle = async () => {
    if (!editedTitle.trim()) {
      alert('タイトルを入力してください');
      return;
    }

    try {
      const response = await fetch(`/api/tabi/stores/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editedTitle }),
      });

      if (response.ok) {
        mutate(`/api/tabi/stores/${id}`);
        setIsEditingTitle(false);
      } else {
        alert('タイトルの更新に失敗しました');
      }
    } catch (error) {
      console.error('Failed to update title:', error);
      alert('エラーが発生しました');
    }
  };

  const handleCancelEdit = () => {
    setIsEditingTitle(false);
    setEditedTitle('');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error || !data?.store) {
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <div className="text-center">
          <p className="text-red-500 mb-4">ナレッジの読み込みに失敗しました</p>
          <Button onClick={() => router.push('/chat')}>
            一覧に戻る
          </Button>
        </div>
      </div>
    );
  }

  const { store } = data;

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* ヘッダー */}
      <div className="flex-shrink-0 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3 flex-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/chat')}
              className="rounded-full"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              戻る
            </Button>
            <div className="flex-1 min-w-0">
              {isEditingTitle ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    className="h-8 text-lg font-semibold"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveTitle();
                      if (e.key === 'Escape') handleCancelEdit();
                    }}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleSaveTitle}
                    className="h-8 w-8 p-0"
                  >
                    <Check className="h-4 w-4 text-green-600" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleCancelEdit}
                    className="h-8 w-8 p-0"
                  >
                    <X className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 group">
                  <h1 className="text-lg font-semibold text-gray-900">
                    {store.title}
                  </h1>
                  <button
                    onClick={handleStartEditTitle}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded"
                    title="タイトルを編集"
                  >
                    <Edit2 className="h-4 w-4 text-gray-500" />
                  </button>
                </div>
              )}
              {store.description && !isEditingTitle && (
                <p className="text-sm text-gray-500">{store.description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {showImportingMessage && (
              <div className="flex items-center gap-2 text-sm text-orange-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>ファイル読み込み中...</span>
              </div>
            )}
            <Button variant="ghost" size="sm" className="rounded-full">
              <Settings2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* 3カラムレイアウト */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左サイドバー: ファイルアップロード */}
        <div className="w-80 flex-shrink-0">
          <FileUploadSidebar
            storeId={parseInt(id)}
            files={store.files || []}
            onFileUploaded={handleRefresh}
            onFileDeleted={handleRefresh}
          />
        </div>

        {/* 中央: チャットエリア */}
        <div className="flex-1 min-w-0">
          <ChatArea
            storeId={parseInt(id)}
            hasFiles={store.files && store.files.length > 0}
          />
        </div>

        {/* 右サイドバー: エージェント */}
        <div className="w-96 flex-shrink-0">
          <AgentSidebar
            storeId={parseInt(id)}
            hasFiles={store.files && store.files.length > 0}
          />
        </div>
      </div>
    </div>
  );
}
