'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, ExternalLink, Calendar, Building2, Globe, Brain, Wrench, Cable, Sparkles, TrendingUp } from 'lucide-react';
import useSWR from 'swr';
import { SocialActions } from '@/components/social/social-actions';
import { CommentSection } from '@/components/social/comment-section';
import { StatsBadge } from '@/components/social/stats-badge';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

const ASSET_TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  provider: Building2,
  service: Globe,
  model: Brain,
  tool: Wrench,
  mcp_tool: Cable,
};

const ASSET_TYPE_LABELS: Record<string, string> = {
  provider: 'Provider',
  service: 'Service',
  model: 'Model',
  tool: 'Tool',
  mcp_tool: 'MCP',
};

export default function ArticleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const articleId = parseInt(params.id as string);
  const [showComments, setShowComments] = useState(false);

  const { data: article, isLoading, error } = useSWR(
    `/api/media/articles/${articleId}`,
    fetcher
  );

  const { data: relatedTools } = useSWR(
    `/api/relations?type=article-tools&id=${articleId}`,
    fetcher
  );

  const { data: relatedUseCases } = useSWR(
    `/api/relations?type=article-use-cases&id=${articleId}`,
    fetcher
  );

  const { data: profileData } = useSWR('/api/user/profile', fetcher);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto mb-2"></div>
          <p className="text-sm text-gray-500">読み込み中...</p>
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="p-6 md:p-10">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-red-500">記事が見つかりません</p>
            <Button onClick={() => router.push('/aihub/media')} className="mt-4">
              戻る
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 w-full max-w-5xl mx-auto space-y-6">
      {/* 戻るボタン */}
      <Button variant="ghost" onClick={() => router.push('/aihub/media')}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        AIメディアに戻る
      </Button>

      {/* ヘッダー */}
      <div className="bg-white rounded-lg border p-6 md:p-8">
        <img
          src={article.thumbnailUrl || '/images/default-thumbnail.png'}
          alt={article.title}
          className="w-full h-64 object-cover rounded-lg mb-6"
        />

        <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
          <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-medium">
            {article.category || 'Article'}
          </span>
          <span>•</span>
          <Calendar className="h-4 w-4" />
          <span>
            {article.publishedAt
              ? new Date(article.publishedAt).toLocaleDateString('ja-JP')
              : ''}
          </span>
          {article.source && (
            <>
              <span>•</span>
              <span>{article.source}</span>
            </>
          )}
        </div>

        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
          {article.title}
        </h1>

        {/* ソーシャルアクション */}
        <div className="mb-6 pb-6 border-b">
          <SocialActions
            targetType="article"
            targetId={articleId}
            onCommentClick={() => setShowComments(!showComments)}
          />
          
          {/* 業界別統計 */}
          {profileData?.industry && (
            <div className="mt-4">
              <StatsBadge
                targetType="article"
                targetId={articleId}
                industry={profileData.industry}
                showIndustryLabel={true}
              />
            </div>
          )}
        </div>

        {/* 記事要約 */}
        {article.aiSummary && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h3 className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              AI要約
            </h3>
            <p className="text-sm text-blue-900 whitespace-pre-wrap leading-relaxed">{article.aiSummary}</p>
          </div>
        )}

        {/* 記事本文（自社記事の場合は全文表示） */}
        <div className="article-content">
          {article.sourceType === 'internal' && article.originalContent ? (
            <ReactMarkdown 
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ node, ...props }) => <h1 className="text-3xl font-bold mt-8 mb-4 text-gray-900" {...props} />,
                h2: ({ node, ...props }) => <h2 className="text-2xl font-bold mt-6 mb-3 text-gray-900" {...props} />,
                h3: ({ node, ...props }) => <h3 className="text-xl font-semibold mt-4 mb-2 text-gray-800" {...props} />,
                h4: ({ node, ...props }) => <h4 className="text-lg font-semibold mt-3 mb-2 text-gray-800" {...props} />,
                p: ({ node, ...props }) => <p className="text-base text-gray-700 leading-relaxed mb-4" {...props} />,
                ul: ({ node, ...props }) => <ul className="list-disc list-inside mb-4 space-y-2 text-gray-700" {...props} />,
                ol: ({ node, ...props }) => <ol className="list-decimal list-inside mb-4 space-y-2 text-gray-700" {...props} />,
                li: ({ node, ...props }) => <li className="text-base leading-relaxed ml-4" {...props} />,
                a: ({ node, ...props }) => <a className="text-blue-600 hover:text-blue-800 underline" {...props} />,
                blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-gray-300 pl-4 italic text-gray-600 my-4" {...props} />,
                code: ({ node, inline, ...props }: any) => 
                  inline ? (
                    <code className="bg-gray-100 px-1.5 py-0.5 rounded text-sm text-gray-800 font-mono" {...props} />
                  ) : (
                    <code className="block bg-gray-100 p-4 rounded-lg text-sm text-gray-800 font-mono overflow-x-auto my-4" {...props} />
                  ),
                strong: ({ node, ...props }) => <strong className="font-bold text-gray-900" {...props} />,
                em: ({ node, ...props }) => <em className="italic text-gray-800" {...props} />,
              }}
            >
              {article.originalContent}
            </ReactMarkdown>
          ) : (
            <p className="text-gray-700 whitespace-pre-wrap text-lg leading-relaxed">
              {article.summary}
            </p>
          )}
        </div>

        {/* 活用ポイント */}
        {article.aiActionPoints && Array.isArray(article.aiActionPoints) && article.aiActionPoints.length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mt-6">
            <h3 className="text-sm font-semibold text-orange-900 mb-2 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              💡 活用ポイント
            </h3>
            <ul className="list-disc list-inside space-y-2 text-sm text-orange-900">
              {(article.aiActionPoints as string[]).map((point, idx) => (
                <li key={idx} className="leading-relaxed">{point}</li>
              ))}
            </ul>
          </div>
        )}

        {/* 元記事へのリンク（RSS記事のみ） */}
        {article.url && article.sourceType !== 'internal' && (
          <div className="mt-6">
            <Button
              onClick={() => window.open(article.url, '_blank')}
              className="bg-black hover:bg-gray-800"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              元の記事を読む
            </Button>
          </div>
        )}

        {/* タグ */}
        {article.aiRelevanceTags && Array.isArray(article.aiRelevanceTags) && article.aiRelevanceTags.length > 0 && (
          <div className="mt-6 pt-6 border-t">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">関連タグ</h3>
            <div className="flex flex-wrap gap-2">
              {(article.aiRelevanceTags as string[]).map((tag, idx) => (
                <span key={idx} className="text-sm bg-gray-100 px-3 py-1 rounded-full text-gray-700">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 関連ツール */}
      {relatedTools?.tools && relatedTools.tools.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>関連ツール</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {relatedTools.tools.map((tool: any) => (
                <div
                  key={tool.id}
                  onClick={() => router.push(`/tool-plaza/${tool.slug}`)}
                  className="flex flex-col items-center gap-2 p-4 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  {tool.iconUrl ? (
                    <img
                      src={tool.iconUrl}
                      alt={tool.name}
                      className="w-16 h-16 rounded object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded bg-gray-100 flex items-center justify-center">
                      {tool.assetType === 'provider' && <Building2 className="w-8 h-8 text-gray-600" />}
                      {tool.assetType === 'service' && <Globe className="w-8 h-8 text-gray-600" />}
                      {tool.assetType === 'model' && <Brain className="w-8 h-8 text-gray-600" />}
                      {tool.assetType === 'tool' && <Wrench className="w-8 h-8 text-gray-600" />}
                      {tool.assetType === 'mcp_tool' && <Cable className="w-8 h-8 text-gray-600" />}
                    </div>
                  )}
                  <p className="font-medium text-sm text-center line-clamp-2">
                    {tool.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {ASSET_TYPE_LABELS[tool.assetType]}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 関連ユースケース */}
      {relatedUseCases?.useCases && relatedUseCases.useCases.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>この記事に関連する事例</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {relatedUseCases.useCases.map((useCase: any) => (
                <div
                  key={useCase.id}
                  onClick={() => router.push(`/use-cases/${useCase.id}`)}
                  className="flex gap-4 p-4 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  {useCase.thumbnailUrl && (
                    <img
                      src={useCase.thumbnailUrl}
                      alt={useCase.title}
                      className="w-24 h-24 rounded object-cover flex-shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium mb-1 line-clamp-2">{useCase.title}</h4>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                      {useCase.shortDescription}
                    </p>
                    <div className="flex items-center gap-2">
                      {useCase.difficulty && (
                        <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                          {useCase.difficulty === 'beginner' && '初心者'}
                          {useCase.difficulty === 'intermediate' && '中級'}
                          {useCase.difficulty === 'advanced' && '上級'}
                        </span>
                      )}
                      {useCase.estimatedTime && (
                        <span className="text-xs text-gray-500">
                          {useCase.estimatedTime}
                        </span>
                      )}
                      <StatsBadge
                        targetType="use_case"
                        targetId={useCase.id}
                        industry={profileData?.industry}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* コメントセクション */}
      {showComments && (
        <Card>
          <CardHeader>
            <CardTitle>コメント</CardTitle>
          </CardHeader>
          <CardContent>
            <CommentSection targetType="article" targetId={articleId} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

