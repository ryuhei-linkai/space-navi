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
  Filter,
  Plus,
  ExternalLink,
  Sparkles,
  Calendar,
  Tag as TagIcon,
  Building2,
  Globe,
  Brain,
  Wrench,
  Cable,
} from 'lucide-react';
import useSWR from 'swr';
import { AiAsset } from '@/lib/db/schema';
import { StatsBadge } from '@/components/social/stats-badge';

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
  const [selectedIndustry, setSelectedIndustry] = useState<string>('all');

  const { data, error, isLoading } = useSWR<{ assets: AssetWithTags[] }>(
    `/api/tool-plaza`,
    fetcher
  );

  const { data: profileData } = useSWR('/api/user/profile', fetcher);
  const assets = data?.assets || [];

  // フィルタリング
  const filteredAssets = assets.filter((item) => {
    const matchesSearch = 
      item.asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.asset.shortDescription?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === 'all' || item.asset.assetType === selectedType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="p-6 md:p-10 w-full space-y-6">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            AIツール広場
          </h1>
          <p className="text-gray-600">
            AIツール・モデル・サービス・MCPのカタログ
          </p>
        </div>
        <Button onClick={() => router.push('/tool-plaza/create')} className="bg-black hover:bg-gray-800 text-white">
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
              placeholder="ツールやモデルを検索..."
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
                : 'AIアセットがまだありません'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAssets.map(({ asset, tags, relatedAssets }) => {
            const typeConfig = ASSET_TYPE_CONFIG[asset.assetType] || ASSET_TYPE_CONFIG.tool;
            return (
              <Card 
                key={asset.id} 
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => router.push(`/tool-plaza/${asset.slug}`)}
              >
                <CardContent className="p-5">
                  {/* アイコンとタイプバッジ */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {asset.iconUrl ? (
                        <img 
                          src={asset.iconUrl} 
                          alt={asset.name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                      ) : (
                        <div className={`w-12 h-12 rounded-lg ${typeConfig.bgColor} flex items-center justify-center`}>
                          <typeConfig.icon className="w-6 h-6 text-gray-700" />
                        </div>
                      )}
                    </div>
                    <span 
                      className="text-xs px-3 py-1.5 rounded-full font-semibold text-white shadow-sm flex items-center gap-1.5"
                      style={{ background: typeConfig.gradient }}
                    >
                      <typeConfig.icon className="w-3 h-3" />
                      {typeConfig.label}
                    </span>
                  </div>

                  {/* 名前と説明 */}
                  <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-1">
                    {asset.name}
                  </h3>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {asset.shortDescription || asset.fullDescription || '説明なし'}
                  </p>

                  {/* タグ */}
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {tags.slice(0, 3).map((tag, idx) => (
                        <span key={idx} className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-600">
                          #{tag}
                        </span>
                      ))}
                      {tags.length > 3 && (
                        <span className="text-xs text-gray-400">+{tags.length - 3}</span>
                      )}
                    </div>
                  )}

                  {/* 業界別統計 */}
                  {selectedIndustry !== 'all' && (
                    <div className="mb-3" onClick={(e) => e.stopPropagation()}>
                      <StatsBadge
                        targetType="tool"
                        targetId={asset.id}
                        industry={selectedIndustry}
                        showIndustryLabel={false}
                      />
                    </div>
                  )}

                  {/* 更新日と関連アセット */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {new Date(asset.recordUpdatedAt).toLocaleDateString('ja-JP')}
                      </span>
                    </div>
                    
                    {/* 関連アセットのアイコン（右下） */}
                    {relatedAssets && relatedAssets.length > 0 && (
                      <div className="flex items-center -space-x-2">
                        {relatedAssets.slice(0, 3).map((related, idx) => {
                          const RelatedIcon = ASSET_TYPE_CONFIG[related.assetType]?.icon;
                          return (
                            <div
                              key={related.id}
                              className="relative"
                              title={related.name}
                              style={{ zIndex: 3 - idx }}
                            >
                              {related.iconUrl ? (
                                <img 
                                  src={related.iconUrl} 
                                  alt={related.name}
                                  className="w-7 h-7 rounded-full object-cover border-2 border-white shadow-md"
                                />
                              ) : (
                                <div className="w-7 h-7 rounded-full bg-gray-800 flex items-center justify-center border-2 border-white shadow-md">
                                  {RelatedIcon && <RelatedIcon className="w-3.5 h-3.5 text-white" />}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {relatedAssets.length > 3 && (
                          <div className="w-7 h-7 rounded-full bg-gray-300 flex items-center justify-center text-[10px] font-semibold border-2 border-white shadow-md text-gray-700">
                            +{relatedAssets.length - 3}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

