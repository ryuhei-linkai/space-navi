'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, Loader2, Building2, Globe, Brain, Wrench, Cable } from 'lucide-react';
import useSWR, { mutate } from 'swr';
import { AiAsset } from '@/lib/db/schema';
import { MultiSelect } from '@/components/ui/multi-select';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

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

type AssetOption = {
  id: number;
  name: string;
  slug: string;
  assetType: string;
  iconUrl: string | null;
};

const ASSET_TYPE_ICON_COMPONENTS: Record<string, React.ComponentType<{ className?: string }>> = {
  provider: Building2,
  service: Globe,
  model: Brain,
  tool: Wrench,
  mcp_tool: Cable,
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

export default function ToolPlazaEditPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const { data, error, isLoading } = useSWR<{ 
    asset: AssetWithTags;
    relations: RelatedAsset[];
  }>(
    slug ? `/api/tool-plaza/${slug}` : null,
    fetcher
  );

  const [formData, setFormData] = useState({
    name: '',
    assetType: 'tool',
    shortDescription: '',
    fullDescription: '',
    iconUrl: '',
    thumbnailUrl: '',
    officialUrl: '',
    documentationUrl: '',
    typeSpecificData: {} as any,
  });

  const [relatedAssetIds, setRelatedAssetIds] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingIcon, setIsUploadingIcon] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);

  // 自分以外のタイプを取得
  const getOtherTypes = (currentType: string): string[] => {
    const allTypes = ['provider', 'service', 'model', 'tool', 'mcp_tool'];
    return allTypes.filter(t => t !== currentType);
  };

  // 各タイプのアセットを取得
  const otherTypes = getOtherTypes(formData.assetType);
  const { data: assetsData } = useSWR<{ assets: AssetOption[] }>(
    otherTypes.length > 0 ? `/api/tool-plaza/by-type?types=${otherTypes.join(',')}` : null,
    fetcher
  );

  useEffect(() => {
    if (data?.asset) {
      const asset = data.asset.asset;
      setFormData({
        name: asset.name,
        assetType: asset.assetType,
        shortDescription: asset.shortDescription || '',
        fullDescription: asset.fullDescription || '',
        iconUrl: asset.iconUrl || '',
        thumbnailUrl: asset.thumbnailUrl || '',
        officialUrl: asset.officialUrl || '',
        documentationUrl: asset.documentationUrl || '',
        typeSpecificData: asset.typeSpecificData || {},
      });
      
      // 関連アセットのIDをセット
      if (data.relations) {
        setRelatedAssetIds(data.relations.map(r => r.relatedAssetId));
      }
    }
  }, [data]);

  const handleFileUpload = async (file: File, type: 'icon' | 'thumbnail') => {
    if (type === 'icon') setIsUploadingIcon(true);
    else setIsUploadingThumbnail(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('アップロードに失敗しました');

      const { url } = await response.json();
      
      if (type === 'icon') {
        setFormData(prev => ({ ...prev, iconUrl: url }));
      } else {
        setFormData(prev => ({ ...prev, thumbnailUrl: url }));
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('アップロードに失敗しました');
    } finally {
      if (type === 'icon') setIsUploadingIcon(false);
      else setIsUploadingThumbnail(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const response = await fetch(`/api/tool-plaza/${slug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          relatedAssetIds,
        }),
      });

      if (!response.ok) throw new Error('更新に失敗しました');

      await mutate(`/api/tool-plaza/${slug}`);
      router.push(`/aihub/tool-plaza/${slug}`);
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
            <p className="text-red-500">アセットが見つかりません</p>
            <Button onClick={() => router.push('/aihub/tool-plaza')} className="mt-4">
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
        onClick={() => router.push(`/aihub/tool-plaza/${slug}`)}
        className="mb-4"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        戻る
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>AIアセットを編集</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 基本情報 */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">基本情報</h3>
              
              <div>
                <Label htmlFor="name">名前 *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="assetType">タイプ *</Label>
                <select
                  id="assetType"
                  value={formData.assetType}
                  onChange={(e) => setFormData({ ...formData, assetType: e.target.value })}
                  className="w-full mt-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                  required
                >
                  <option value="provider">🏢 Provider（企業）</option>
                  <option value="service">🌐 Service（サービス）</option>
                  <option value="model">🤖 Model（モデル）</option>
                  <option value="tool">🛠️ Tool（ツール）</option>
                  <option value="mcp_tool">🔌 MCP Tool</option>
                </select>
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
                <Label htmlFor="fullDescription">詳細説明</Label>
                <textarea
                  id="fullDescription"
                  value={formData.fullDescription}
                  onChange={(e) => setFormData({ ...formData, fullDescription: e.target.value })}
                  placeholder="詳細ページに表示される説明文"
                  rows={4}
                  className="w-full mt-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
            </div>

            {/* メディア */}
            <div className="space-y-4 pt-6 border-t">
              <h3 className="text-lg font-semibold text-gray-900">メディア</h3>
              
              <div>
                <Label htmlFor="iconFile">アイコン画像</Label>
                <div className="mt-2 space-y-3">
                  {formData.iconUrl && (
                    <div className="flex items-center gap-3">
                      <img 
                        src={formData.iconUrl} 
                        alt="Icon preview" 
                        className="w-16 h-16 object-cover rounded-lg border"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setFormData({ ...formData, iconUrl: '' })}
                      >
                        削除
                      </Button>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      id="iconFile"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'icon');
                      }}
                      className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-black file:text-white hover:file:bg-gray-800"
                      disabled={isUploadingIcon}
                    />
                    {isUploadingIcon && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                  </div>
                </div>
              </div>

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
                  <div className="flex items-center gap-2">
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
                    {isUploadingThumbnail && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* リンク */}
            <div className="space-y-4 pt-6 border-t">
              <h3 className="text-lg font-semibold text-gray-900">リンク</h3>
              
              <div>
                <Label htmlFor="officialUrl">公式URL</Label>
                <Input
                  id="officialUrl"
                  value={formData.officialUrl}
                  onChange={(e) => setFormData({ ...formData, officialUrl: e.target.value })}
                  placeholder="https://example.com"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="documentationUrl">ドキュメントURL</Label>
                <Input
                  id="documentationUrl"
                  value={formData.documentationUrl}
                  onChange={(e) => setFormData({ ...formData, documentationUrl: e.target.value })}
                  placeholder="https://docs.example.com"
                  className="mt-1"
                />
              </div>
            </div>

            {/* 関連アセット */}
            <div className="space-y-4 pt-6 border-t">
              <h3 className="text-lg font-semibold text-gray-900">関連アセット</h3>
              <p className="text-sm text-gray-600">
                このアセットと関連する他のProvider、Service、Model、Tool、MCPを選択してください（複数選択可）
              </p>
              
              {assetsData?.assets && (
                <div>
                  <Label>関連する他のアセット</Label>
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
                    例: Gemini Chat（Service）なら、Google（Provider）とGemini 3.0 Pro（Model）を選択
                  </p>
                </div>
              )}
            </div>

            {/* タイプ別詳細設定 */}
            <div className="space-y-4 pt-6 border-t">
              <h3 className="text-lg font-semibold text-gray-900">タイプ別詳細情報</h3>
              
              {formData.assetType === 'model' && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="contextWindow">Context Window</Label>
                    <Input
                      id="contextWindow"
                      type="number"
                      value={formData.typeSpecificData.contextWindow || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        typeSpecificData: {
                          ...formData.typeSpecificData,
                          contextWindow: parseInt(e.target.value) || 0,
                        }
                      })}
                      placeholder="128000"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="modalities">対応モダリティ（カンマ区切り）</Label>
                    <Input
                      id="modalities"
                      value={formData.typeSpecificData.modalities?.join(', ') || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        typeSpecificData: {
                          ...formData.typeSpecificData,
                          modalities: e.target.value.split(',').map(s => s.trim()).filter(Boolean),
                        }
                      })}
                      placeholder="text, image, audio, video"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="modelStatus">モデルステータス</Label>
                    <select
                      id="modelStatus"
                      value={formData.typeSpecificData.modelStatus || 'GA'}
                      onChange={(e) => setFormData({
                        ...formData,
                        typeSpecificData: {
                          ...formData.typeSpecificData,
                          modelStatus: e.target.value,
                        }
                      })}
                      className="w-full mt-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
                    >
                      <option value="preview">Preview</option>
                      <option value="GA">GA</option>
                      <option value="deprecated">Deprecated</option>
                    </select>
                  </div>
                </div>
              )}

              {formData.assetType === 'tool' && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="platforms">対応プラットフォーム（カンマ区切り）</Label>
                    <Input
                      id="platforms"
                      value={formData.typeSpecificData.platforms?.join(', ') || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        typeSpecificData: {
                          ...formData.typeSpecificData,
                          platforms: e.target.value.split(',').map(s => s.trim()).filter(Boolean),
                        }
                      })}
                      placeholder="web, desktop, mobile"
                      className="mt-1"
                    />
                  </div>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.typeSpecificData.hasFreePlan || false}
                        onChange={(e) => setFormData({
                          ...formData,
                          typeSpecificData: {
                            ...formData.typeSpecificData,
                            hasFreePlan: e.target.checked,
                          }
                        })}
                        className="rounded"
                      />
                      <span className="text-sm">無料プランあり</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.typeSpecificData.supportsJapanese || false}
                        onChange={(e) => setFormData({
                          ...formData,
                          typeSpecificData: {
                            ...formData.typeSpecificData,
                            supportsJapanese: e.target.checked,
                          }
                        })}
                        className="rounded"
                      />
                      <span className="text-sm">日本語対応</span>
                    </label>
                  </div>
                </div>
              )}

              {formData.assetType === 'mcp_tool' && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="mcpServerName">MCPサーバー名</Label>
                    <Input
                      id="mcpServerName"
                      value={formData.typeSpecificData.mcpServerName || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        typeSpecificData: {
                          ...formData.typeSpecificData,
                          mcpServerName: e.target.value,
                        }
                      })}
                      placeholder="@modelcontextprotocol/server-example"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="repositoryUrl">リポジトリURL</Label>
                    <Input
                      id="repositoryUrl"
                      value={formData.typeSpecificData.repositoryUrl || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        typeSpecificData: {
                          ...formData.typeSpecificData,
                          repositoryUrl: e.target.value,
                        }
                      })}
                      placeholder="https://github.com/..."
                      className="mt-1"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* アクション */}
            <div className="flex justify-end gap-3 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`/aihub/tool-plaza/${slug}`)}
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

