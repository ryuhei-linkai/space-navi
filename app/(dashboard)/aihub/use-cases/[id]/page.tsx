'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ArrowLeft,
  Clock,
  Target,
  TrendingUp,
  Code,
  ExternalLink,
  Globe,
  Lock,
  Edit2,
  Trash2,
} from 'lucide-react';
import useSWR from 'swr';
import { UseCase, UseCaseStep, UseCaseLink, User } from '@/lib/db/schema';
import { SocialActions } from '@/components/social/social-actions';
import { CommentSection } from '@/components/social/comment-section';
import { StatsBadge } from '@/components/social/stats-badge';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type UseCaseWithDetails = UseCase & {
  steps: UseCaseStep[];
  links: UseCaseLink[];
  assets: Array<{
    asset: {
      id: number;
      name: string;
      slug: string;
      assetType: string;
      iconUrl: string | null;
    };
    role: string | null;
  }>;
  tags: string[];
};

const DIFFICULTY_CONFIG: Record<string, { label: string; color: string }> = {
  beginner: { label: '初心者向け', color: 'bg-green-100 text-green-700' },
  intermediate: { label: '中級者向け', color: 'bg-yellow-100 text-yellow-700' },
  advanced: { label: '上級者向け', color: 'bg-red-100 text-red-700' },
};

export default function UseCaseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [showComments, setShowComments] = useState(false);

  const { data, error, isLoading } = useSWR<{ useCase: UseCaseWithDetails }>(
    id ? `/api/use-cases/${id}` : null,
    fetcher
  );

  const { data: userData } = useSWR<User>('/api/user', fetcher);
  const currentUser = userData;
  
  const { data: profileData } = useSWR('/api/user/profile', fetcher);
  const { data: relatedArticles } = useSWR(`/api/relations?type=use-case-articles&id=${id}`, fetcher);

  const handleDelete = async () => {
    if (!confirm('このユースケースを削除しますか？')) return;

    try {
      const response = await fetch(`/api/use-cases/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('削除に失敗しました');

      router.push('/aihub/use-cases');
    } catch (error) {
      console.error('Delete error:', error);
      alert('削除に失敗しました');
    }
  };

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
            <p className="text-red-500">ユースケースが見つかりません</p>
            <Button onClick={() => router.push('/aihub/use-cases')} className="mt-4">
              戻る
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { useCase } = data;
  const difficultyConfig = useCase.difficulty ? DIFFICULTY_CONFIG[useCase.difficulty] : null;

  // デバッグ用（開発時のみ）
  console.log('Current User:', currentUser?.id, currentUser?.email);
  console.log('UseCase User ID:', useCase.userId);
  console.log('Can Edit:', currentUser && useCase.userId === currentUser.id);

  return (
    <div className="p-6 md:p-10 w-full max-w-5xl mx-auto space-y-6">
      {/* 戻るボタンと編集・削除ボタン */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => router.push('/aihub/use-cases')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          ユースケース広場に戻る
        </Button>
        <div className="flex gap-2">
          {/* デバッグ: 常に表示してみる */}
          {currentUser && (
            <>
              {useCase.userId === currentUser.id ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => router.push(`/aihub/use-cases/${id}/edit`)}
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
                </>
              ) : (
                <p className="text-xs text-gray-500">（他のユーザーが作成）</p>
              )}
            </>
          )}
          {!currentUser && (
            <p className="text-xs text-gray-500">（ログインが必要）</p>
          )}
        </div>
      </div>

      {/* ヘッダー */}
      <div className="bg-white rounded-lg border p-6 md:p-8">
        <img 
          src={useCase.heroImageUrl || useCase.thumbnailUrl || '/images/default-thumbnail.png'} 
          alt={useCase.title}
          className="w-full h-64 object-cover rounded-lg mb-6"
        />
        
        <div className="flex items-center gap-2 mb-3">
          {useCase.isPublic === 1 ? (
            <span className="text-xs flex items-center gap-1 text-gray-500">
              <Globe className="h-3 w-3" />
              公開
            </span>
          ) : (
            <span className="text-xs flex items-center gap-1 text-gray-500">
              <Lock className="h-3 w-3" />
              非公開
            </span>
          )}
          {difficultyConfig && (
            <span className={`text-xs px-2 py-1 rounded ${difficultyConfig.color}`}>
              {difficultyConfig.label}
            </span>
          )}
          {useCase.estimatedTime && (
            <span className="text-xs flex items-center gap-1 text-gray-500">
              <Clock className="h-3 w-3" />
              {useCase.estimatedTime}
            </span>
          )}
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-3">{useCase.title}</h1>
        
        {useCase.shortDescription && (
          <p className="text-lg text-gray-600 mb-4">{useCase.shortDescription}</p>
        )}

        {/* タグ */}
        {useCase.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {useCase.tags.map((tag, idx) => (
              <span key={idx} className="text-sm bg-gray-100 px-3 py-1 rounded-full text-gray-700">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* ソーシャルアクション */}
        <div className="mt-6 pt-6 border-t">
          <SocialActions
            targetType="use_case"
            targetId={useCase.id}
            showRating={true}
            onCommentClick={() => setShowComments(!showComments)}
          />
          
          {/* 業界別統計 */}
          {profileData?.industry && (
            <div className="mt-4">
              <StatsBadge
                targetType="use_case"
                targetId={useCase.id}
                industry={profileData.industry}
                showIndustryLabel={true}
              />
            </div>
          )}
        </div>
      </div>

      {/* ゴールと期待される成果 */}
      <div className="grid md:grid-cols-2 gap-4">
        {useCase.goal && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                ゴール
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700">{useCase.goal}</p>
            </CardContent>
          </Card>
        )}
        
        {useCase.expectedOutcome && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                期待される成果
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700">{useCase.expectedOutcome}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* シナリオ */}
      {useCase.scenarioText && (
        <Card>
          <CardHeader>
            <CardTitle>シナリオ・背景</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 whitespace-pre-wrap">{useCase.scenarioText}</p>
          </CardContent>
        </Card>
      )}

      {/* 使用ツール */}
      {useCase.assets.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>使用ツール・モデル</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {useCase.assets.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => router.push(`/aihub/tool-plaza/${item.asset.slug}`)}
                  className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  {item.asset.iconUrl ? (
                    <img 
                      src={item.asset.iconUrl} 
                      alt={item.asset.name}
                      className="w-10 h-10 rounded object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center">
                      🛠️
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{item.asset.name}</p>
                    {item.role && (
                      <p className="text-xs text-gray-500">{item.role}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 実行手順 */}
      {useCase.steps.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>実行手順</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {useCase.steps.map((step, idx) => (
                <div key={step.id} className="border-l-4 border-blue-500 pl-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="bg-blue-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <h3 className="font-bold text-lg">{step.stepTitle}</h3>
                  </div>
                  <p className="text-gray-700 mb-3 whitespace-pre-wrap">{step.bodyText}</p>
                  
                  {step.samplePrompt && (
                    <div className="bg-gray-900 text-gray-100 p-4 rounded-lg mb-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Code className="h-4 w-4" />
                        <span className="text-xs font-semibold">サンプルプロンプト</span>
                      </div>
                      <pre className="text-sm whitespace-pre-wrap font-mono">{step.samplePrompt}</pre>
                    </div>
                  )}
                  
                  {step.inputExample && (
                    <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg mb-3">
                      <p className="text-xs font-semibold text-blue-700 mb-1">入力例</p>
                      <p className="text-sm text-gray-700">{step.inputExample}</p>
                    </div>
                  )}
                  
                  {step.outputSampleUrl && (
                    <div className="mt-2">
                      <a 
                        href={step.outputSampleUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" />
                        出力サンプルを見る
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 外部リソース */}
      {useCase.links.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>関連リソース</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {useCase.links.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <p className="font-medium">{link.label}</p>
                    {link.linkType && (
                      <p className="text-xs text-gray-500">{link.linkType}</p>
                    )}
                  </div>
                  <ExternalLink className="h-4 w-4 text-gray-400" />
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 関連記事 */}
      {relatedArticles?.articles && relatedArticles.articles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>関連記事</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {relatedArticles.articles.map((article: any) => (
                <div
                  key={article.id}
                  onClick={() => router.push(`/aihub/media/${article.id}`)}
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
                    <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                      {article.summary}
                    </p>
                    <div className="flex items-center gap-2">
                      <StatsBadge
                        targetType="article"
                        targetId={article.id}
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
            <CommentSection
              targetType="use_case"
              targetId={useCase.id}
              currentUserId={currentUser?.id}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

