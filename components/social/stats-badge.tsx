'use client';

import { Heart, MessageCircle, Bookmark, Star, Users } from 'lucide-react';
import useSWR from 'swr';

interface StatsBadgeProps {
  targetType: 'article' | 'tool' | 'use_case';
  targetId: number;
  industry?: string;
  showIndustryLabel?: boolean;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function StatsBadge({
  targetType,
  targetId,
  industry,
  showIndustryLabel = false,
}: StatsBadgeProps) {
  // 統計情報を取得
  const { data: stats } = useSWR(
    `/api/social/stats?targetType=${targetType}&targetId=${targetId}${industry ? `&industry=${industry}` : ''}`,
    fetcher
  );

  if (!stats) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 flex-wrap text-sm">
      {showIndustryLabel && industry && (
        <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-xs font-medium border border-primary/20">
          {getIndustryLabel(industry)}で人気
        </span>
      )}

      {/* いいね数 */}
      {stats.likesCount > 0 && (
        <div className="flex items-center gap-1 text-muted-foreground">
          <Heart className="h-3.5 w-3.5 text-red-500" />
          <span className="text-xs">{stats.likesCount}</span>
        </div>
      )}

      {/* コメント数 */}
      {stats.commentsCount > 0 && (
        <div className="flex items-center gap-1 text-muted-foreground">
          <MessageCircle className="h-3.5 w-3.5" />
          <span className="text-xs">{stats.commentsCount}</span>
        </div>
      )}

      {/* ブックマーク数 */}
      {stats.bookmarksCount > 0 && (
        <div className="flex items-center gap-1 text-muted-foreground">
          <Bookmark className="h-3.5 w-3.5 text-blue-600" />
          <span className="text-xs">{stats.bookmarksCount}</span>
        </div>
      )}

      {/* 使用者数（ツールのみ） */}
      {targetType === 'tool' && stats.usageCount > 0 && (
        <div className="flex items-center gap-1 text-muted-foreground">
          <Users className="h-3.5 w-3.5 text-green-600" />
          <span className="text-xs">{stats.usageCount}人使用中</span>
        </div>
      )}

      {/* 平均評価（ツール・ユースケースのみ） */}
      {(targetType === 'tool' || targetType === 'use_case') &&
        stats.averageRating && (
          <div className="flex items-center gap-1 text-muted-foreground">
            <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500" />
            <span className="text-xs font-medium">
              {stats.averageRating} <span className="text-muted-foreground/60">({stats.ratingsCount})</span>
            </span>
          </div>
        )}
    </div>
  );
}

function getIndustryLabel(industry: string): string {
  const labels: Record<string, string> = {
    manufacturing: '製造業',
    it: 'IT',
    finance: '金融',
    retail: '小売',
    healthcare: '医療',
    education: '教育',
    other: 'その他',
  };
  return labels[industry] || industry;
}

