'use client';

import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Bookmark, Star, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import useSWR, { mutate } from 'swr';

interface SocialActionsProps {
  targetType: 'article' | 'tool' | 'use_case';
  targetId: number;
  showComments?: boolean;
  showUsage?: boolean; // ツールのみ
  showRating?: boolean; // ツール・ユースケースのみ
  onCommentClick?: () => void;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function SocialActions({
  targetType,
  targetId,
  showComments = true,
  showUsage = false,
  showRating = false,
  onCommentClick,
}: SocialActionsProps) {
  const [isLiking, setIsLiking] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [isTogglingUsage, setIsTogglingUsage] = useState(false);
  const [isRating, setIsRating] = useState(false);

  // ユーザーの状態を取得
  const { data: userData } = useSWR(
    `/api/social?targetType=${targetType}&targetId=${targetId}`,
    fetcher
  );

  // 統計情報を取得
  const { data: stats } = useSWR(
    `/api/social/stats?targetType=${targetType}&targetId=${targetId}`,
    fetcher
  );

  const handleLike = async () => {
    setIsLiking(true);
    try {
      await fetch('/api/social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'like',
          targetType,
          targetId,
        }),
      });
      mutate(`/api/social?targetType=${targetType}&targetId=${targetId}`);
      mutate(`/api/social/stats?targetType=${targetType}&targetId=${targetId}`);
    } catch (error) {
      console.error('Like error:', error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleBookmark = async () => {
    setIsBookmarking(true);
    try {
      await fetch('/api/social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bookmark',
          targetType,
          targetId,
        }),
      });
      mutate(`/api/social?targetType=${targetType}&targetId=${targetId}`);
      mutate(`/api/social/stats?targetType=${targetType}&targetId=${targetId}`);
    } catch (error) {
      console.error('Bookmark error:', error);
    } finally {
      setIsBookmarking(false);
    }
  };

  const handleUsage = async () => {
    setIsTogglingUsage(true);
    try {
      await fetch('/api/social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'usage',
          targetType: 'tool',
          targetId,
        }),
      });
      mutate(`/api/social?targetType=${targetType}&targetId=${targetId}`);
      mutate(`/api/social/stats?targetType=${targetType}&targetId=${targetId}`);
    } catch (error) {
      console.error('Usage error:', error);
    } finally {
      setIsTogglingUsage(false);
    }
  };

  const handleRating = async (rating: number) => {
    setIsRating(true);
    try {
      await fetch('/api/social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'rating',
          targetType,
          targetId,
          rating,
        }),
      });
      mutate(`/api/social?targetType=${targetType}&targetId=${targetId}`);
      mutate(`/api/social/stats?targetType=${targetType}&targetId=${targetId}`);
    } catch (error) {
      console.error('Rating error:', error);
    } finally {
      setIsRating(false);
    }
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* いいねボタン */}
      <Button
        variant="outline"
        size="sm"
        onClick={handleLike}
        disabled={isLiking}
        className={userData?.hasLiked ? 'border-red-500/50 bg-red-50 text-red-600 hover:bg-red-50' : 'hover:border-red-300'}
      >
        <Heart
          className={`h-4 w-4 ${userData?.hasLiked ? 'fill-current' : ''}`}
        />
        <span className="ml-1">{stats?.likesCount || 0}</span>
      </Button>

      {/* コメントボタン */}
      {showComments && (
        <Button variant="outline" size="sm" onClick={onCommentClick}>
          <MessageCircle className="h-4 w-4" />
          <span className="ml-1">{stats?.commentsCount || 0}</span>
        </Button>
      )}

      {/* ブックマークボタン */}
      <Button
        variant="outline"
        size="sm"
        onClick={handleBookmark}
        disabled={isBookmarking}
        className={userData?.hasBookmarked ? 'border-blue-500/50 bg-blue-50 text-blue-600 hover:bg-blue-50' : 'hover:border-blue-300'}
      >
        <Bookmark
          className={`h-4 w-4 ${userData?.hasBookmarked ? 'fill-current' : ''}`}
        />
        <span className="ml-1">{stats?.bookmarksCount || 0}</span>
      </Button>

      {/* 「自分も使っている」ボタン（ツールのみ） */}
      {showUsage && targetType === 'tool' && (
        <Button
          variant="outline"
          size="sm"
          onClick={handleUsage}
          disabled={isTogglingUsage}
          className={userData?.isUsing ? 'border-green-500/50 bg-green-50 text-green-600 hover:bg-green-50' : 'hover:border-green-300'}
        >
          <CheckCircle
            className={`h-4 w-4 ${userData?.isUsing ? 'fill-current' : ''}`}
          />
          <span className="ml-1">使用中</span>
          {stats?.usageCount > 0 && (
            <span className="ml-1 text-xs">({stats.usageCount})</span>
          )}
        </Button>
      )}

      {/* 評価（ツール・ユースケースのみ） */}
      {showRating && (targetType === 'tool' || targetType === 'use_case') && (
        <div className="flex items-center gap-1 border rounded-md px-3 py-1.5 bg-background">
          {[1, 2, 3, 4, 5].map((rating) => (
            <button
              key={rating}
              onClick={() => handleRating(rating)}
              disabled={isRating}
              className="transition-transform hover:scale-110 disabled:opacity-50"
            >
              <Star
                className={`h-4 w-4 ${
                  userData?.userRating && rating <= userData.userRating
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'text-muted-foreground/30 hover:text-muted-foreground'
                }`}
              />
            </button>
          ))}
          {stats?.averageRating && (
            <span className="text-sm text-muted-foreground ml-2 border-l pl-2">
              {stats.averageRating} <span className="text-xs">({stats.ratingsCount})</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

