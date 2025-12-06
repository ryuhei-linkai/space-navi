'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { FeedView } from '@/components/media/feed-view';
import { ArticleCard } from '@/components/media/article-card';
import { Plus, Rss, FileText, Sparkles } from 'lucide-react';
import useSWR from 'swr';
import { CuratedContent } from '@/lib/db/schema';
import { AddToNaviButton } from '@/components/media/add-to-navi-button';
import { AddKnowledgeModal } from '@/components/media/add-knowledge-modal';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function MediaPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('official'); // 'official' | 'rss'
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedArticles, setSelectedArticles] = useState<number[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);

  // 公式記事の取得
  const { data: officialData } = useSWR<{ articles: CuratedContent[] }>(
    activeTab === 'official' ? '/api/media/articles?type=internal' : null,
    fetcher
  );

  const handleToggleArticle = (articleId: number) => {
    setSelectedArticles((prev) =>
      prev.includes(articleId)
        ? prev.filter((id) => id !== articleId)
        : [...prev, articleId]
    );
  };

  const handleConfirmSelection = () => {
    if (selectedArticles.length === 0) {
      alert('記事を選択してください');
      return;
    }
    setShowAddModal(true);
  };

  const handleModalClose = () => {
    setShowAddModal(false);
    setIsSelectMode(false);
    setSelectedArticles([]);
  };

  const articles = officialData?.articles || [];
  const selectedItems = articles
    .filter((a) => selectedArticles.includes(a.id))
    .map((a) => ({ id: a.id, title: a.title, type: 'article' }));

  return (
    <>
      <AddKnowledgeModal
        isOpen={showAddModal}
        onClose={handleModalClose}
        selectedItems={selectedItems}
        sourceType="article"
        onSuccess={handleModalClose}
      />

      <div className="p-6 md:p-10 w-full h-full flex flex-col">
        <div className="flex items-center justify-between flex-shrink-0 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              宇宙メディア
            </h1>
            <p className="text-gray-500">
              宇宙業界の最新ニュースと技術動向をお届けします
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AddToNaviButton
              onToggleSelectMode={() => setIsSelectMode(!isSelectMode)}
              isSelectMode={isSelectMode}
              selectedCount={selectedArticles.length}
            />
            {isSelectMode && selectedArticles.length > 0 && (
              <Button
                onClick={handleConfirmSelection}
                className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                追加する
              </Button>
            )}
            <Button onClick={() => router.push('/aihub/media/create')} className="bg-black hover:bg-gray-800 text-white">
              <Plus className="h-4 w-4 mr-2" />
              記事を作成
            </Button>
          </div>
        </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="border-b border-gray-200 mb-8">
          <TabsList className="bg-transparent p-0 h-auto gap-6">
            <TabsTrigger 
              value="official"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-black data-[state=active]:text-black text-gray-500 rounded-none px-1 py-3 font-medium transition-colors hover:text-gray-800"
            >
              <FileText className="h-4 w-4 mr-2" />
              公式記事
            </TabsTrigger>
            <TabsTrigger 
              value="rss"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-black data-[state=active]:text-black text-gray-500 rounded-none px-1 py-3 font-medium transition-colors hover:text-gray-800"
            >
              <Rss className="h-4 w-4 mr-2" />
              RSSニュース
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="official" className="flex-1 mt-0">
          {articles.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.map((article) => (
                <div key={article.id} className="relative">
                  {isSelectMode && (
                    <div className="absolute top-3 left-3 z-10">
                      <input
                        type="checkbox"
                        checked={selectedArticles.includes(article.id)}
                        onChange={() => handleToggleArticle(article.id)}
                        className="w-5 h-5 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  )}
                  <ArticleCard 
                    article={article}
                    useDetailPage={true}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 text-gray-500 bg-gray-50 rounded-lg">
              <p>まだ記事がありません。</p>
              <Button variant="link" onClick={() => router.push('/aihub/media/create')}>
                最初の記事を作成する
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="rss" className="flex-1 mt-0">
          <FeedView />
        </TabsContent>
      </Tabs>
    </div>
    </>
  );
}
