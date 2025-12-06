'use client';

import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Building2,
  Globe,
  Brain,
  Wrench,
  Cable,
  Calendar,
  Heart,
  MessageSquare,
  Bookmark,
  Star,
  Users,
} from 'lucide-react';
import { AiAsset } from '@/lib/db/schema';
import { StatsBadge } from '@/components/social/stats-badge';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

// アセットタイプ別のアイコンとカラー
const ASSET_TYPE_CONFIG: Record<string, { 
  icon: React.ComponentType<{ className?: string }>; 
  gradient: string; 
  label: string;
  bgColor: string;
}> = {
  provider: { 
    icon: Building2, 
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #C4B5FD 100%)',
    bgColor: 'bg-purple-50',
    label: 'Provider' 
  },
  service: { 
    icon: Globe, 
    gradient: 'linear-gradient(135deg, #2563EB 0%, #93C5FD 100%)',
    bgColor: 'bg-blue-50',
    label: 'Service' 
  },
  model: { 
    icon: Brain, 
    gradient: 'linear-gradient(135deg, #059669 0%, #86EFAC 100%)',
    bgColor: 'bg-green-50',
    label: 'Model' 
  },
  tool: { 
    icon: Wrench, 
    gradient: 'linear-gradient(135deg, #EA580C 0%, #FED7AA 100%)',
    bgColor: 'bg-orange-50',
    label: 'Tool' 
  },
  mcp_tool: { 
    icon: Cable, 
    gradient: 'linear-gradient(135deg, #DB2777 0%, #FBCFE8 100%)',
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

interface ToolCardProps {
  asset: AiAsset;
  tags?: string[];
  relatedAssets?: RelatedAsset[];
  selectedIndustry?: string;
}

export function ToolCard({ asset, tags = [], relatedAssets = [], selectedIndustry }: ToolCardProps) {
  const router = useRouter();
  const typeConfig = ASSET_TYPE_CONFIG[asset.assetType] || ASSET_TYPE_CONFIG.tool;
  
  // ソーシャル統計を取得
  const { data: stats } = useSWR(
    `/api/social/stats?targetType=tool&targetId=${asset.id}`,
    fetcher
  );

  return (
    <Card 
      className="hover:shadow-lg transition-shadow cursor-pointer h-[320px] flex flex-col"
      onClick={() => router.push(`/aihub/tool-plaza/${asset.slug}`)}
    >
      <CardContent className="p-5 flex flex-col h-full">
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
        <div className="flex-1 flex flex-col">
          <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-1">
            {asset.name}
          </h3>
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">
            {asset.shortDescription || asset.fullDescription || '説明なし'}
          </p>

          {/* タグ */}
          <div className="flex flex-wrap gap-1 mb-3 min-h-[24px]">
            {tags.length > 0 ? (
              <>
                {tags.slice(0, 3).map((tag, idx) => (
                  <span key={idx} className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-600">
                    #{tag}
                  </span>
                ))}
                {tags.length > 3 && (
                  <span className="text-xs text-gray-400">+{tags.length - 3}</span>
                )}
              </>
            ) : (
              <span className="text-xs text-gray-400 invisible">placeholder</span>
            )}
          </div>

          {/* 業界別統計のスペース確保 */}
          <div className="mb-3 min-h-[20px]">
            {selectedIndustry && selectedIndustry !== 'all' && (
              <div onClick={(e) => e.stopPropagation()}>
                <StatsBadge
                  targetType="tool"
                  targetId={asset.id}
                  industry={selectedIndustry}
                  showIndustryLabel={false}
                />
              </div>
            )}
          </div>
        </div>

        {/* ソーシャル統計 */}
        {stats && (
          <div className="flex items-center gap-3 text-xs text-gray-600 mb-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-1">
              <Heart className="h-3.5 w-3.5" />
              <span>{stats.likesCount || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{stats.commentsCount || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <Bookmark className="h-3.5 w-3.5" />
              <span>{stats.bookmarksCount || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              <span>{stats.usageCount || 0}</span>
            </div>
            {stats.averageRating > 0 && (
              <div className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                <span>{stats.averageRating.toFixed(1)}</span>
              </div>
            )}
          </div>
        )}

        {/* 更新日と関連アセット */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100 mt-auto">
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
}

