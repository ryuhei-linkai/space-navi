'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Globe, 
  Lock, 
  MessageSquare, 
  Cpu, 
  Play,
  Trash2,
  Search,
  Plus,
  Sparkles,
  Building2,
  Brain,
  Wrench,
  Cable,
  Globe as GlobeIcon,
  Edit2,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import useSWR, { mutate } from 'swr';
import { User } from '@/lib/db/schema';
import { UseCaseCard } from '@/components/use-cases/use-case-card';
import { AddToNaviButton } from '@/components/media/add-to-navi-button';
import { AddKnowledgeModal } from '@/components/media/add-knowledge-modal';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type UseCase = {
  id: number;
  userId: number;
  title: string;
  slug?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  goal?: string | null;
  scenarioText?: string | null;
  expectedOutcome?: string | null;
  difficulty?: string | null;
  estimatedTime?: string | null;
  thumbnailUrl?: string | null;
  heroImageUrl?: string | null;
  prompt?: string | null;
  context?: string | null;
  executionMode?: string | null;
  isPublic: number;
  teamId?: number | null;
  status?: string;
  createdAt: string;
  updatedAt: string;
  relatedAssetIcons?: Array<{
    id: number;
    name: string;
    iconUrl: string | null;
    assetType: string;
  }>;
};

const ASSET_TYPE_ICON_COMPONENTS: Record<string, React.ComponentType<{ className?: string }>> = {
  provider: Building2,
  service: GlobeIcon,
  model: Brain,
  tool: Wrench,
  mcp_tool: Cable,
};

export default function UseCasesPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | 'mine' | 'public'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedUseCases, setSelectedUseCases] = useState<number[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);

  const { data: userData } = useSWR<User>('/api/user', fetcher);
  const { data, error, isLoading } = useSWR<{ useCases: UseCase[] }>(
    `/api/use-cases?filter=${filter}`,
    fetcher
  );

  const useCases = data?.useCases || [];
  const currentUser = userData;

  // 検索フィルター
  const filteredUseCases = useCases.filter((uc) =>
    uc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    uc.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = async (id: number) => {
    if (!confirm('このユースケースを削除しますか？')) return;

    try {
      const response = await fetch(`/api/use-cases/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('削除に失敗しました');

      mutate(`/api/use-cases?filter=${filter}`);
    } catch (error) {
      console.error('Delete use case error:', error);
      alert('削除に失敗しました');
    }
  };

  const handleToggleUseCase = (useCaseId: number) => {
    setSelectedUseCases((prev) =>
      prev.includes(useCaseId)
        ? prev.filter((id) => id !== useCaseId)
        : [...prev, useCaseId]
    );
  };

  const handleConfirmSelection = () => {
    if (selectedUseCases.length === 0) {
      alert('ユースケースを選択してください');
      return;
    }
    setShowAddModal(true);
  };

  const handleModalClose = () => {
    setShowAddModal(false);
    setIsSelectMode(false);
    setSelectedUseCases([]);
  };

  const selectedItems = filteredUseCases
    .filter((uc) => selectedUseCases.includes(uc.id))
    .map((uc) => ({ id: uc.id, title: uc.title, type: 'use_case' }));

  return (
    <>
      <AddKnowledgeModal
        isOpen={showAddModal}
        onClose={handleModalClose}
        selectedItems={selectedItems}
        sourceType="use_case"
        onSuccess={handleModalClose}
      />

      <div className="p-6 md:p-10 w-full space-y-6">
        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              宇宙ユースケース広場
            </h1>
            <p className="text-gray-600">
              宇宙業界でのAI活用事例とベストプラクティス集
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AddToNaviButton
              onToggleSelectMode={() => setIsSelectMode(!isSelectMode)}
              isSelectMode={isSelectMode}
              selectedCount={selectedUseCases.length}
            />
            {isSelectMode && selectedUseCases.length > 0 && (
              <Button
                onClick={handleConfirmSelection}
                className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                追加する
              </Button>
            )}
            <Button onClick={() => router.push('/aihub/use-cases/create')} className="bg-black hover:bg-gray-800 text-white">
              <Plus className="h-4 w-4 mr-2" />
              新規追加
            </Button>
          </div>
        </div>

        {/* 検索とフィルター */}
        <div className="flex flex-col gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ユースケースを検索..."
              className="pl-10"
            />
          </div>
        <div className="flex gap-2">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
            className={filter === 'all' ? 'bg-black hover:bg-gray-800' : ''}
          >
            すべて
          </Button>
          <Button
            variant={filter === 'mine' ? 'default' : 'outline'}
            onClick={() => setFilter('mine')}
            className={filter === 'mine' ? 'bg-black hover:bg-gray-800' : ''}
          >
            自分の投稿
          </Button>
          <Button
            variant={filter === 'public' ? 'default' : 'outline'}
            onClick={() => setFilter('public')}
            className={filter === 'public' ? 'bg-black hover:bg-gray-800' : ''}
          >
            公開中
          </Button>
        </div>
      </div>

      {/* ユースケース一覧 */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto mb-2"></div>
            <p className="text-sm text-gray-500">読み込み中...</p>
          </div>
        </div>
      ) : filteredUseCases.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-gray-500">
              {searchQuery
                ? '検索結果が見つかりませんでした'
                : 'ユースケースがまだありません'}
            </p>
            {/* NAVIへの誘導ボタンも削除するか、投稿画面への誘導に変える */}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredUseCases.map((useCase) => (
            <div key={useCase.id} className="relative">
              {isSelectMode && (
                <div className="absolute top-3 left-3 z-10">
                  <input
                    type="checkbox"
                    checked={selectedUseCases.includes(useCase.id)}
                    onChange={() => handleToggleUseCase(useCase.id)}
                    className="w-5 h-5 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              )}
              <UseCaseCard
                useCase={useCase}
                currentUserId={currentUser?.id}
                onDelete={handleDelete}
                showActions={true}
              />
            </div>
          ))}
        </div>
      )}
    </div>
    </>
  );
}
