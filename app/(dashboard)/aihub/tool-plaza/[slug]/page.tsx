'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ArrowLeft,
  ExternalLink,
  Calendar,
  CheckCircle2,
  Info,
  Edit2,
  Trash2,
  Building2,
  Globe,
  Brain,
  Wrench,
  Cable,
} from 'lucide-react';
import useSWR from 'swr';
import { AiAsset } from '@/lib/db/schema';
import { SocialActions } from '@/components/social/social-actions';
import { CommentSection } from '@/components/social/comment-section';
import { StatsBadge } from '@/components/social/stats-badge';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

// アセットタイプ別のアイコンとカラー
const ASSET_TYPE_CONFIG: Record<string, { 
  icon: React.ComponentType<{ className?: string }>; 
  gradient: string; 
  label: string;
  bgColor: string; // アイコン背景用
}> = {
  provider: { 
    icon: Building2, 
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #C4B5FD 100%)', // Purple gradient
    bgColor: 'bg-purple-50',
    label: 'Provider' 
  },
  service: { 
    icon: Globe, 
    gradient: 'linear-gradient(135deg, #2563EB 0%, #93C5FD 100%)', // Blue gradient
    bgColor: 'bg-blue-50',
    label: 'Service' 
  },
  model: { 
    icon: Brain, 
    gradient: 'linear-gradient(135deg, #059669 0%, #86EFAC 100%)', // Green gradient
    bgColor: 'bg-green-50',
    label: 'Model' 
  },
  tool: { 
    icon: Wrench, 
    gradient: 'linear-gradient(135deg, #EA580C 0%, #FED7AA 100%)', // Orange gradient
    bgColor: 'bg-orange-50',
    label: 'Tool' 
  },
  mcp_tool: { 
    icon: Cable, 
    gradient: 'linear-gradient(135deg, #DB2777 0%, #FBCFE8 100%)', // Pink gradient
    bgColor: 'bg-pink-50',
    label: 'MCP' 
  },
};

type AssetWithTags = {
  asset: AiAsset;
  tags: string[];
};

type RelatedAsset = {
  id: number;
  relatedAssetId: number;
  assetType: string;
  name: string;
  slug: string;
  iconUrl: string | null;
};

type RelatedUseCase = {
  id: number;
  title: string;
  slug: string | null;
  thumbnailUrl: string | null;
  shortDescription: string | null;
  difficulty: string | null;
  estimatedTime: string | null;
};

const ASSET_TYPE_LABELS: Record<string, string> = {
  provider: 'Provider',
  service: 'Service',
  model: 'Model',
  tool: 'Tool',
  mcp_tool: 'MCP',
};

const ASSET_TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  provider: Building2,
  service: Globe,
  model: Brain,
  tool: Wrench,
  mcp_tool: Cable,
};

export default function ToolPlazaDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const [showComments, setShowComments] = useState(false);

  const { data, error, isLoading } = useSWR<{ 
    asset: AssetWithTags;
    relations: RelatedAsset[];
    useCases: RelatedUseCase[];
  }>(
    slug ? `/api/tool-plaza/${slug}` : null,
    fetcher
  );

  // ユーザープロファイルを取得（業界情報用）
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

  if (error || !data) {
    return (
      <div className="p-6 md:p-10">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-red-500">アセットが見つかりません</p>
            <Button onClick={() => router.push('/tool-plaza')} className="mt-4">
              戻る
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { asset, tags } = data.asset;
  const typeConfig = ASSET_TYPE_CONFIG[asset.assetType] || ASSET_TYPE_CONFIG.tool;
  const typeData = asset.typeSpecificData as any || {};

  const handleDelete = async () => {
    if (!confirm('このアセットを削除しますか？')) return;

    try {
      const response = await fetch(`/api/tool-plaza/${slug}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('削除に失敗しました');

      router.push('/aihub/tool-plaza');
    } catch (error) {
      console.error('Delete error:', error);
      alert('削除に失敗しました');
    }
  };

  return (
    <div className="p-6 md:p-10 w-full max-w-5xl mx-auto space-y-6">
      {/* 戻るボタンと編集ボタン */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => router.push('/aihub/tool-plaza')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          ツール広場に戻る
        </Button>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => router.push(`/aihub/tool-plaza/${slug}/edit`)}
          >
            <Edit2 className="h-4 w-4 mr-2" />
            編集
          </Button>
          <Button
            variant="outline"
            onClick={handleDelete}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            削除
          </Button>
        </div>
      </div>

      {/* ヘッダー */}
      <div className="bg-white rounded-lg border p-6 md:p-8">
        <div className="flex items-start gap-6">
          {asset.iconUrl ? (
            <img 
              src={asset.iconUrl} 
              alt={asset.name}
              className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
            />
          ) : (
            <div className={`w-20 h-20 rounded-lg ${typeConfig.bgColor} flex items-center justify-center flex-shrink-0`}>
              <typeConfig.icon className="w-10 h-10 text-gray-700" />
            </div>
          )}
          
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold text-gray-900">{asset.name}</h1>
              <span 
                className="text-sm px-4 py-2 rounded-full font-semibold text-white shadow-md flex items-center gap-2"
                style={{ background: typeConfig.gradient }}
              >
                <typeConfig.icon className="w-4 h-4" />
                {typeConfig.label}
              </span>
            </div>
            
            <p className="text-gray-600 mb-4">{asset.shortDescription}</p>
            
            <div className="flex flex-wrap gap-2">
              {asset.officialUrl && (
                <Button
                  onClick={() => window.open(asset.officialUrl!, '_blank')}
                  size="sm"
                  className="bg-black hover:bg-gray-800"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  公式サイト
                </Button>
              )}
              {asset.documentationUrl && (
                <Button
                  onClick={() => window.open(asset.documentationUrl!, '_blank')}
                  variant="outline"
                  size="sm"
                >
                  <Info className="h-4 w-4 mr-2" />
                  ドキュメント
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* タグ */}
        {tags.length > 0 && (
          <div className="mt-6 pt-6 border-t">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">タグ</h3>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag, idx) => (
                <span key={idx} className="text-sm bg-gray-100 px-3 py-1 rounded-full text-gray-700">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ソーシャルアクション */}
        <div className="mt-6 pt-6 border-t">
          <SocialActions
            targetType="tool"
            targetId={asset.id}
            showUsage={true}
            showRating={true}
            onCommentClick={() => setShowComments(!showComments)}
          />
          
          {/* 業界別統計 */}
          {profileData?.industry && (
            <div className="mt-4">
              <StatsBadge
                targetType="tool"
                targetId={asset.id}
                industry={profileData.industry}
                showIndustryLabel={true}
              />
            </div>
          )}
        </div>
      </div>

      {/* 関連アセット */}
      {data.relations && data.relations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>関連するアセット</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {data.relations.map((relation) => {
                const RelatedIcon = ASSET_TYPE_ICONS[relation.assetType];
                const relatedTypeConfig = ASSET_TYPE_CONFIG[relation.assetType];
                return (
                  <div
                    key={relation.id}
                    onClick={() => router.push(`/aihub/tool-plaza/${relation.slug}`)}
                    className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    {relation.iconUrl ? (
                      <img 
                        src={relation.iconUrl} 
                        alt={relation.name}
                        className="w-10 h-10 rounded object-cover"
                      />
                    ) : (
                      <div className={`w-10 h-10 rounded ${relatedTypeConfig?.bgColor || 'bg-gray-100'} flex items-center justify-center`}>
                        {RelatedIcon && <RelatedIcon className="w-5 h-5 text-gray-700" />}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{relation.name}</p>
                      <p className="text-xs text-gray-500">{ASSET_TYPE_LABELS[relation.assetType]}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 詳細説明 */}
      {asset.fullDescription && (
        <Card>
          <CardHeader>
            <CardTitle>詳細</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 whitespace-pre-wrap">{asset.fullDescription}</p>
          </CardContent>
        </Card>
      )}

      {/* タイプ別の詳細情報 */}
      {Object.keys(typeData).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>技術情報</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {asset.assetType === 'model' && (
                <>
                  {typeData.contextWindow && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">Context Window</span>
                      <p className="text-lg">{typeData.contextWindow.toLocaleString()} tokens</p>
                    </div>
                  )}
                  {typeData.modalities && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">対応モダリティ</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {typeData.modalities.map((mod: string) => (
                          <span key={mod} className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                            {mod}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {typeData.modelStatus && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">ステータス</span>
                      <p className="text-lg">{typeData.modelStatus}</p>
                    </div>
                  )}
                </>
              )}
              
              {asset.assetType === 'tool' && (
                <>
                  {typeData.platforms && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">対応プラットフォーム</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {typeData.platforms.map((platform: string) => (
                          <span key={platform} className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded">
                            {platform}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {typeData.hasFreePlan !== undefined && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">無料プラン</span>
                      <p className="text-lg">{typeData.hasFreePlan ? '✓ あり' : '× なし'}</p>
                    </div>
                  )}
                  {typeData.supportsJapanese !== undefined && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">日本語対応</span>
                      <p className="text-lg">{typeData.supportsJapanese ? '✓ あり' : '× なし'}</p>
                    </div>
                  )}
                </>
              )}
              
              {asset.assetType === 'mcp_tool' && (
                <>
                  {typeData.mcpServerName && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">MCPサーバー名</span>
                      <p className="text-lg font-mono">{typeData.mcpServerName}</p>
                    </div>
                  )}
                  {typeData.repositoryUrl && (
                    <div>
                      <span className="text-sm font-medium text-gray-700">リポジトリ</span>
                      <a 
                        href={typeData.repositoryUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" />
                        GitHub
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 関連アセット表示を詳細説明の前に移動（上で定義済み） */}

      {/* このアセットを使用しているユースケース */}
      {data.useCases && data.useCases.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>このアセットを使用しているユースケース</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.useCases.map((useCase) => (
                <div
                  key={useCase.id}
                  onClick={() => router.push(`/use-cases/${useCase.id}`)}
                  className="flex gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  {useCase.thumbnailUrl && (
                    <img 
                      src={useCase.thumbnailUrl} 
                      alt={useCase.title}
                      className="w-20 h-20 rounded object-cover flex-shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm mb-1 line-clamp-2">{useCase.title}</p>
                    {useCase.shortDescription && (
                      <p className="text-xs text-gray-600 line-clamp-2">{useCase.shortDescription}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      {useCase.difficulty && (
                        <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                          {useCase.difficulty === 'beginner' && '初心者'}
                          {useCase.difficulty === 'intermediate' && '中級'}
                          {useCase.difficulty === 'advanced' && '上級'}
                        </span>
                      )}
                      {useCase.estimatedTime && (
                        <span className="text-xs text-gray-500">{useCase.estimatedTime}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 関連記事 */}
      <RelatedArticles assetId={asset.id} industry={profileData?.industry} />

      {/* コメントセクション */}
      {showComments && (
        <Card>
          <CardHeader>
            <CardTitle>コメント</CardTitle>
          </CardHeader>
          <CardContent>
            <CommentSection
              targetType="tool"
              targetId={asset.id}
            />
          </CardContent>
        </Card>
      )}

      {/* 更新情報 */}
      <Card>
        <CardHeader>
          <CardTitle>更新情報</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">ハブ上での最終更新</span>
              <span className="font-medium">
                {new Date(asset.recordUpdatedAt).toLocaleDateString('ja-JP')}
              </span>
            </div>
            {asset.sourceLastCheckedAt && (
              <div className="flex items-center justify-between">
                <span className="text-gray-600">情報確認日</span>
                <span className="font-medium">
                  {new Date(asset.sourceLastCheckedAt).toLocaleDateString('ja-JP')}
                </span>
              </div>
            )}
            {asset.officialLastUpdateDate && (
              <div className="flex items-center justify-between">
                <span className="text-gray-600">公式アップデート</span>
                <span className="font-medium">
                  {new Date(asset.officialLastUpdateDate).toLocaleDateString('ja-JP')}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// 関連記事コンポーネント
function RelatedArticles({ assetId, industry }: { assetId: number; industry?: string }) {
  const { data } = useSWR(`/api/relations?type=tool-articles&id=${assetId}`, fetcher);
  
  if (!data?.articles || data.articles.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>関連記事 (Top 5)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          {data.articles.slice(0, 5).map((article: any) => (
            <div
              key={article.id}
              className="flex gap-4 p-4 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
            >
              {article.thumbnailUrl && (
                <img 
                  src={article.thumbnailUrl} 
                  alt={article.title}
                  className="w-24 h-24 rounded object-cover flex-shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <h4 className="font-medium mb-1 line-clamp-2">{article.title}</h4>
                <p className="text-sm text-gray-600 line-clamp-2 mb-2">{article.summary}</p>
                <div className="flex items-center gap-2">
                  <StatsBadge
                    targetType="article"
                    targetId={article.id}
                    industry={industry}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}


