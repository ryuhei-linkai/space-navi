'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { X, Save, Globe, Lock } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

type SaveUseCaseModalProps = {
  isOpen: boolean;
  onClose: () => void;
  prompt: string;
  context: any;
  executionMode: 'chat' | 'agent';
  onSave?: () => void;
};

export function SaveUseCaseModal({
  isOpen,
  onClose,
  prompt,
  context,
  executionMode,
  onSave,
}: SaveUseCaseModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!title.trim()) {
      alert('タイトルを入力してください');
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch('/api/use-cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          prompt,
          context: JSON.stringify(context),
          executionMode,
          isPublic,
        }),
      });

      if (!response.ok) throw new Error('保存に失敗しました');

      alert('ユースケースを保存しました！');
      onSave?.();
      onClose();
    } catch (error) {
      console.error('Save use case error:', error);
      alert('保存に失敗しました');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>ユースケースとして保存</CardTitle>
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-100 rounded"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* タイトル */}
          <div>
            <Label htmlFor="title">タイトル *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例：競合分析レポート生成"
              className="mt-1"
              maxLength={100}
            />
          </div>

          {/* 説明 */}
          <div>
            <Label htmlFor="description">説明（任意）</Label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="このユースケースの使い方や特徴を説明..."
              rows={3}
              className="w-full mt-1 p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
              maxLength={500}
            />
          </div>

          {/* プロンプトプレビュー */}
          <div>
            <Label>プロンプト内容</Label>
            <div className="mt-1 p-3 bg-gray-50 border border-gray-200 rounded-md max-h-40 overflow-y-auto">
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {prompt}
              </p>
            </div>
          </div>

          {/* 実行モード表示 */}
          <div>
            <Label>実行モード</Label>
            <div className="mt-1 p-2 bg-gray-50 border border-gray-200 rounded-md">
              <p className="text-sm text-gray-700">
                {executionMode === 'chat' ? '💬 チャットモード' : '🤖 エージェントモード'}
              </p>
            </div>
          </div>

          {/* 公開設定 */}
          <div>
            <Label>公開設定</Label>
            <RadioGroup
              value={isPublic ? 'public' : 'private'}
              onValueChange={(value) => setIsPublic(value === 'public')}
              className="mt-2 space-y-2"
            >
              <div className="flex items-center space-x-2 p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                <RadioGroupItem value="private" id="private" />
                <Label htmlFor="private" className="flex-1 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-gray-600" />
                    <div>
                      <p className="font-medium">非公開</p>
                      <p className="text-xs text-gray-500">自分だけが使用できます</p>
                    </div>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-2 p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                <RadioGroupItem value="public" id="public" />
                <Label htmlFor="public" className="flex-1 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-gray-600" />
                    <div>
                      <p className="font-medium">公開</p>
                      <p className="text-xs text-gray-500">すべてのユーザーと共有します</p>
                    </div>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* アクション */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              キャンセル
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving || !title.trim()}
              className="bg-black hover:bg-gray-800 text-white"
            >
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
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
        </CardContent>
      </Card>
    </div>
  );
}

