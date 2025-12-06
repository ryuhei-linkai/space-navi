'use client';

import { useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import useSWR, { mutate } from 'swr';

interface Comment {
  id: number;
  content: string;
  isPublic: boolean;
  createdAt: string;
  userName: string;
  userIndustry: string | null;
  userId: number;
}

const INDUSTRY_LABELS: Record<string, string> = {
  manufacturing: '製造業',
  it: 'IT',
  finance: '金融',
  retail: '小売',
  healthcare: '医療',
  education: '教育',
  other: 'その他',
};

interface CommentSectionProps {
  targetType: 'article' | 'tool' | 'use_case';
  targetId: number;
  currentUserId?: number;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function CommentSection({
  targetType,
  targetId,
  currentUserId,
}: CommentSectionProps) {
  const [content, setContent] = useState('');
  const [isPublic, setIsPublic] = useState('public');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // コメント一覧を取得
  const { data, error } = useSWR(
    `/api/social/comments?targetType=${targetType}&targetId=${targetId}`,
    fetcher
  );

  const comments: Comment[] = data?.comments || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    try {
      await fetch('/api/social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'comment',
          targetType,
          targetId,
          content,
          isPublic: isPublic === 'public',
        }),
      });

      setContent('');
      mutate(`/api/social/comments?targetType=${targetType}&targetId=${targetId}`);
      mutate(`/api/social/stats?targetType=${targetType}&targetId=${targetId}`);
    } catch (error) {
      console.error('Comment submit error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: number) => {
    if (!confirm('このコメントを削除しますか？')) return;

    try {
      await fetch(`/api/social/comments?id=${commentId}`, {
        method: 'DELETE',
      });
      mutate(`/api/social/comments?targetType=${targetType}&targetId=${targetId}`);
      mutate(`/api/social/stats?targetType=${targetType}&targetId=${targetId}`);
    } catch (error) {
      console.error('Comment delete error:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* コメント投稿フォーム */}
      <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg bg-muted/20">
        <div>
          <Label htmlFor="comment" className="text-sm font-medium">コメント</Label>
          <Textarea
            id="comment"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="コメントを入力..."
            rows={3}
            className="mt-2"
          />
        </div>

        <div>
          <Label className="text-sm font-medium">公開範囲</Label>
          <RadioGroup
            value={isPublic}
            onValueChange={setIsPublic}
            className="flex gap-4 mt-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="public" id="public" />
              <Label htmlFor="public" className="font-normal cursor-pointer text-sm">
                全体に公開
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="team" id="team" />
              <Label htmlFor="team" className="font-normal cursor-pointer text-sm">
                チーム内のみ
              </Label>
            </div>
          </RadioGroup>
        </div>

        <Button 
          type="submit" 
          disabled={isSubmitting || !content.trim()}
          size="sm"
          className="bg-black hover:bg-gray-800"
        >
          <Send className="h-4 w-4 mr-2" />
          コメントを投稿
        </Button>
      </form>

      {/* コメント一覧 */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          コメント ({comments.length})
        </h3>

        {comments.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-8 bg-muted/20 rounded-lg border">
            まだコメントがありません
          </p>
        ) : (
          <div className="space-y-3">
            {comments.map((comment) => (
              <div
                key={comment.id}
                className="border rounded-lg p-4 bg-background hover:bg-muted/20 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="font-medium text-sm">
                        {comment.userName || 'ユーザー'}
                      </span>
                      {comment.userIndustry && (
                        <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20">
                          {INDUSTRY_LABELS[comment.userIndustry] || comment.userIndustry}
                        </span>
                      )}
                      {!comment.isPublic && (
                        <span className="text-xs bg-muted px-2 py-0.5 rounded-full border">
                          チーム内のみ
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {new Date(comment.createdAt).toLocaleDateString('ja-JP', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                      {comment.content}
                    </p>
                  </div>

                  {/* 削除ボタン（自分のコメントのみ） */}
                  {currentUserId === comment.userId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(comment.id)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

