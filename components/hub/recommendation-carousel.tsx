'use client';

import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface RecommendationCarouselProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  viewAllLink: string;
  viewAllText?: string;
}

export function RecommendationCarousel({
  title,
  icon,
  children,
  viewAllLink,
  viewAllText = 'もっと見る'
}: RecommendationCarouselProps) {
  const router = useRouter();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const containerWidth = scrollContainerRef.current.offsetWidth;
      const scrollAmount = containerWidth * 0.8; // コンテナ幅の80%をスクロール
      const currentScroll = scrollContainerRef.current.scrollLeft;
      const newScrollLeft = direction === 'right' 
        ? currentScroll + scrollAmount 
        : currentScroll - scrollAmount;
      
      scrollContainerRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth'
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {icon}
          <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        </div>
        <Button
          variant="ghost"
          onClick={() => router.push(viewAllLink)}
          className="text-gray-600 hover:text-gray-900"
        >
          {viewAllText}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>

      {/* カルーセル */}
      <div className="relative">
        {/* 左矢印 */}
        <button
          onClick={() => scroll('left')}
          className="absolute left-2 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 shadow-lg rounded-full p-2 transition-all hover:scale-110 border border-gray-200"
          aria-label="前へ"
        >
          <ChevronLeft className="h-5 w-5 text-gray-900" />
        </button>

        {/* スクロールコンテナ */}
        <div
          ref={scrollContainerRef}
          className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth pb-4 px-12"
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {children}
        </div>

        {/* 右矢印 */}
        <button
          onClick={() => scroll('right')}
          className="absolute right-2 top-1/2 -translate-y-1/2 z-20 bg-white hover:bg-gray-50 shadow-lg rounded-full p-2 transition-all hover:scale-110 border border-gray-200"
          aria-label="次へ"
        >
          <ChevronRight className="h-5 w-5 text-gray-900" />
        </button>
      </div>
    </div>
  );
}

