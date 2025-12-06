'use client';

import { useState, useRef, useEffect } from 'react';
import { UseCaseCard } from '@/components/use-cases/use-case-card';
import { ToolCard } from '@/components/tool-plaza/tool-card';
import { ArticleCard } from '@/components/media/article-card';
import { Globe, Wrench, Newspaper, Sparkles, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function AIHubPage() {
  const router = useRouter();
  
  // スクロール状態の管理
  const useCaseScrollRef = useRef<HTMLDivElement>(null);
  const toolScrollRef = useRef<HTMLDivElement>(null);
  const mediaScrollRef = useRef<HTMLDivElement>(null);
  
  const [canScrollLeft, setCanScrollLeft] = useState({
    useCase: false,
    tool: false,
    media: false
  });
  const [canScrollRight, setCanScrollRight] = useState({
    useCase: false,
    tool: false,
    media: false
  });
  
  // ユーザー情報取得
  const { data: userData } = useSWR('/api/user', fetcher);
  const currentUser = userData;

  // レコメンド取得
  const { data: useCaseData, error: useCaseError } = useSWR(
    '/api/recommendations?type=use_case&limit=10',
    fetcher
  );
  const { data: toolData, error: toolError } = useSWR(
    '/api/recommendations?type=tool&limit=10',
    fetcher
  );
  const { data: articleData, error: articleError } = useSWR(
    '/api/recommendations?type=article&limit=10',
    fetcher
  );

  const useCaseRecommendations = useCaseData?.recommendations || [];
  const toolRecommendations = toolData?.recommendations || [];
  const articleRecommendations = articleData?.recommendations || [];

  const isLoading = !useCaseData || !toolData || !articleData;

  // スクロール状態をチェックする関数
  const checkScrollability = (
    ref: React.RefObject<HTMLDivElement | null>,
    type: 'useCase' | 'tool' | 'media'
  ) => {
    if (ref.current) {
      const { scrollLeft, scrollWidth, clientWidth } = ref.current;
      
      setCanScrollLeft(prev => ({
        ...prev,
        [type]: scrollLeft > 5
      }));
      setCanScrollRight(prev => ({
        ...prev,
        [type]: scrollLeft < scrollWidth - clientWidth - 5
      }));
    }
  };

  // スクロール関数
  const handleScroll = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: 'left' | 'right',
    type: 'useCase' | 'tool' | 'media'
  ) => {
    if (ref.current) {
      // カード3枚分（約1100px）をスクロール
      const cardWidth = 360; // カード幅
      const gap = 16; // gap-4 = 1rem = 16px
      const scrollAmount = (cardWidth + gap) * 3;
      
      ref.current.scrollBy({
        left: direction === 'right' ? scrollAmount : -scrollAmount,
        behavior: 'smooth'
      });
      // スクロール後に状態を更新
      setTimeout(() => checkScrollability(ref, type), 300);
    }
  };

  // 初期チェックとリサイズ時の再チェック
  useEffect(() => {
    if (!isLoading && (useCaseRecommendations.length > 0 || toolRecommendations.length > 0 || articleRecommendations.length > 0)) {
      const checkAll = () => {
        if (useCaseRecommendations.length > 0) {
          checkScrollability(useCaseScrollRef, 'useCase');
        }
        if (toolRecommendations.length > 0) {
          checkScrollability(toolScrollRef, 'tool');
        }
        if (articleRecommendations.length > 0) {
          checkScrollability(mediaScrollRef, 'media');
        }
      };

      // DOM完全レンダリング後にチェック
      const timer = setTimeout(checkAll, 500);

      // ウィンドウリサイズ時の再チェック
      window.addEventListener('resize', checkAll);
      
      return () => {
        clearTimeout(timer);
        window.removeEventListener('resize', checkAll);
      };
    }
  }, [isLoading, useCaseRecommendations.length, toolRecommendations.length, articleRecommendations.length]);

  return (
    <div className="p-6 md:p-10 w-full max-w-[1400px] mx-auto space-y-12">
      {/* ヘッダー */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Sparkles className="h-8 w-8 text-gray-900" />
          <h1 className="text-4xl font-bold text-gray-900">AI広場</h1>
        </div>
        <p className="text-lg text-gray-600">
          あなたにおすすめのユースケース、AIツール、最新情報
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p className="text-gray-600">読み込み中...</p>
          </div>
        </div>
      ) : (
        <div className="space-y-16">
          {/* ユースケース広場 */}
          {useCaseRecommendations.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-gray-900 relative pb-2">
                    おすすめのユースケース
                    <div 
                      className="absolute bottom-0 left-0 right-0 h-1 rounded-full"
                      style={{ background: 'linear-gradient(90deg, #0080FF, #4DA8FF)' }}
                    />
                  </h2>
                </div>
                <Button
                  variant="ghost"
                  onClick={() => router.push('/aihub/use-cases')}
                  className="text-gray-600 hover:text-gray-900"
                >
                  もっと見る
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
              
              {/* PC: 横スクロール、スマホ: 縦スクロール */}
              <div className="sm:relative sm:-mx-6 md:-mx-10">
                {canScrollLeft.useCase && (
                  <button
                    onClick={() => handleScroll(useCaseScrollRef, 'left', 'useCase')}
                    className="hidden sm:block absolute left-2 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 shadow-lg rounded-full p-3 transition-all hover:scale-110 border border-gray-200"
                  >
                    <ChevronLeft className="h-5 w-5 text-gray-900" />
                  </button>
                )}
                
                <div
                  ref={useCaseScrollRef}
                  className="flex flex-col sm:flex-row gap-4 overflow-y-auto sm:overflow-x-scroll sm:overflow-y-visible scrollbar-hide pb-4 sm:px-6 md:px-10"
                  style={{ 
                    scrollbarWidth: 'none', 
                    msOverflowStyle: 'none',
                  }}
                  onScroll={() => checkScrollability(useCaseScrollRef, 'useCase')}
                >
                  {useCaseRecommendations.map((rec: any) => (
                    <div key={rec.id} className="w-full sm:flex-shrink-0 sm:w-[320px] md:w-[360px]">
                      <UseCaseCard
                        useCase={rec.data}
                        currentUserId={currentUser?.id}
                        showActions={false}
                      />
                    </div>
                  ))}
                </div>
                
                {canScrollRight.useCase && (
                  <button
                    onClick={() => handleScroll(useCaseScrollRef, 'right', 'useCase')}
                    className="hidden sm:block absolute right-2 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 shadow-lg rounded-full p-3 transition-all hover:scale-110 border border-gray-200"
                  >
                    <ChevronRight className="h-5 w-5 text-gray-900" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* AIツール広場 */}
          {toolRecommendations.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-gray-900 relative pb-2">
                    おすすめのAIツール
                    <div 
                      className="absolute bottom-0 left-0 right-0 h-1 rounded-full"
                      style={{ background: 'linear-gradient(90deg, #FF7722, #FFB088)' }}
                    />
                  </h2>
                </div>
                <Button
                  variant="ghost"
                  onClick={() => router.push('/aihub/tool-plaza')}
                  className="text-gray-600 hover:text-gray-900"
                >
                  もっと見る
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
              
              <div className="sm:relative sm:-mx-6 md:-mx-10">
                {canScrollLeft.tool && (
                  <button
                    onClick={() => handleScroll(toolScrollRef, 'left', 'tool')}
                    className="hidden sm:block absolute left-2 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 shadow-lg rounded-full p-3 transition-all hover:scale-110 border border-gray-200"
                  >
                    <ChevronLeft className="h-5 w-5 text-gray-900" />
                  </button>
                )}
                
                <div
                  ref={toolScrollRef}
                  className="flex flex-col sm:flex-row gap-4 overflow-y-auto sm:overflow-x-scroll sm:overflow-y-visible scrollbar-hide pb-4 sm:px-6 md:px-10"
                  style={{ 
                    scrollbarWidth: 'none', 
                    msOverflowStyle: 'none',
                  }}
                  onScroll={() => checkScrollability(toolScrollRef, 'tool')}
                >
                  {toolRecommendations.map((rec: any) => (
                    <div key={rec.id} className="w-full sm:flex-shrink-0 sm:w-[320px] md:w-[360px]">
                      <ToolCard asset={rec.data} />
                    </div>
                  ))}
                </div>
                
                {canScrollRight.tool && (
                  <button
                    onClick={() => handleScroll(toolScrollRef, 'right', 'tool')}
                    className="hidden sm:block absolute right-2 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 shadow-lg rounded-full p-3 transition-all hover:scale-110 border border-gray-200"
                  >
                    <ChevronRight className="h-5 w-5 text-gray-900" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* AIメディア広場 */}
          {articleRecommendations.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-gray-900 relative pb-2">
                    おすすめのAIメディア
                    <div 
                      className="absolute bottom-0 left-0 right-0 h-1 rounded-full bg-gray-300"
                    />
                  </h2>
                </div>
                <Button
                  variant="ghost"
                  onClick={() => router.push('/aihub/media')}
                  className="text-gray-600 hover:text-gray-900"
                >
                  もっと見る
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
              
              <div className="sm:relative sm:-mx-6 md:-mx-10">
                {canScrollLeft.media && (
                  <button
                    onClick={() => handleScroll(mediaScrollRef, 'left', 'media')}
                    className="hidden sm:block absolute left-2 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 shadow-lg rounded-full p-3 transition-all hover:scale-110 border border-gray-200"
                  >
                    <ChevronLeft className="h-5 w-5 text-gray-900" />
                  </button>
                )}
                
                <div
                  ref={mediaScrollRef}
                  className="flex flex-col sm:flex-row gap-4 overflow-y-auto sm:overflow-x-scroll sm:overflow-y-visible scrollbar-hide pb-4 sm:px-6 md:px-10"
                  style={{ 
                    scrollbarWidth: 'none', 
                    msOverflowStyle: 'none',
                  }}
                  onScroll={() => checkScrollability(mediaScrollRef, 'media')}
                >
                  {articleRecommendations.map((rec: any) => (
                    <div key={rec.id} className="w-full sm:flex-shrink-0 sm:w-[320px] md:w-[360px]">
                      <ArticleCard article={rec.data} useDetailPage={true} />
                    </div>
                  ))}
                </div>
                
                {canScrollRight.media && (
                  <button
                    onClick={() => handleScroll(mediaScrollRef, 'right', 'media')}
                    className="hidden sm:block absolute right-2 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 shadow-lg rounded-full p-3 transition-all hover:scale-110 border border-gray-200"
                  >
                    <ChevronRight className="h-5 w-5 text-gray-900" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* レコメンドが全て空の場合 */}
          {useCaseRecommendations.length === 0 && 
           toolRecommendations.length === 0 && 
           articleRecommendations.length === 0 && (
            <Card>
              <CardContent className="py-20 text-center">
                <Sparkles className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  おすすめを準備中です
                </h3>
                <p className="text-gray-600">
                  もう少しお待ちください。あなたにぴったりのコンテンツを見つけます。
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

