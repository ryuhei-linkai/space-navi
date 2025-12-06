'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, Plus } from 'lucide-react';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

interface AddKnowledgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedItems: Array<{
    id: number;
    title: string;
    type: string;
  }>;
  sourceType: 'article' | 'tool' | 'use_case';
  onSuccess?: () => void;
}

type FileStore = {
  id: number;
  title: string;
  description: string | null;
};

export function AddKnowledgeModal({
  isOpen,
  onClose,
  selectedItems,
  sourceType,
  onSuccess,
}: AddKnowledgeModalProps) {
  const router = useRouter();
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [isCreatingNewStore, setIsCreatingNewStore] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const { data } = useSWR<{ stores: FileStore[] }>(
    isOpen ? '/api/tabi/stores' : null,
    fetcher
  );

  const stores = data?.stores || [];

  useEffect(() => {
    if (isOpen && stores.length > 0 && !selectedStoreId) {
      setSelectedStoreId(stores[0].id.toString());
    }
  }, [isOpen, stores, selectedStoreId]);

  const handleAdd = async () => {
    if (!selectedStoreId && !isCreatingNewStore) {
      alert('ナレッジを選択してください');
      return;
    }

    setIsAdding(true);

    try {
      let storeId = selectedStoreId;

      // 新規作成の場合
      if (isCreatingNewStore) {
        // 選択されたアイテムからタイトルを生成
        let autoTitle = 'ナレッジ';
        if (selectedItems.length === 1) {
          autoTitle = selectedItems[0].title.length > 50 
            ? selectedItems[0].title.substring(0, 50) + '...' 
            : selectedItems[0].title;
        } else if (selectedItems.length > 1) {
          autoTitle = `${selectedItems[0].title} 他${selectedItems.length - 1}件`;
        }

        const createResponse = await fetch('/api/tabi/stores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: autoTitle,
            description: `${sourceType === 'article' ? '記事' : sourceType === 'tool' ? 'ツール' : 'ユースケース'}から追加`,
          }),
        });

        if (!createResponse.ok) {
          throw new Error('ナレッジの作成に失敗しました');
        }

        const { store } = await createResponse.json();
        storeId = store.id.toString();
      }

      // モーダルを閉じて即座にナレッジページへ遷移
      onClose();
      if (onSuccess) {
        onSuccess();
      }
      router.push(`/chat/${storeId}?importing=true`);

      // バックグラウンドでナレッジを追加
      fetch('/api/tabi/add-knowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeId: parseInt(storeId),
          sourceType,
          sourceIds: selectedItems.map((item) => item.id),
        }),
      }).catch((error) => {
        console.error('Failed to add knowledge:', error);
      });

    } catch (error: any) {
      console.error('Failed to add knowledge:', error);
      alert(`エラー: ${error.message}`);
      setIsAdding(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>NAVIに追加</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 選択されたアイテム一覧 */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">
              選択されたアイテム ({selectedItems.length}件)
            </Label>
            <div className="max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-2">
              {selectedItems.map((item) => (
                <div
                  key={item.id}
                  className="text-sm text-gray-600 py-1 px-2 hover:bg-gray-50 rounded"
                >
                  {item.title}
                </div>
              ))}
            </div>
          </div>

          {/* ナレッジ選択 */}
          <div>
            <Label htmlFor="store-select" className="text-sm font-medium text-gray-700 mb-2 block">
              追加先のナレッジ
            </Label>
            
            {stores.length > 0 && !isCreatingNewStore ? (
              <select
                id="store-select"
                value={selectedStoreId}
                onChange={(e) => setSelectedStoreId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
              >
                {stores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.title}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-sm text-gray-500 py-2">
                新しいナレッジを作成します
              </p>
            )}

            {stores.length > 0 && !isCreatingNewStore && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCreatingNewStore(true)}
                className="mt-2 text-xs"
              >
                <Plus className="h-3 w-3 mr-1" />
                新しいナレッジに追加
              </Button>
            )}

            {isCreatingNewStore && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCreatingNewStore(false)}
                className="mt-2 text-xs"
              >
                既存のナレッジから選択
              </Button>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isAdding}>
            キャンセル
          </Button>
          <Button
            onClick={handleAdd}
            disabled={isAdding}
            className="bg-black hover:bg-gray-800 text-white"
          >
            {isAdding ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                追加中...
              </>
            ) : (
              '追加する'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

