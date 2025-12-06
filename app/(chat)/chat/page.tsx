'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import useSWR, { mutate } from 'swr';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, FileText, Clock, Loader2, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type FileStore = {
  id: number;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  files: any[];
};

export default function TabiStorePage() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);

  const { data, error, isLoading } = useSWR<{ stores: FileStore[] }>(
    '/api/tabi/stores',
    fetcher,
    {
      refreshInterval: 5000, // 5秒ごとに更新（インポート中のファイルをチェック）
    }
  );

  const handleCreateStore = async () => {
    setIsCreating(true);
    try {
      // タイムスタンプベースのタイトルを生成
      const now = new Date();
      const dateStr = now.toLocaleDateString('ja-JP', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit' 
      });
      const title = `ナレッジ - ${dateStr}`;

      const response = await fetch('/api/tabi/stores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description: '',
        }),
      });

      if (response.ok) {
        const { store } = await response.json();
        router.push(`/chat/${store.id}`);
      } else {
        alert('ナレッジの作成に失敗しました');
      }
    } catch (error) {
      console.error('Failed to create store:', error);
      alert('エラーが発生しました');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (id: number, title: string, e: React.MouseEvent) => {
    e.stopPropagation(); // カードクリックイベントを止める
    
    if (!confirm(`「${title}」を削除しますか？\n\nこの操作は取り消せません。`)) {
      return;
    }

    try {
      const response = await fetch(`/api/tabi/stores/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('削除に失敗しました');
      }

      mutate('/api/tabi/stores');
    } catch (error) {
      console.error('Failed to delete store:', error);
      alert('削除に失敗しました');
    }
  };

  const stores = data?.stores || [];

  return (
    <section className="flex-1 p-4 lg:p-8">
      {/* ヘッダー */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg lg:text-2xl font-medium text-gray-900 mb-1">
            ナレッジベース
          </h1>
          <p className="text-sm text-gray-600">
            ファイルをアップロードして、宇宙業界の知識をAIで活用
          </p>
        </div>
        <Button
          onClick={handleCreateStore}
          disabled={isCreating}
          className="bg-black hover:bg-gray-800 text-white"
        >
          {isCreating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              作成中...
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 mr-2" />
              新しいナレッジを作成
            </>
          )}
        </Button>
      </div>

      {/* ローディング */}
      {isLoading && (
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-gray-400" />
        </div>
      )}

      {/* エラー */}
      {error && (
        <div className="text-center py-12">
          <p className="text-red-500">読み込みに失敗しました</p>
        </div>
      )}

      {/* ストアカード一覧 */}
      {!isLoading && !error && stores.length === 0 && (
        <div className="text-center py-12">
          <FileText className="h-16 w-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 mb-4">まだナレッジがありません</p>
          <p className="text-sm text-gray-400">
            「新しいナレッジを作成」ボタンから始めましょう
          </p>
        </div>
      )}

      {!isLoading && !error && stores.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stores.map((store) => {
            const isImporting = store.status === 'importing';
            
            return (
              <Card
                key={store.id}
                className={`cursor-pointer hover:shadow-lg transition-shadow relative group ${
                  isImporting ? 'border-orange-300 bg-orange-50/30' : ''
                }`}
                onClick={() => router.push(`/chat/${store.id}`)}
              >
                <CardContent className="p-6">
                  {/* インポート中バッジ */}
                  {isImporting && (
                    <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-orange-500 text-white px-2 py-1 rounded-full text-xs font-medium">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      読み込み中
                    </div>
                  )}

                  {/* 削除ボタン（右上） */}
                  {!isImporting && (
                    <button
                      onClick={(e) => handleDelete(store.id, store.title, e)}
                      className="absolute top-3 right-3 p-2 bg-white rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 z-10"
                      title="削除"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </button>
                  )}

                  {/* サムネイル */}
                  {store.thumbnailUrl && (
                    <div className="mb-4 h-32 bg-gray-100 rounded-lg overflow-hidden">
                      <img
                        src={store.thumbnailUrl}
                        alt={store.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* タイトル */}
                  <h3 className="font-semibold text-lg text-gray-900 mb-2 line-clamp-2">
                    {store.title}
                  </h3>

                  {/* 説明 */}
                  {store.description && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                      {store.description}
                    </p>
                  )}

                  {/* メタ情報 */}
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <FileText className="h-4 w-4" />
                      <span>{store.files.length} ファイル</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      <span>
                        {formatDistanceToNow(new Date(store.updatedAt), {
                          locale: ja,
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
