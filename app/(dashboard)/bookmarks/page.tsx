'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bookmark, FileText, Wrench, Lightbulb, Trash2 } from 'lucide-react';
import useSWR, { mutate } from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type TargetType = 'all' | 'article' | 'tool' | 'use_case';

export default function BookmarksPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TargetType>('all');

  const { data, isLoading } = useSWR(
    `/api/social/bookmarks${activeTab !== 'all' ? `?type=${activeTab}` : ''}`,
    fetcher
  );

  const bookmarks = data?.bookmarks || [];

  const handleRemoveBookmark = async (targetType: string, targetId: number) => {
    if (!confirm('ブックマークを削除しますか？')) return;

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

      // 再取得
      mutate(`/api/social/bookmarks${activeTab !== 'all' ? `?type=${activeTab}` : ''}`);
    } catch (error) {
      console.error('Remove bookmark error:', error);
    }
  };

  const handleNavigate = (bookmark: any) => {
    if (bookmark.targetType === 'article') {
      router.push(`/media/${bookmark.targetId}`);
    } else if (bookmark.targetType === 'tool') {
      router.push(`/tool-plaza/${bookmark.details?.slug}`);
    } else if (bookmark.targetType === 'use_case') {
      router.push(`/use-cases/${bookmark.targetId}`);
    }
  };

  return (
    <div className="p-6 md:p-10 w-full h-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          ブックマーク
        </h1>
        <p className="text-gray-500">
          保存した記事、ツール、事例を一覧で確認できます
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TargetType)}>
        <TabsList className="mb-6">
          <TabsTrigger value="all" className="flex items-center gap-2">
            <Bookmark className="h-4 w-4" />
            すべて
          </TabsTrigger>
          <TabsTrigger value="article" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            記事
          </TabsTrigger>
          <TabsTrigger value="tool" className="flex items-center gap-2">
            <Wrench className="h-4 w-4" />
            ツール
          </TabsTrigger>
          <TabsTrigger value="use_case" className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4" />
            事例
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          {isLoading ? (
            <div className="text-center py-12 text-gray-500">読み込み中...</div>
          ) : bookmarks.length === 0 ? (
            <div className="text-center py-12">
              <Bookmark className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">ブックマークがありません</p>
              <p className="text-sm text-gray-400 mt-2">
                気になる記事やツールをブックマークしてみましょう
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {bookmarks.map((bookmark: any) => (
                <Card
                  key={bookmark.id}
                  className="p-4 hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1" onClick={() => handleNavigate(bookmark)}>
                      <div className="flex items-center gap-2 mb-2">
                        {bookmark.targetType === 'article' && (
                          <FileText className="h-4 w-4 text-blue-500" />
                        )}
                        {bookmark.targetType === 'tool' && (
                          <Wrench className="h-4 w-4 text-orange-500" />
                        )}
                        {bookmark.targetType === 'use_case' && (
                          <Lightbulb className="h-4 w-4 text-green-500" />
                        )}
                        <span className="text-xs text-gray-500">
                          {bookmark.targetType === 'article' && '記事'}
                          {bookmark.targetType === 'tool' && 'ツール'}
                          {bookmark.targetType === 'use_case' && '事例'}
                        </span>
                      </div>

                      <h3 className="font-semibold text-lg mb-1 text-gray-900 hover:text-blue-600">
                        {bookmark.details?.title || bookmark.details?.name || '無題'}
                      </h3>

                      {bookmark.details?.shortDescription && (
                        <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                          {bookmark.details.shortDescription}
                        </p>
                      )}

                      {bookmark.details?.summary && (
                        <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                          {bookmark.details.summary}
                        </p>
                      )}

                      <p className="text-xs text-gray-400">
                        {new Date(bookmark.createdAt).toLocaleDateString('ja-JP', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                        にブックマーク
                      </p>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveBookmark(bookmark.targetType, bookmark.targetId);
                      }}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}


