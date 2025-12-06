'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Search, 
  Plus,
  Sparkles,
  Building2,
  Globe,
  Brain,
  Wrench,
  Cable,
} from 'lucide-react';
import useSWR from 'swr';
import { AiAsset } from '@/lib/db/schema';
import { ToolCard } from '@/components/tool-plaza/tool-card';
import { AddToNaviButton } from '@/components/media/add-to-navi-button';
import { AddKnowledgeModal } from '@/components/media/add-knowledge-modal';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

// アセットタイプ別のアイコンとカラー
const ASSET_TYPE_CONFIG: Record<string, { 
  icon: React.ComponentType<{ className?: string }>; 
  gradient: string; 
  label: string;
  bgColor: string; // アイコン背景用
}> = {
  provider: { 
    icon: Building2, 
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #C4B5FD 100%)', // Purple gradient
    bgColor: 'bg-purple-50',
    label: 'Provider' 
  },
  service: { 
    icon: Globe, 
    gradient: 'linear-gradient(135deg, #2563EB 0%, #93C5FD 100%)', // Blue gradient
    bgColor: 'bg-blue-50',
    label: 'Service' 
  },
  model: { 
    icon: Brain, 
    gradient: 'linear-gradient(135deg, #059669 0%, #86EFAC 100%)', // Green gradient
    bgColor: 'bg-green-50',
    label: 'Model' 
  },
  tool: { 
    icon: Wrench, 
    gradient: 'linear-gradient(135deg, #EA580C 0%, #FED7AA 100%)', // Orange gradient
    bgColor: 'bg-orange-50',
    label: 'Tool' 
  },
  mcp_tool: { 
    icon: Cable, 
    gradient: 'linear-gradient(135deg, #DB2777 0%, #FBCFE8 100%)', // Pink gradient
    bgColor: 'bg-pink-50',
    label: 'MCP' 
  },
};

type RelatedAsset = {
  id: number;
  name: string;
  iconUrl: string | null;
  assetType: string;
};

type AssetWithTags = {
  asset: AiAsset;
  tags: string[];
  relatedAssets: RelatedAsset[];
};

export default function ToolPlazaPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedTools, setSelectedTools] = useState<number[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);

  const { data, error, isLoading } = useSWR<{ assets: AssetWithTags[] }>(
    `/api/tool-plaza`,
    fetcher
  );

  const assets = data?.assets || [];

  // フィルタリング
  const filteredAssets = assets.filter((item) => {
    const matchesSearch = 
      item.asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.asset.shortDescription?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === 'all' || item.asset.assetType === selectedType;
    return matchesSearch && matchesType;
  });

  const handleToggleTool = (toolId: number) => {
    setSelectedTools((prev) =>
      prev.includes(toolId)
        ? prev.filter((id) => id !== toolId)
        : [...prev, toolId]
    );
  };

  const handleConfirmSelection = () => {
    if (selectedTools.length === 0) {
      alert('ツールを選択してください');
      return;
    }
    setShowAddModal(true);
  };

  const handleModalClose = () => {
    setShowAddModal(false);
    setIsSelectMode(false);
    setSelectedTools([]);
  };

  const selectedItems = filteredAssets
    .filter((item) => selectedTools.includes(item.asset.id))
    .map((item) => ({ id: item.asset.id, title: item.asset.name, type: 'tool' }));

  return (
    <>
      <AddKnowledgeModal
        isOpen={showAddModal}
        onClose={handleModalClose}
        selectedItems={selectedItems}
        sourceType="tool"
        onSuccess={handleModalClose}
      />

      <div className="p-6 md:p-10 w-full space-y-6">
        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              宇宙ツールカタログ
            </h1>
            <p className="text-gray-600">
              宇宙業界で使われるツール・ソフトウェア・サービスのカタログ
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AddToNaviButton
              onToggleSelectMode={() => setIsSelectMode(!isSelectMode)}
              isSelectMode={isSelectMode}
              selectedCount={selectedTools.length}
            />
            {isSelectMode && selectedTools.length > 0 && (
              <Button
                onClick={handleConfirmSelection}
                className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                追加する
              </Button>
            )}
            <Button onClick={() => router.push('/aihub/tool-plaza/create')} className="bg-black hover:bg-gray-800 text-white">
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
              placeholder="ツールやモデルを検索..."
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto">
          <Button
            variant={selectedType === 'all' ? 'default' : 'outline'}
            onClick={() => setSelectedType('all')}
            className={selectedType === 'all' ? 'bg-black hover:bg-gray-800' : ''}
            size="sm"
          >
            すべて
          </Button>
          {Object.entries(ASSET_TYPE_CONFIG).map(([type, config]) => {
            const IconComponent = config.icon;
            return (
              <Button
                key={type}
                variant={selectedType === type ? 'default' : 'outline'}
                onClick={() => setSelectedType(type)}
                className={selectedType === type ? 'bg-black hover:bg-gray-800' : ''}
                size="sm"
              >
                <IconComponent className="h-4 w-4 mr-1" />
                {config.label}
              </Button>
            );
          })}
          </div>
        </div>

        {/* アセット一覧 */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto mb-2"></div>
              <p className="text-sm text-gray-500">読み込み中...</p>
            </div>
          </div>
        ) : filteredAssets.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-500">
                {searchQuery
                  ? '検索結果が見つかりませんでした'
                  : '宇宙ツールがまだありません'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAssets.map(({ asset, tags, relatedAssets }) => (
              <div key={asset.id} className="relative">
                {isSelectMode && (
                  <div className="absolute top-3 left-3 z-10">
                    <input
                      type="checkbox"
                      checked={selectedTools.includes(asset.id)}
                      onChange={() => handleToggleTool(asset.id)}
                      className="w-5 h-5 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                )}
                <ToolCard
                  asset={asset}
                  tags={tags}
                  relatedAssets={relatedAssets}
                  selectedIndustry="all"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
