'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Loader2 } from 'lucide-react';
import { registerDifyApp } from '@/app/(dashboard)/hub/actions';
import { useRouter } from 'next/navigation';

export function RegisterAppModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (formData: FormData) => {
    setIsLoading(true);
    try {
      await registerDifyApp(formData);
      setIsOpen(false);
      router.refresh();
    } catch (error) {
      console.error('Failed to register app:', error);
      // TODO: Show error toast
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          新規追加
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>社内AIアプリを登録</DialogTitle>
          <DialogDescription>
            Difyで作成したアプリを社内メンバーに共有します。
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name">アプリ名称</Label>
            <Input id="name" name="name" placeholder="例: 議事録作成アシスタント" required />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="description">説明</Label>
            <Textarea 
              id="description" 
              name="description" 
              placeholder="このアプリが何をするものか、どう使うかを記載してください。" 
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="mcpEndpoint">アプリURL</Label>
            <Input 
              id="mcpEndpoint" 
              name="mcpEndpoint" 
              placeholder="https://udify.app/chat/..." 
              required 
            />
            <p className="text-xs text-muted-foreground">
              共有するDifyアプリの公開URLを入力してください。
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tags">タグ（カンマ区切り）</Label>
            <Input 
              id="tags" 
              name="tags" 
              placeholder="営業, 議事録, 効率化" 
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
              キャンセル
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              登録する
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

