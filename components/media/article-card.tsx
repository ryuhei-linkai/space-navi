'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CuratedContent } from '@/lib/db/schema';
import { 
  ExternalLink, 
  Bookmark, 
  BookmarkCheck, 
  ThumbsUp, 
  ThumbsDown,
  Sparkles,
  Clock,
  TrendingUp,
  ArrowRight,
  Heart,
  MessageSquare,
} from 'lucide-react';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';

interface ExtendedCuratedContent extends CuratedContent {
  relevanceScore?: number;
}

interface ArticleCardProps {
  article: ExtendedCuratedContent;
  onInteract?: (articleId: number, action: 'save' | 'rate', value?: boolean) => Promise<void>;
  initialInteraction?: {
    isSaved?: boolean;
    isHelpful?: boolean | null;
  };
  useDetailPage?: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  news: 'ニュース',
  tool: 'ツール',
  case_study: '事例',
  tutorial: 'チュートリアル',
};

const CATEGORY_COLORS: Record<string, string> = {
  news: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  tool: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
  case_study: 'bg-green-500/10 text-green-600 border-green-500/20',
  tutorial: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
};

export function ArticleCard({ article, onInteract, initialInteraction, useDetailPage = false }: ArticleCardProps) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(initialInteraction?.isSaved || false);
  const [isHelpful, setIsHelpful] = useState<boolean | null>(initialInteraction?.isHelpful ?? null);
  const [saving, setSaving] = useState(false);

  const toolTags = Array.isArray(article.aiToolTags) ? (article.aiToolTags as string[]) : [];
  const actionPoints = Array.isArray(article.aiActionPoints) ? (article.aiActionPoints as string[]) : [];
  const targetAudience = Array.isArray(article.targetAudience) ? (article.targetAudience as string[]) : [];

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (saving || !onInteract) return;
    setSaving(true);
    try {
      await onInteract(article.id, 'save');
      setIsSaved(!isSaved);
    } finally {
      setSaving(false);
    }
  };

  const handleRate = async (helpful: boolean) => {
    if (!onInteract) return;
    await onInteract(article.id, 'rate', helpful);
    setIsHelpful(helpful);
  };

  const timeAgo = article.publishedAt
    ? formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true, locale: ja })
    : null;

  const categoryClass = CATEGORY_COLORS[article.category] || 'bg-gray-500/10 text-gray-600';

  // ソーシャル統計を取得
  const { data: stats } = useSWR(
    useDetailPage ? `/api/social/stats?targetType=article&targetId=${article.id}` : null,
    fetcher
  );

  // 詳細ページに遷移する場合（公式記事スタイル）
  if (useDetailPage) {
    return (
      <Card 
        className="group relative flex flex-col overflow-hidden hover:shadow-lg transition-all cursor-pointer gap-0 p-0"
        onClick={() => router.push(`/aihub/media/${article.id}`)}
      >
        {/* サムネイル画像（上部）- aspect-videoで16:9比率、余白なし */}
        <div className="aspect-video w-full overflow-hidden bg-gray-100">
          <img
            src={article.thumbnailUrl || '/images/default-thumbnail.png'}
            alt={article.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
        
        {/* コンテンツ（下部） */}
        <div className="flex flex-1 flex-col p-4 pt-3">
          <div className="mb-2 flex items-center gap-2 text-xs text-gray-500">
            <Badge variant="outline" className={`text-xs ${categoryClass}`}>
              {CATEGORY_LABELS[article.category] || article.category}
            </Badge>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {timeAgo || 'N/A'}
            </span>
            {article.relevanceScore && article.relevanceScore > 50 && (
              <>
                <span>•</span>
                <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 text-xs">
                  <Sparkles className="h-3 w-3 mr-1" />
                  おすすめ
                </Badge>
              </>
            )}
          </div>
          
          <h3 className="mb-2 text-base font-bold leading-tight text-gray-900 group-hover:text-blue-600 line-clamp-2">
            {article.title}
          </h3>
          
          {article.source && (
            <p className="text-xs text-gray-500 mb-2">{article.source}</p>
          )}
          
          <p className="mb-3 flex-1 text-sm text-gray-600 line-clamp-2">
            {article.aiSummary || article.summary}
          </p>
          
          {/* ソーシャル統計 */}
          {stats && (
            <div className="flex items-center gap-3 text-xs text-gray-600 mb-2" onClick={(e) => e.stopPropagation()}>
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
            </div>
          )}
          
          <div className="flex flex-wrap gap-1 mt-auto">
            {toolTags.slice(0, 3).map((tag) => (
              <span key={tag} className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600">
                #{tag}
              </span>
            ))}
            {toolTags.length > 3 && (
              <span className="text-xs text-gray-400">+{toolTags.length - 3}</span>
            )}
          </div>
        </div>
      </Card>
    );
  }

  // Dialogモーダルで開く場合（既存の動作）
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Card className="h-full hover:shadow-lg transition-all duration-200 cursor-pointer flex flex-col text-left group border-border/50 hover:border-primary/30">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start gap-2 mb-2">
              <Badge variant="outline" className={`text-xs ${categoryClass}`}>
                {CATEGORY_LABELS[article.category] || article.category}
              </Badge>
              <div className="flex items-center gap-2">
                {article.relevanceScore && article.relevanceScore > 50 && (
                  <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 text-xs">
                    <Sparkles className="h-3 w-3 mr-1" />
                    おすすめ
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground whitespace-nowrap flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {timeAgo || 'N/A'}
                </span>
              </div>
            </div>
            <CardTitle className="text-base font-bold line-clamp-2 group-hover:text-primary transition-colors">
              {article.title}
            </CardTitle>
            {article.source && (
              <p className="text-xs text-muted-foreground mt-1">{article.source}</p>
            )}
          </CardHeader>
          <CardContent className="flex-grow pb-2">
            <p className="text-sm text-muted-foreground line-clamp-3">
              {article.aiSummary || article.summary}
            </p>
            {actionPoints.length > 0 && (
              <div className="mt-3 p-2 bg-primary/5 rounded-md border border-primary/10">
                <p className="text-xs font-medium text-primary flex items-center gap-1 mb-1">
                  <TrendingUp className="h-3 w-3" />
                  活用ポイント
                </p>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {actionPoints[0]}
                </p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-wrap gap-1.5 pt-2 border-t mt-auto">
            {toolTags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 h-5 bg-muted">
                {tag}
              </Badge>
            ))}
            {toolTags.length > 3 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 h-5 bg-muted">
                +{toolTags.length - 3}
              </Badge>
            )}
            <div className="flex-grow" />
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={handleSave}
              disabled={saving}
            >
              {isSaved ? (
                <BookmarkCheck className="h-4 w-4 text-primary" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </Button>
          </CardFooter>
        </Card>
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Badge className={categoryClass}>
              {CATEGORY_LABELS[article.category] || article.category}
            </Badge>
            <span className="text-sm text-muted-foreground font-medium">{article.source}</span>
          </div>
          <DialogTitle className="text-xl leading-snug">{article.title}</DialogTitle>
          <DialogDescription className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {timeAgo || 'N/A'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* AI要約 */}
          <div>
            <h4 className="font-semibold mb-2 text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              AI要約
            </h4>
            <div className="text-sm leading-relaxed whitespace-pre-wrap bg-muted/50 p-4 rounded-lg border">
              {article.aiSummary || article.summary}
            </div>
          </div>

          {/* 活用ポイント */}
          {actionPoints.length > 0 && (
            <div>
              <h4 className="font-semibold mb-2 text-sm uppercase tracking-wider text-primary flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                💡 あなたの業務への活用ポイント
              </h4>
              <div className="space-y-2 bg-primary/5 p-4 rounded-lg border border-primary/20">
                {actionPoints.map((point, idx) => (
                  <div key={idx} className="flex gap-2 text-sm">
                    <span className="text-primary font-bold">{idx + 1}.</span>
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 関連AIツール */}
          {toolTags.length > 0 && (
            <div>
              <h4 className="font-semibold mb-2 text-sm uppercase tracking-wider text-muted-foreground">
                関連AIツール
              </h4>
              <div className="flex flex-wrap gap-2">
                {toolTags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* 対象読者 */}
          {targetAudience.length > 0 && (
            <div>
              <h4 className="font-semibold mb-2 text-sm uppercase tracking-wider text-muted-foreground">
                おすすめの読者
              </h4>
              <div className="flex flex-wrap gap-2">
                {targetAudience.map((audience) => (
                  <Badge key={audience} variant="outline">
                    {audience}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* アクションエリア */}
          <div className="pt-4 border-t space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">この情報は役立ちましたか？</span>
                <Button
                  variant={isHelpful === true ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleRate(true)}
                >
                  <ThumbsUp className="h-4 w-4 mr-1" />
                  Yes
                </Button>
                <Button
                  variant={isHelpful === false ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleRate(false)}
                >
                  <ThumbsDown className="h-4 w-4 mr-1" />
                  No
                </Button>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSave}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 mr-1 text-primary" />
                    保存済み
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4 mr-1" />
                    保存
                  </>
                )}
              </Button>
            </div>
            <Button asChild className="w-full">
              <a href={article.url} target="_blank" rel="noopener noreferrer">
                元の記事を読む <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
