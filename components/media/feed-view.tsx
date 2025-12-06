'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { CuratedContent } from '@/lib/db/schema';
import { ArticleCard } from './article-card';
import { ProfileSettingsModal } from './profile-settings-modal';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  RefreshCw, 
  Loader2, 
  Settings, 
  Bookmark, 
  Sparkles,
  Filter,
  X,
} from 'lucide-react';

interface ExtendedCuratedContent extends CuratedContent {
  relevanceScore?: number;
}

interface FeedViewProps {
  initialArticles?: ExtendedCuratedContent[];
  isLoggedIn?: boolean;
}

const TOOL_FILTERS = [
  { id: 'chatgpt', label: 'ChatGPT' },
  { id: 'claude', label: 'Claude' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'copilot', label: 'Copilot' },
  { id: 'midjourney', label: 'Midjourney' },
];

const CATEGORIES = [
  { id: '', label: 'All' },
  { id: 'news', label: 'News' },
  { id: 'tool', label: 'Tools' },
  { id: 'case_study', label: 'Case Studies' },
  { id: 'tutorial', label: 'Tutorials' },
];

export function FeedView({ initialArticles = [], isLoggedIn = false }: FeedViewProps) {
  const [articles, setArticles] = useState<ExtendedCuratedContent[]>(initialArticles);
  const [loading, setLoading] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [category, setCategory] = useState('');
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [personalized, setPersonalized] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const fetchFeed = useCallback(async (pageNum: number = 1, append: boolean = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    
    try {
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (selectedTools.length > 0) params.set('tools', selectedTools.join(','));
      if (showSaved) params.set('saved', 'true');
      params.set('page', pageNum.toString());
      params.set('limit', '20');

      const res = await fetch(`/api/media/feed?${params.toString()}`);
      const data = await res.json();
      
      if (append) {
        setArticles(prev => [...prev, ...(data.articles || [])]);
      } else {
        setArticles(data.articles || []);
        setPage(1);
      }
      
      setPersonalized(data.personalized || false);
      const newHasMore = (data.articles || []).length >= 20;
      setHasMore(newHasMore);
      
      console.log(`Feed loaded: page=${pageNum}, articles=${(data.articles || []).length}, hasMore=${newHasMore}, total=${append ? articles.length + (data.articles || []).length : (data.articles || []).length}`);
    } catch (error) {
      console.error('Failed to fetch feed:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [category, selectedTools, showSaved, articles.length]);

  useEffect(() => {
    fetchFeed(1, false);
  }, [category, selectedTools, showSaved]);

  // 無限スクロールの実装（Intersection Observer API使用）
  useEffect(() => {
    if (!hasMore || loadingMore || !sentinelRef.current) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          console.log('Loading next page:', page + 1);
          const nextPage = page + 1;
          setPage(nextPage);
          fetchFeed(nextPage, true);
        }
      },
      { rootMargin: '400px' }
    );

    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [page, hasMore, loadingMore, fetchFeed]);

  const handleCollect = async () => {
    setCollecting(true);
    try {
      await fetch('/api/media/collect?action=all', { method: 'POST' });
      await fetchFeed(1, false);
    } catch (error) {
      console.error('Failed to collect:', error);
    } finally {
      setCollecting(false);
    }
  };

  const handleInteract = async (articleId: number, action: 'save' | 'rate', value?: boolean) => {
    try {
      await fetch('/api/media/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId, action, value }),
      });
    } catch (error) {
      console.error('Failed to interact:', error);
    }
  };

  const toggleTool = (toolId: string) => {
    setSelectedTools((prev) =>
      prev.includes(toolId) ? prev.filter((t) => t !== toolId) : [...prev, toolId]
    );
  };

  const clearFilters = () => {
    setSelectedTools([]);
    setCategory('');
    setShowSaved(false);
  };

  const hasActiveFilters = selectedTools.length > 0 || category || showSaved;

  return (
    <div className="space-y-6">
      {/* フィルターバー */}
      <div className="flex items-center justify-end">
        {/* 最新を取得ボタン */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleCollect}
          disabled={collecting}
        >
          {collecting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          最新を取得
        </Button>
      </div>

      {/* 記事リスト */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
          <p className="text-lg font-medium mb-2">記事が見つかりませんでした</p>
          <p className="text-sm mb-4">フィルターを変更するか、最新の記事を取得してください</p>
          <Button variant="outline" onClick={handleCollect} disabled={collecting}>
            {collecting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            記事を取得
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                onInteract={isLoggedIn ? handleInteract : undefined}
                useDetailPage={true}
              />
            ))}
          </div>
          
          {/* 無限スクロールのセンチネル要素 */}
          {hasMore && (
            <div ref={sentinelRef} className="h-10 w-full"></div>
          )}
          
          {/* 無限スクロールのローディング */}
          {loadingMore && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-sm text-muted-foreground">読み込み中...</span>
            </div>
          )}
          
          {/* これ以上データがない場合 */}
          {!hasMore && articles.length > 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">すべての記事を表示しました（{articles.length}件）</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}


