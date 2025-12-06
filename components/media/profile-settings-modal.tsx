'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Settings, Loader2 } from 'lucide-react';

interface ProfileData {
  jobCategories: string[];
  jobDescription: string;
  aiTools: string[];
  aiToolsOther: string;
  interests: string[];
  interestsOther: string;
  purpose: string;
}

const JOB_CATEGORIES = [
  { id: 'sales', label: '営業' },
  { id: 'marketing', label: 'マーケティング' },
  { id: 'developer', label: '開発・エンジニア' },
  { id: 'hr', label: '人事' },
  { id: 'finance', label: '経理・財務' },
  { id: 'planning', label: '企画' },
  { id: 'executive', label: '経営' },
  { id: 'other', label: 'その他' },
];

const AI_TOOLS = [
  { id: 'chatgpt', label: 'ChatGPT' },
  { id: 'claude', label: 'Claude' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'copilot', label: 'GitHub Copilot' },
  { id: 'midjourney', label: 'Midjourney' },
  { id: 'stable-diffusion', label: 'Stable Diffusion' },
  { id: 'notion-ai', label: 'Notion AI' },
  { id: 'perplexity', label: 'Perplexity' },
];

const INTERESTS = [
  { id: 'prompt_engineering', label: 'プロンプトエンジニアリング' },
  { id: 'automation', label: '業務自動化' },
  { id: 'image_generation', label: '画像生成' },
  { id: 'coding', label: 'コーディング支援' },
  { id: 'writing', label: '文書作成' },
  { id: 'data_analysis', label: 'データ分析' },
  { id: 'ai_news', label: 'AI最新ニュース' },
  { id: 'research', label: 'AI研究動向' },
];

const PURPOSES = [
  { id: 'efficiency', label: '日々の業務効率化のため' },
  { id: 'new_business', label: '新規事業・プロジェクトの検討のため' },
  { id: 'skill_up', label: '自身のスキルアップのため' },
  { id: 'trend', label: '業界トレンドの把握のため' },
];

interface ProfileSettingsModalProps {
  trigger?: React.ReactNode;
}

export function ProfileSettingsModal({ trigger }: ProfileSettingsModalProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({
    jobCategories: [],
    jobDescription: '',
    aiTools: [],
    aiToolsOther: '',
    interests: [],
    interestsOther: '',
    purpose: '',
  });

  useEffect(() => {
    if (open) {
      loadProfile();
    }
  }, [open]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/media/profile');
      const data = await res.json();
      if (data.profile) {
        setProfile({
          jobCategories: data.profile.jobCategories || [],
          jobDescription: data.profile.jobDescription || '',
          aiTools: data.profile.aiTools || [],
          aiToolsOther: data.profile.aiToolsOther || '',
          interests: data.profile.interests || [],
          interestsOther: data.profile.interestsOther || '',
          purpose: data.profile.purpose || '',
        });
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch('/api/media/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      setOpen(false);
      // フィードを更新するために画面をリロード
      window.location.reload();
    } catch (error) {
      console.error('Failed to save profile:', error);
    } finally {
      setSaving(false);
    }
  };

  const toggleSelection = (
    field: 'jobCategories' | 'aiTools' | 'interests',
    value: string
  ) => {
    setProfile((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((v) => v !== value)
        : [...prev[field], value],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Settings className="mr-2 h-4 w-4" />
            プロファイル設定
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>プロファイル設定</DialogTitle>
          <DialogDescription>
            あなたの情報を設定して、パーソナライズされたAI情報フィードを受け取りましょう
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-6 py-4">
            {/* 業務カテゴリ */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">あなたの業務について</Label>
              <p className="text-sm text-muted-foreground">業務カテゴリ（複数選択可）</p>
              <div className="flex flex-wrap gap-2">
                {JOB_CATEGORIES.map((category) => (
                  <Button
                    key={category.id}
                    type="button"
                    variant={profile.jobCategories.includes(category.id) ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => toggleSelection('jobCategories', category.id)}
                  >
                    {category.label}
                  </Button>
                ))}
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">詳しい業務内容（任意）</Label>
                <Textarea
                  placeholder="例: B2B SaaS企業で法人営業を担当。提案資料作成や顧客とのメール対応が主な業務です。"
                  value={profile.jobDescription}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, jobDescription: e.target.value }))
                  }
                  rows={2}
                />
              </div>
            </div>

            {/* 使用AIツール */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">使用中のAIツール</Label>
              <div className="flex flex-wrap gap-2">
                {AI_TOOLS.map((tool) => (
                  <Button
                    key={tool.id}
                    type="button"
                    variant={profile.aiTools.includes(tool.id) ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => toggleSelection('aiTools', tool.id)}
                  >
                    {tool.label}
                  </Button>
                ))}
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">その他のツール（任意）</Label>
                <Textarea
                  placeholder="例: Dify, Cursor, v0..."
                  value={profile.aiToolsOther}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, aiToolsOther: e.target.value }))
                  }
                  rows={1}
                />
              </div>
            </div>

            {/* 関心トピック */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">関心のあるトピック</Label>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((interest) => (
                  <Button
                    key={interest.id}
                    type="button"
                    variant={profile.interests.includes(interest.id) ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => toggleSelection('interests', interest.id)}
                  >
                    {interest.label}
                  </Button>
                ))}
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">その他の関心（任意）</Label>
                <Textarea
                  placeholder="例: AIエージェント, RAG, ファインチューニング..."
                  value={profile.interestsOther}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, interestsOther: e.target.value }))
                  }
                  rows={1}
                />
              </div>
            </div>

            {/* 情報収集の目的 */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">情報収集の目的</Label>
              <div className="space-y-2">
                {PURPOSES.map((purpose) => (
                  <div
                    key={purpose.id}
                    className={`flex items-center p-3 rounded-lg border cursor-pointer transition-colors ${
                      profile.purpose === purpose.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => setProfile((prev) => ({ ...prev, purpose: purpose.id }))}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border-2 mr-3 flex items-center justify-center ${
                        profile.purpose === purpose.id
                          ? 'border-primary'
                          : 'border-muted-foreground'
                      }`}
                    >
                      {profile.purpose === purpose.id && (
                        <div className="w-2 h-2 rounded-full bg-primary" />
                      )}
                    </div>
                    <span className="text-sm">{purpose.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 保存ボタン */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => setOpen(false)}>
                キャンセル
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    保存中...
                  </>
                ) : (
                  '保存'
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}


