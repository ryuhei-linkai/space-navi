'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Globe, 
  Lock, 
  MessageSquare, 
  Cpu, 
  Play,
  Trash2,
  Search,
  Filter,
  Plus,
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
import { StatsBadge } from '@/components/social/stats-badge';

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
  const [selectedIndustry, setSelectedIndustry] = useState<string>('all');

  const { data: userData } = useSWR<User>('/api/user', fetcher);
  const { data, error, isLoading } = useSWR<{ useCases: UseCase[] }>(
    `/api/use-cases?filter=${filter}`,
    fetcher
  );

  const { data: profileData } = useSWR('/api/user/profile', fetcher);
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

  return (
    <div className="p-6 md:p-10 w-full space-y-6">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            ユースケース広場
          </h1>
          <p className="text-gray-600">
            社内やコミュニティで共有されたAI活用事例集です
          </p>
        </div>
        <Button onClick={() => router.push('/use-cases/create')} className="bg-black hover:bg-gray-800 text-white">
          <Plus className="h-4 w-4 mr-2" />
          新規追加
        </Button>
      </div>

      {/* 検索とフィルター */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ユースケースを検索..."
              className="pl-10"
            />
          </div>
          <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="業界で絞り込み" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全業界</SelectItem>
              <SelectItem value="manufacturing">製造業</SelectItem>
              <SelectItem value="it">IT・テクノロジー</SelectItem>
              <SelectItem value="finance">金融</SelectItem>
              <SelectItem value="retail">小売・流通</SelectItem>
              <SelectItem value="healthcare">医療・ヘルスケア</SelectItem>
              <SelectItem value="education">教育</SelectItem>
              <SelectItem value="other">その他</SelectItem>
            </SelectContent>
          </Select>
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredUseCases.map((useCase) => (
            <Card 
              key={useCase.id} 
              className="relative overflow-hidden hover:shadow-xl transition-all cursor-pointer group h-[320px]"
              onClick={() => router.push(`/use-cases/${useCase.id}`)}
            >
              {/* 背景画像 */}
              <div className="absolute inset-0">
                <img 
                  src={useCase.thumbnailUrl || '/images/default-thumbnail.png'} 
                  alt={useCase.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {/* グラデーションオーバーレイ */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/60 to-white/95"></div>
              </div>

              {/* コンテンツ */}
              <div className="relative h-full flex flex-col justify-between p-4">
                {/* 上部エリア：メタデータタグと関連アセット */}
                <div className="flex justify-between items-start">
                  {/* 左側：編集ボタン（所有者のみ） */}
                  <div>
                    {currentUser && useCase.userId === currentUser.id && (
                      <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/use-cases/${useCase.id}/edit`);
                          }}
                          className="h-7 px-2 bg-white/95 hover:bg-white shadow-sm"
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(useCase.id);
                          }}
                          className="h-7 px-2 text-red-600 hover:text-red-700 bg-white/95 hover:bg-red-50 shadow-sm"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* 右側：メタデータタグ + 関連アセット */}
                  <div className="flex flex-col items-end gap-2">
                    {/* メタデータタグ（NAVIカラー） */}
                    <div className="flex items-center gap-1.5 text-xs flex-wrap justify-end">
                      {useCase.isPublic === 1 ? (
                        <span 
                          className="flex items-center gap-1 px-2 py-1 rounded-full text-white font-medium shadow-sm"
                          style={{ background: 'linear-gradient(135deg, #0080FF, #4DA8FF)' }}
                        >
                          <Globe className="h-3 w-3" />
                          公開
                        </span>
                      ) : (
                        <span 
                          className="flex items-center gap-1 px-2 py-1 rounded-full text-white font-medium shadow-sm"
                          style={{ background: 'linear-gradient(135deg, #6B7280, #9CA3AF)' }}
                        >
                          <Lock className="h-3 w-3" />
                          非公開
                        </span>
                      )}
                      {useCase.difficulty && (
                        <span 
                          className="px-2 py-1 rounded-full text-white font-medium shadow-sm"
                          style={{ background: 'linear-gradient(135deg, #0080FF, #4DA8FF)' }}
                        >
                          {useCase.difficulty === 'beginner' && '初心者向け'}
                          {useCase.difficulty === 'intermediate' && '中級者向け'}
                          {useCase.difficulty === 'advanced' && '上級者向け'}
                        </span>
                      )}
                      {useCase.estimatedTime && (
                        <span 
                          className="flex items-center gap-1 px-2 py-1 rounded-full text-white font-medium shadow-sm"
                          style={{ background: 'linear-gradient(135deg, #0080FF, #4DA8FF)' }}
                        >
                          <MessageSquare className="h-3 w-3" />
                          {useCase.estimatedTime}
                        </span>
                      )}
                    </div>

                    {/* 関連アセットのアイコン */}
                    {useCase.relatedAssetIcons && useCase.relatedAssetIcons.length > 0 && (
                      <div className="flex items-center -space-x-2">
                        {useCase.relatedAssetIcons.slice(0, 3).map((asset, idx) => {
                          const IconComponent = ASSET_TYPE_ICON_COMPONENTS[asset.assetType];
                          return (
                            <div
                              key={asset.id}
                              className="relative"
                              title={asset.name}
                              style={{ zIndex: 3 - idx }}
                            >
                              {asset.iconUrl ? (
                                <img 
                                  src={asset.iconUrl} 
                                  alt={asset.name}
                                  className="w-6 h-6 rounded-full object-cover border-2 border-white shadow-md"
                                />
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-gray-800 flex items-center justify-center border-2 border-white shadow-md">
                                  {IconComponent && <IconComponent className="w-3 h-3 text-white" />}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {useCase.relatedAssetIcons.length > 3 && (
                          <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-[10px] font-semibold border-2 border-white shadow-md text-gray-700">
                            +{useCase.relatedAssetIcons.length - 3}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* 下部エリア：タイトルと説明 */}
                <div className="space-y-3">
                  <CardTitle className="text-2xl font-bold text-gray-900 leading-tight line-clamp-2">
                    {useCase.title}
                  </CardTitle>

                  {(useCase.shortDescription || useCase.description) && (
                    <p className="text-sm text-gray-700 line-clamp-2 leading-relaxed">
                      {useCase.shortDescription || useCase.description}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

