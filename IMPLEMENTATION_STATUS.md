# ソーシャル機能実装ステータス

## ✅ 完了した実装

### 1. データベーススキーマ ✅

**ファイル**: `lib/db/schema.ts`, `lib/db/migrations/0016_social_features.sql`

**追加されたテーブル**:
- `likes` - いいね機能
- `comments` - コメント機能
- `bookmarks` - ブックマーク機能
- `user_tool_usage` - 「自分も使っている」機能
- `ratings` - 評価機能（1-5星）
- `article_assets` - 記事×ツールのリレーション
- `article_use_cases` - 記事×ユースケースのリレーション

**追加されたフィールド**:
- `user_ai_profiles.industry` - 業界情報（製造業、IT、金融など）

**マイグレーション実行方法**:
```bash
pnpm db:migrate
```

---

### 2. バックエンドAPI ✅

#### ソーシャル機能API

**ファイル**: `app/api/social/route.ts`

**エンドポイント**:
- `POST /api/social` - いいね、コメント、ブックマーク、使用中、評価のアクション
  - パラメータ: `action`, `targetType`, `targetId`, `content`, `rating`, `isPublic`
- `GET /api/social` - ユーザーのインタラクション状態を取得
  - パラメータ: `targetType`, `targetId`

#### コメントAPI

**ファイル**: `app/api/social/comments/route.ts`

**エンドポイント**:
- `GET /api/social/comments` - コメント一覧を取得
- `DELETE /api/social/comments` - コメントを削除

#### ブックマークAPI

**ファイル**: `app/api/social/bookmarks/route.ts`

**エンドポイント**:
- `GET /api/social/bookmarks` - ブックマーク一覧を取得

#### 統計情報API

**ファイル**: `app/api/social/stats/route.ts`

**エンドポイント**:
- `GET /api/social/stats` - 統計情報を取得（いいね数、コメント数、ブックマーク数、使用者数、平均評価）
  - パラメータ: `targetType`, `targetId`, `industry` (オプション)

#### リレーションAPI

**ファイル**: `app/api/relations/route.ts`

**エンドポイント**:
- `GET /api/relations` - リレーション情報を取得
  - タイプ: `tool-articles`, `tool-use-cases`, `article-tools`, `article-use-cases`, `use-case-articles`
- `POST /api/relations` - リレーションを作成

---

### 3. レコメンドシステム ✅

**アルゴリズム**: ハイブリッド型（コンテンツベース30% + 行動ベース70%）

#### レコメンドサービス

**ファイル**: `lib/recommendations/service.ts`

**関数**:
- `getHybridRecommendations()` - ハイブリッドレコメンド
- `getContentBasedRecommendations()` - コンテンツベース類似度（pgvector）
- `getPopularItems()` - 人気アイテム（コールドスタート対策）
- `getRecommendationsWithFallback()` - フォールバック付きレコメンド

#### スコアリングロジック

**ファイル**: `lib/recommendations/scoring.ts`

**関数**:
- `getBehaviorScores()` - 行動ベーススコアを計算
  - いいね数 × 0.3 + ブックマーク数 × 0.2 + 使用者数 × 0.3 + 平均評価 × 0.2

#### キャッシング

**ファイル**: `lib/recommendations/cache.ts`

**キャッシュ戦略**:
- 行動スコア: 1時間キャッシュ
- レコメンド結果: 10分キャッシュ

---

### 4. UIコンポーネント ✅

#### ソーシャルアクション

**ファイル**: `components/social/social-actions.tsx`

**機能**:
- いいねボタン（トグル）
- コメントボタン
- ブックマークボタン（トグル）
- 「自分も使っている」ボタン（ツールのみ、トグル）
- 評価（5段階星、ツール・ユースケースのみ）

#### コメントセクション

**ファイル**: `components/social/comment-section.tsx`

**機能**:
- コメント一覧表示
- コメント投稿フォーム
- 公開範囲選択（全体/チーム内のみ）
- コメント削除（自分のコメントのみ）

#### 統計バッジ

**ファイル**: `components/social/stats-badge.tsx`

**機能**:
- いいね数、コメント数、ブックマーク数の表示
- 使用者数の表示（ツールのみ）
- 平均評価の表示（ツール・ユースケースのみ）
- 業界別表示モード

---

## 🚧 未完了の実装

### 5. ツール詳細ページの拡張 (pending)

**ファイル**: `app/(dashboard)/tool-plaza/[slug]/page.tsx`

**必要な追加**:

```tsx
import { SocialActions } from '@/components/social/social-actions';
import { CommentSection } from '@/components/social/comment-section';
import { StatsBadge } from '@/components/social/stats-badge';

// ページ内に追加
<div className="space-y-8">
  {/* ソーシャルアクション */}
  <SocialActions
    targetType="tool"
    targetId={asset.id}
    showUsage={true}
    showRating={true}
    onCommentClick={() => setShowComments(!showComments)}
  />

  {/* 業界別統計 */}
  <StatsBadge
    targetType="tool"
    targetId={asset.id}
    industry={userIndustry}
    showIndustryLabel={true}
  />

  {/* 関連記事セクション */}
  <RelatedArticles toolId={asset.id} />

  {/* 関連ユースケースセクション */}
  <RelatedUseCases toolId={asset.id} industry={userIndustry} />

  {/* コメントセクション */}
  {showComments && (
    <CommentSection
      targetType="tool"
      targetId={asset.id}
      currentUserId={user?.id}
    />
  )}
</div>
```

**関連記事コンポーネント**:

```tsx
// components/tool-plaza/related-articles.tsx
'use client';

import useSWR from 'swr';

export function RelatedArticles({ toolId }: { toolId: number }) {
  const { data } = useSWR(`/api/relations?type=tool-articles&id=${toolId}`);
  
  return (
    <div>
      <h3 className="text-xl font-bold mb-4">関連記事 (Top 5)</h3>
      <div className="grid gap-4">
        {data?.articles.slice(0, 5).map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    </div>
  );
}
```

---

### 6. 記事詳細ページの実装 (pending)

**ファイル**: `app/(dashboard)/media/[id]/page.tsx` (新規作成)

```tsx
'use client';

import { useParams } from 'next/navigation';
import useSWR from 'swr';
import { SocialActions } from '@/components/social/social-actions';
import { CommentSection } from '@/components/social/comment-section';

export default function ArticleDetailPage() {
  const params = useParams();
  const articleId = parseInt(params.id as string);
  
  const { data: article } = useSWR(`/api/media/articles/${articleId}`);
  const { data: relatedTools } = useSWR(`/api/relations?type=article-tools&id=${articleId}`);
  const { data: relatedUseCases } = useSWR(`/api/relations?type=article-use-cases&id=${articleId}`);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-4">{article?.title}</h1>
      
      {/* ソーシャルアクション */}
      <SocialActions
        targetType="article"
        targetId={articleId}
        onCommentClick={() => {}}
      />

      {/* 記事本文 */}
      <div className="prose mt-8">
        {article?.summary}
      </div>

      {/* 関連ツール */}
      <div className="mt-8">
        <h2 className="text-2xl font-bold mb-4">関連ツール</h2>
        <div className="grid grid-cols-3 gap-4">
          {relatedTools?.tools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      </div>

      {/* 関連ユースケース */}
      <div className="mt-8">
        <h2 className="text-2xl font-bold mb-4">関連事例</h2>
        <div className="grid gap-4">
          {relatedUseCases?.useCases.map((useCase) => (
            <UseCaseCard key={useCase.id} useCase={useCase} />
          ))}
        </div>
      </div>

      {/* コメントセクション */}
      <div className="mt-12">
        <CommentSection
          targetType="article"
          targetId={articleId}
        />
      </div>
    </div>
  );
}
```

---

### 7. ユースケース詳細ページの拡張 (pending)

**ファイル**: `app/(navi)/use-cases/[id]/page.tsx`

**追加するインポート**:

```tsx
import { SocialActions } from '@/components/social/social-actions';
import { CommentSection } from '@/components/social/comment-section';
import { StatsBadge } from '@/components/social/stats-badge';
```

**ページ内に追加**:

```tsx
<SocialActions
  targetType="use_case"
  targetId={useCaseId}
  showRating={true}
  onCommentClick={() => setShowComments(!showComments)}
/>

<StatsBadge
  targetType="use_case"
  targetId={useCaseId}
  industry={userIndustry}
  showIndustryLabel={true}
/>

{showComments && (
  <CommentSection
    targetType="use_case"
    targetId={useCaseId}
    currentUserId={user?.id}
  />
)}
```

---

### 8. 業界別フィルタリングUI (pending)

#### メディアページ

**ファイル**: `app/(dashboard)/media/page.tsx`

**追加**:

```tsx
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const [industry, setIndustry] = useState<string>('all');

<Select value={industry} onValueChange={setIndustry}>
  <SelectTrigger className="w-[200px]">
    <SelectValue placeholder="業界を選択" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="all">全業界</SelectItem>
    <SelectItem value="manufacturing">製造業</SelectItem>
    <SelectItem value="it">IT</SelectItem>
    <SelectItem value="finance">金融</SelectItem>
    <SelectItem value="retail">小売</SelectItem>
    <SelectItem value="healthcare">医療</SelectItem>
    <SelectItem value="education">教育</SelectItem>
    <SelectItem value="other">その他</SelectItem>
  </SelectContent>
</Select>
```

#### ツール広場ページ

**ファイル**: `app/(dashboard)/tool-plaza/page.tsx`

同様の業界フィルタードロップダウンを追加し、フィルタ値をAPIリクエストに渡す。

---

### 9. ブックマーク一覧ページ (pending)

**ファイル**: `app/(dashboard)/bookmarks/page.tsx` (新規作成)

```tsx
'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

export default function BookmarksPage() {
  const [activeTab, setActiveTab] = useState('all');
  
  const { data } = useSWR(`/api/social/bookmarks?type=${activeTab === 'all' ? '' : activeTab}`);
  
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">ブックマーク</h1>
      
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">すべて</TabsTrigger>
          <TabsTrigger value="article">記事</TabsTrigger>
          <TabsTrigger value="tool">ツール</TabsTrigger>
          <TabsTrigger value="use_case">事例</TabsTrigger>
        </TabsList>
        
        <TabsContent value={activeTab} className="mt-6">
          <div className="grid gap-4">
            {data?.bookmarks.map((bookmark) => (
              <BookmarkCard key={bookmark.id} bookmark={bookmark} />
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

---

### 10. プロファイル設定に業界選択を追加 (pending)

**ファイル**: `app/(dashboard)/dashboard/general/page.tsx`

**AccountForm内に追加**:

```tsx
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

<div>
  <Label htmlFor="industry" className="mb-2">
    業界
  </Label>
  <Select name="industry" defaultValue={user?.industry || 'other'}>
    <SelectTrigger>
      <SelectValue placeholder="業界を選択" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="manufacturing">製造業</SelectItem>
      <SelectItem value="it">IT</SelectItem>
      <SelectItem value="finance">金融</SelectItem>
      <SelectItem value="retail">小売</SelectItem>
      <SelectItem value="healthcare">医療</SelectItem>
      <SelectItem value="education">教育</SelectItem>
      <SelectItem value="other">その他</SelectItem>
    </SelectContent>
  </Select>
</div>
```

**Server Action更新** (`app/(login)/actions.ts`):

```tsx
// updateAccount関数に industry の処理を追加
const industry = formData.get('industry') as string;

// user_ai_profilesテーブルを更新
await db.update(userAiProfiles)
  .set({ industry })
  .where(eq(userAiProfiles.userId, user.id));
```

---

### 11. 記事作成ページに関連選択を追加 (pending)

**ファイル**: `app/(dashboard)/media/create/page.tsx`

**追加**:

```tsx
import { MultiSelect } from '@/components/ui/multi-select';

const [selectedTools, setSelectedTools] = useState<number[]>([]);
const [selectedUseCases, setSelectedUseCases] = useState<number[]>([]);

// フォーム内に追加
<div>
  <Label>関連ツール</Label>
  <MultiSelect
    options={tools}
    value={selectedTools}
    onChange={setSelectedTools}
  />
</div>

<div>
  <Label>関連ユースケース</Label>
  <MultiSelect
    options={useCases}
    value={selectedUseCases}
    onChange={setSelectedUseCases}
  />
</div>

// 保存時にリレーションAPIを呼ぶ
await fetch('/api/relations', {
  method: 'POST',
  body: JSON.stringify({
    type: 'article-tools',
    sourceId: articleId,
    targetIds: selectedTools,
  }),
});

await fetch('/api/relations', {
  method: 'POST',
  body: JSON.stringify({
    type: 'article-use-cases',
    sourceId: articleId,
    targetIds: selectedUseCases,
  }),
});
```

---

## 🚀 デプロイ前の確認事項

### 1. マイグレーション実行

```bash
pnpm db:migrate
```

### 2. 既存データへのEmbedding生成

記事、ツール、ユースケースにEmbeddingがない場合、レコメンド機能が動作しないため、既存のスクリプトを使用してEmbeddingを生成してください：

```bash
pnpm tsx scripts/generate-embeddings.ts
```

### 3. Redisの動作確認

レコメンドシステムはRedisキャッシュを使用します。Redisが起動していることを確認してください：

```bash
docker-compose up -d redis
```

### 4. 環境変数の確認

`.env`に以下が設定されていることを確認：

```
DATABASE_URL=...
REDIS_URL=...
OPENAI_API_KEY=...
```

---

## 📊 実装進捗

| 機能 | ステータス | ファイル |
|------|-----------|----------|
| データベーススキーマ | ✅ 完了 | `lib/db/schema.ts`, `lib/db/migrations/0016_social_features.sql` |
| ソーシャル機能API | ✅ 完了 | `app/api/social/route.ts` |
| コメントAPI | ✅ 完了 | `app/api/social/comments/route.ts` |
| ブックマークAPI | ✅ 完了 | `app/api/social/bookmarks/route.ts` |
| 統計情報API | ✅ 完了 | `app/api/social/stats/route.ts` |
| リレーションAPI | ✅ 完了 | `app/api/relations/route.ts` |
| レコメンドサービス | ✅ 完了 | `lib/recommendations/service.ts` |
| スコアリングロジック | ✅ 完了 | `lib/recommendations/scoring.ts` |
| キャッシング | ✅ 完了 | `lib/recommendations/cache.ts` |
| ソーシャルアクションUI | ✅ 完了 | `components/social/social-actions.tsx` |
| コメントセクションUI | ✅ 完了 | `components/social/comment-section.tsx` |
| 統計バッジUI | ✅ 完了 | `components/social/stats-badge.tsx` |
| ツール詳細ページ拡張 | 🚧 未完了 | `app/(dashboard)/tool-plaza/[slug]/page.tsx` |
| 記事詳細ページ | 🚧 未完了 | `app/(dashboard)/media/[id]/page.tsx` |
| ユースケース詳細ページ拡張 | 🚧 未完了 | `app/(navi)/use-cases/[id]/page.tsx` |
| 業界別フィルタリングUI | 🚧 未完了 | 各一覧ページ |
| ブックマーク一覧ページ | 🚧 未完了 | `app/(dashboard)/bookmarks/page.tsx` |
| プロファイル設定拡張 | 🚧 未完了 | `app/(dashboard)/dashboard/general/page.tsx` |
| 記事作成ページ拡張 | 🚧 未完了 | `app/(dashboard)/media/create/page.tsx` |

---

## 🎯 次のステップ

1. マイグレーションを実行してデータベースを更新
2. 残りの未完了UIを実装（上記コード例を参照）
3. ユーザーテストを実施
4. 業界別フィルタリングの精度を検証
5. レコメンドアルゴリズムのチューニング

---

## 📝 使用例

### ソーシャル機能の使用

```tsx
// いいね、ブックマーク、コメント、評価
<SocialActions
  targetType="tool"
  targetId={123}
  showUsage={true}
  showRating={true}
  onCommentClick={() => setShowComments(true)}
/>

// コメントセクション
<CommentSection
  targetType="tool"
  targetId={123}
  currentUserId={userId}
/>
```

### レコメンドの使用

```tsx
import { getRecommendationsWithFallback } from '@/lib/recommendations/service';

const recommendations = await getRecommendationsWithFallback(
  userId,
  'tool',
  currentToolId,
  10
);
```

### 業界別統計の取得

```tsx
const response = await fetch(
  `/api/social/stats?targetType=tool&targetId=123&industry=manufacturing`
);
const stats = await response.json();
// { likesCount, usageCount, averageRating, ... }
```

---

## 🤝 貢献

未完了の機能を実装する際は、既存のコンポーネントとAPIを活用してください。
質問があれば、このドキュメントまたはコード内のコメントを参照してください。


