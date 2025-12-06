'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FeedView } from '@/components/media/feed-view';
import { Plus, Rss, FileText } from 'lucide-react';
import useSWR from 'swr';
import { CuratedContent } from '@/lib/db/schema';
import { StatsBadge } from '@/components/social/stats-badge';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function MediaPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('official'); // 'official' | 'rss'
  const [selectedIndustry, setSelectedIndustry] = useState<string>('all');

  // 公式記事の取得
  const { data: officialData } = useSWR<{ articles: CuratedContent[] }>(
    activeTab === 'official' ? '/api/media/articles?type=internal' : null,
    fetcher
  );
  
  const { data: profileData } = useSWR('/api/user/profile', fetcher);

  // RSS記事の取得（既存のAPIを使用、ただしパラメータ調整が必要ならfeed-view内で）
  // FeedViewコンポーネントが独自にfetchしている場合は、propsで制御する形にする

  return (
    <div className="p-6 md:p-10 w-full h-full flex flex-col">
      <div className="flex items-center justify-between flex-shrink-0 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            AIメディア
          </h1>
          <p className="text-gray-500">
            最新のAIトレンドと活用事例をお届けします
          </p>
        </div>
        <Button onClick={() => router.push('/media/create')} className="bg-black hover:bg-gray-800 text-white">
          <Plus className="h-4 w-4 mr-2" />
          記事を作成
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="border-b border-gray-200 mb-8">
          <div className="flex items-center justify-between mb-4">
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
            <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="業界で絞り込み" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全業界</SelectItem>
                <SelectItem value="manufacturing">製造業</SelectItem>
                <SelectItem value="it">IT・テクノロジー</SelectItem>
                <SelectItem value="finance">金融</SelectItem>
                <SelectItem value="retail">小売・流通</SelectItem>
                <SelectItem value="healthcare">医療・ヘルスケア</SelectItem>
                <SelectItem value="education">教育</SelectItem>
                <SelectItem value="other">その他</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <TabsContent value="official" className="flex-1 mt-0">
          {officialData?.articles && officialData.articles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {officialData.articles.map((article) => (
                <ArticleCard 
                  key={article.id} 
                  article={article} 
                  industry={selectedIndustry !== 'all' ? selectedIndustry : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 text-gray-500 bg-gray-50 rounded-lg">
              <p>まだ記事がありません。</p>
              <Button variant="link" onClick={() => router.push('/media/create')}>
                最初の記事を作成する
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="rss" className="flex-1 mt-0">
          {/* 既存のFeedViewを使用 */}
          <FeedView />
        </TabsContent>
      </Tabs>
    </div>
  );
  }

// 簡易的な記事カードコンポーネント（FeedView内のものと共通化してもよい）
function ArticleCard({ article, industry }: { article: CuratedContent; industry?: string }) {
  const router = useRouter();
  
  return (
    <div 
      className="group relative flex flex-col overflow-hidden rounded-lg border bg-white shadow-sm transition-all hover:shadow-md cursor-pointer"
      onClick={() => router.push(`/media/${article.id}`)}
    >
      <div className="aspect-video w-full overflow-hidden bg-gray-100">
        <img
          src={article.thumbnailUrl || '/images/default-thumbnail.png'}
          alt={article.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center gap-2 text-xs text-gray-500">
          <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
            Official
          </span>
          <span>•</span>
          <span>{new Date(article.publishedAt || '').toLocaleDateString()}</span>
        </div>
        <h3 className="mb-2 text-lg font-bold leading-tight text-gray-900 group-hover:text-blue-600">
          {article.title}
        </h3>
        <p className="mb-4 flex-1 text-sm text-gray-600 line-clamp-3">
          {article.summary}
        </p>
        
        {/* 業界別統計 */}
        {industry && industry !== 'all' && (
          <div className="mb-3" onClick={(e) => e.stopPropagation()}>
            <StatsBadge
              targetType="article"
              targetId={article.id}
              industry={industry}
              showIndustryLabel={false}
            />
          </div>
        )}
        
        <div className="flex flex-wrap gap-1">
          {(article.aiRelevanceTags as string[] || []).slice(0, 3).map((tag) => (
            <span key={tag} className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600">
              #{tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
