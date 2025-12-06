'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { MultiSelect } from '@/components/ui/multi-select';
import useSWR, { mutate } from 'swr';
import { UseCase } from '@/lib/db/schema';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type AssetOption = {
  id: number;
  name: string;
  slug: string;
  assetType: string;
  iconUrl: string | null;
};

type UseCaseWithAssets = UseCase & {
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
};

// MultiSelect用のアイコン文字列生成
const getIconForMultiSelect = (assetType: string) => {
  const icons: Record<string, string> = {
    provider: '🏢',
    service: '🌐',
    model: '🤖',
    tool: '🛠️',
    mcp_tool: '🔌',
  };
  return icons[assetType] || '🔹';
};

export default function UseCaseEditPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { data, error, isLoading } = useSWR<{ useCase: UseCaseWithAssets }>(
    id ? `/api/use-cases/${id}` : null,
    fetcher
  );

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    shortDescription: '',
    description: '',
    goal: '',
    scenarioText: '',
    expectedOutcome: '',
    difficulty: 'intermediate',
    estimatedTime: '',
    thumbnailUrl: '',
    heroImageUrl: '',
    isPublic: 0,
  });

  const [relatedAssetIds, setRelatedAssetIds] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [isUploadingHero, setIsUploadingHero] = useState(false);

  // すべてのアセットを取得
  const { data: assetsData } = useSWR<{ assets: AssetOption[] }>(
    '/api/tool-plaza/by-type?types=provider,service,model,tool,mcp_tool',
    fetcher
  );

  useEffect(() => {
    if (data?.useCase) {
      const useCase = data.useCase;
      setFormData({
        title: useCase.title,
        slug: useCase.slug || '',
        shortDescription: useCase.shortDescription || '',
        description: useCase.description || '',
        goal: useCase.goal || '',
        scenarioText: useCase.scenarioText || '',
        expectedOutcome: useCase.expectedOutcome || '',
        difficulty: useCase.difficulty || 'intermediate',
        estimatedTime: useCase.estimatedTime || '',
        thumbnailUrl: useCase.thumbnailUrl || '',
        heroImageUrl: useCase.heroImageUrl || '',
        isPublic: useCase.isPublic,
      });
      
      // 関連アセットのIDをセット
      if (useCase.assets) {
        setRelatedAssetIds(useCase.assets.map(a => a.asset.id));
      }
    }
  }, [data]);

  const handleFileUpload = async (file: File, type: 'thumbnail' | 'hero') => {
    if (type === 'thumbnail') setIsUploadingThumbnail(true);
    else setIsUploadingHero(true);

    try {
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: uploadFormData,
      });

      if (!response.ok) throw new Error('アップロードに失敗しました');

      const { url } = await response.json();
      
      if (type === 'thumbnail') {
        setFormData(prev => ({ ...prev, thumbnailUrl: url }));
      } else {
        setFormData(prev => ({ ...prev, heroImageUrl: url }));
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('アップロードに失敗しました');
    } finally {
      if (type === 'thumbnail') setIsUploadingThumbnail(false);
      else setIsUploadingHero(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const response = await fetch(`/api/use-cases/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          relatedAssetIds,
        }),
      });

      if (!response.ok) throw new Error('更新に失敗しました');

      await mutate(`/api/use-cases/${id}`);
      router.push(`/aihub/use-cases/${id}`);
    } catch (error) {
      console.error('Save error:', error);
      alert('保存に失敗しました');
    } finally {
      setIsSaving(false);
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
            <Button onClick={() => router.push('/use-cases')} className="mt-4">
              戻る
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 w-full max-w-4xl mx-auto">
      <Button
        variant="ghost"
        onClick={() => router.push(`/use-cases/${id}`)}
        className="mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        戻る
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>ユースケースを編集</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 基本情報 */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">基本情報</h3>
              
              <div>
                <Label htmlFor="title">タイトル *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="shortDescription">短い説明</Label>
                <Input
                  id="shortDescription"
                  value={formData.shortDescription}
                  onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                  placeholder="カード表示用の一行説明"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="goal">ゴール</Label>
                <textarea
                  id="goal"
                  value={formData.goal}
                  onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                  placeholder="このユースケースで何を達成するか"
                  rows={2}
                  className="w-full mt-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <Label htmlFor="scenarioText">シナリオ・背景</Label>
                <textarea
                  id="scenarioText"
                  value={formData.scenarioText}
                  onChange={(e) => setFormData({ ...formData, scenarioText: e.target.value })}
                  placeholder="どんな状況・背景で使うか"
                  rows={3}
                  className="w-full mt-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <Label htmlFor="expectedOutcome">期待される成果</Label>
                <textarea
                  id="expectedOutcome"
                  value={formData.expectedOutcome}
                  onChange={(e) => setFormData({ ...formData, expectedOutcome: e.target.value })}
                  placeholder="例: 資料作成時間を2時間→30分に短縮"
                  rows={2}
                  className="w-full mt-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="difficulty">難易度</Label>
                  <select
                    id="difficulty"
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                    className="w-full mt-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="beginner">初心者向け</option>
                    <option value="intermediate">中級者向け</option>
                    <option value="advanced">上級者向け</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="estimatedTime">所要時間</Label>
                  <Input
                    id="estimatedTime"
                    value={formData.estimatedTime}
                    onChange={(e) => setFormData({ ...formData, estimatedTime: e.target.value })}
                    placeholder="例: 30分"
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            {/* 画像 */}
            <div className="space-y-4 pt-6 border-t">
              <h3 className="text-lg font-semibold text-gray-900">画像</h3>
              
              <div>
                <Label htmlFor="thumbnailFile">サムネイル画像</Label>
                <div className="mt-2 space-y-3">
                  {formData.thumbnailUrl && (
                    <div className="flex items-center gap-3">
                      <img 
                        src={formData.thumbnailUrl} 
                        alt="Thumbnail preview" 
                        className="w-32 h-20 object-cover rounded-lg border"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setFormData({ ...formData, thumbnailUrl: '' })}
                      >
                        削除
                      </Button>
                    </div>
                  )}
                  <input
                    id="thumbnailFile"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, 'thumbnail');
                    }}
                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-black file:text-white hover:file:bg-gray-800"
                    disabled={isUploadingThumbnail}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="heroFile">ヒーロー画像（詳細ページ用）</Label>
                <div className="mt-2 space-y-3">
                  {formData.heroImageUrl && (
                    <div className="flex items-center gap-3">
                      <img 
                        src={formData.heroImageUrl} 
                        alt="Hero preview" 
                        className="w-48 h-28 object-cover rounded-lg border"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setFormData({ ...formData, heroImageUrl: '' })}
                      >
                        削除
                      </Button>
                    </div>
                  )}
                  <input
                    id="heroFile"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, 'hero');
                    }}
                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-black file:text-white hover:file:bg-gray-800"
                    disabled={isUploadingHero}
                  />
                </div>
              </div>
            </div>

            {/* 使用ツール・モデル */}
            <div className="space-y-4 pt-6 border-t">
              <h3 className="text-lg font-semibold text-gray-900">使用ツール・モデル</h3>
              <p className="text-sm text-gray-600">
                このユースケースで使用するProvider、Service、Model、Tool、MCPを選択してください（複数選択可）
              </p>
              
              {assetsData?.assets && (
                <div>
                  <Label>関連するAIアセット</Label>
                  <div className="mt-2">
                    <MultiSelect
                      options={assetsData.assets.map(asset => ({
                        value: asset.id.toString(),
                        label: asset.name,
                        icon: getIconForMultiSelect(asset.assetType),
                      }))}
                      selected={relatedAssetIds.map(id => id.toString())}
                      onChange={(selected) => setRelatedAssetIds(selected.map(s => parseInt(s)))}
                      placeholder="アセットを選択してください"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    例: ChatGPTを使う場合は、ChatGPT（Service）とGPT-5（Model）を選択
                  </p>
                </div>
              )}
            </div>

            {/* 公開設定 */}
            <div className="space-y-4 pt-6 border-t">
              <h3 className="text-lg font-semibold text-gray-900">公開設定</h3>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={formData.isPublic === 0}
                    onChange={() => setFormData({ ...formData, isPublic: 0 })}
                    className="rounded"
                  />
                  <span className="text-sm">非公開（自分のみ）</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={formData.isPublic === 1}
                    onChange={() => setFormData({ ...formData, isPublic: 1 })}
                    className="rounded"
                  />
                  <span className="text-sm">公開（全員に共有）</span>
                </label>
              </div>
            </div>

            {/* アクション */}
            <div className="flex justify-end gap-3 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`/use-cases/${id}`)}
                disabled={isSaving}
              >
                キャンセル
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-black hover:bg-gray-800 text-white"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    保存中...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    保存する
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

