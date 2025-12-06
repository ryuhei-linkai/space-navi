'use client';

import { useRouter } from 'next/navigation';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Globe, Lock, MessageSquare, Edit2, Trash2, Heart, Bookmark, Star } from 'lucide-react';
import {
  Building2,
  Globe as GlobeIcon,
  Brain,
  Wrench,
  Cable,
} from 'lucide-react';
import useSWR from 'swr';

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

interface UseCaseCardProps {
  useCase: UseCase;
  currentUserId?: number;
  onDelete?: (id: number) => void;
  showActions?: boolean;
}

export function UseCaseCard({ useCase, currentUserId, onDelete, showActions = true }: UseCaseCardProps) {
  const router = useRouter();
  
  // ソーシャル統計を取得
  const { data: stats } = useSWR(
    `/api/social/stats?targetType=use_case&targetId=${useCase.id}`,
    fetcher
  );

  return (
    <Card 
      className="relative overflow-hidden hover:shadow-xl transition-all cursor-pointer group h-[320px]"
      onClick={() => router.push(`/aihub/use-cases/${useCase.id}`)}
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
            {showActions && currentUserId && useCase.userId === currentUserId && (
              <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/aihub/use-cases/${useCase.id}/edit`);
                  }}
                  className="h-7 px-2 bg-white/95 hover:bg-white shadow-sm"
                >
                  <Edit2 className="h-3 w-3" />
                </Button>
                {onDelete && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(useCase.id);
                    }}
                    className="h-7 px-2 text-red-600 hover:text-red-700 bg-white/95 hover:bg-red-50 shadow-sm"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}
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
          
          {/* ソーシャル統計 */}
          {stats && (
            <div className="flex items-center gap-3 text-xs text-gray-600" onClick={(e) => e.stopPropagation()}>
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
              {stats.averageRating > 0 && (
                <div className="flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                  <span>{stats.averageRating.toFixed(1)}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

