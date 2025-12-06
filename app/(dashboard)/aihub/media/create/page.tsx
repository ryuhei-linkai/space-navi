'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Sparkles, ArrowLeft, Save, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { MultiSelect } from '@/components/ui/multi-select';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function CreateArticlePage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  
  // 記事データ
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [selectedUseCases, setSelectedUseCases] = useState<string[]>([]);
  
  // AIフィードバック
  const [feedback, setFeedback] = useState<string | null>(null);

  // ツール一覧を取得
  const { data: toolsData } = useSWR('/api/tool-plaza', fetcher);
  const tools = toolsData?.assets || [];
  const toolOptions = tools.map((item: any) => ({
    value: item.asset.id.toString(),
    label: item.asset.name,
    icon: item.asset.iconUrl,
  }));

  // ユースケース一覧を取得
  const { data: useCasesData } = useSWR('/api/use-cases?filter=public', fetcher);
  const useCases = useCasesData?.useCases || [];
  const useCaseOptions = useCases.map((uc: any) => ({
    value: uc.id.toString(),
    label: uc.title,
    icon: uc.thumbnailUrl,
  }));

  // ファイルアップロード処理
  const handleFileUpload = async (file: File) => {
    setIsUploadingThumbnail(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('アップロードに失敗しました');

      const { url } = await response.json();
      setThumbnailUrl(url);
    } catch (error) {
      console.error('Upload error:', error);
      alert('アップロードに失敗しました');
    } finally {
      setIsUploadingThumbnail(false);
    }
  };

  // AI添削の実行
  const handleRefine = async () => {
    if (!content) return;
    setIsRefining(true);
    setFeedback(null);

    try {
      const response = await fetch('/api/media/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content }),
      });

      if (!response.ok) throw new Error('添削に失敗しました');

      const { result } = await response.json();
      
      // 結果を反映するか確認するUIが理想だが、今回は簡易的に直接更新＋フィードバック表示
      setTitle(result.refinedTitle);
      setContent(result.refinedContent);
      setTags(result.suggestedTags);
      setFeedback(result.feedback);
    } catch (error) {
      console.error(error);
      alert('AI添削中にエラーが発生しました');
    } finally {
      setIsRefining(false);
    }
  };

  // 記事の投稿
  const handleSubmit = async () => {
    if (!title || !content) {
      alert('タイトルと本文は必須です');
      return;
    }
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/media/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          content,
          thumbnailUrl,
          tags,
        }),
      });

      if (!response.ok) throw new Error('投稿に失敗しました');

      const { article } = await response.json();

      // 関連ツールのリレーションを作成
      if (selectedTools.length > 0) {
        await fetch('/api/relations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'article-tools',
            sourceId: article.id,
            targetIds: selectedTools.map((id) => parseInt(id)),
          }),
        });
      }

      // 関連ユースケースのリレーションを作成
      if (selectedUseCases.length > 0) {
        await fetch('/api/relations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'article-use-cases',
            sourceId: article.id,
            targetIds: selectedUseCases.map((id) => parseInt(id)),
          }),
        });
      }

      router.push('/aihub/media');
    } catch (error) {
      console.error(error);
      alert('投稿に失敗しました');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 md:p-10 w-full space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => router.back()} className="h-10 w-10 rounded-full">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">記事の新規作成</h1>
            <p className="text-sm text-gray-500">AIと共に、価値ある情報を発信しましょう</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={handleRefine}
            disabled={isRefining || !content}
            className="bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
          >
            {isRefining ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2 text-purple-600" />
            )}
            AI添削
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting} className="bg-black hover:bg-gray-800 text-white">
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            公開する
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* メインエディタ */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-2">
                <Label>タイトル</Label>
                <Input 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="読者の目を引くタイトルを入力..."
                  className="text-lg font-medium"
                />
              </div>

              <div className="space-y-2">
                <Label>サムネイル画像</Label>
                <div className="flex gap-2">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (file.size > 5 * 1024 * 1024) {
                          alert('ファイルサイズは5MB以下にしてください');
                          return;
                        }
                        handleFileUpload(file);
                      }
                    }}
                    disabled={isUploadingThumbnail}
                    className="flex-1"
                  />
                  {isUploadingThumbnail && (
                    <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  最大5MB（JPEG, PNG, GIF, WebP対応）
                </p>
                {thumbnailUrl && (
                  <div className="mt-2 relative aspect-video w-full overflow-hidden rounded-md bg-gray-100 border">
                    <img 
                      src={thumbnailUrl} 
                      alt="Thumbnail preview" 
                      className="object-cover w-full h-full"
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>本文 (Markdown)</Label>
                <Textarea 
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="# 見出し&#13;&#10;&#13;&#10;ここに本文を入力してください。AI添削を使うと、読みやすい構成に整形されます。"
                  className="min-h-[500px] font-mono"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* サイドパネル（設定・AIフィードバック） */}
        <div className="space-y-6">
          {/* AIフィードバック */}
          {feedback && (
            <Card className="bg-purple-50 border-purple-100">
              <CardHeader>
                <CardTitle className="text-lg flex items-center text-purple-800">
                  <Sparkles className="h-4 w-4 mr-2" />
                  AI編集者からのアドバイス
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-purple-900 whitespace-pre-wrap">
                  {feedback}
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">関連付け</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>関連ツール</Label>
                <MultiSelect
                  options={toolOptions}
                  selected={selectedTools}
                  onChange={setSelectedTools}
                  placeholder="ツールを選択..."
                />
                <p className="text-xs text-gray-500">
                  この記事で紹介しているツールを選択してください
                </p>
              </div>

              <div className="space-y-2">
                <Label>関連ユースケース</Label>
                <MultiSelect
                  options={useCaseOptions}
                  selected={selectedUseCases}
                  onChange={setSelectedUseCases}
                  placeholder="ユースケースを選択..."
                />
                <p className="text-xs text-gray-500">
                  この記事に関連する事例を選択してください
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">タグ設定</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {tags.map((tag, index) => (
                  <Badge key={index} variant="secondary" className="px-2 py-1">
                    {tag}
                    <button 
                      className="ml-2 hover:text-red-500"
                      onClick={() => setTags(tags.filter((_, i) => i !== index))}
                    >
                      ×
                    </button>
                  </Badge>
                ))}
                {tags.length === 0 && (
                  <p className="text-sm text-gray-500">
                    AI添削を実行すると、記事の内容から自動でタグが抽出されます。
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Input 
                  placeholder="タグを手動追加" 
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const val = e.currentTarget.value.trim();
                      if (val && !tags.includes(val)) {
                        setTags([...tags, val]);
                        e.currentTarget.value = '';
                      }
                    }
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

