import { openai } from '@ai-sdk/openai';
import { generateObject } from 'ai';
import { z } from 'zod';
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';

// 添削結果のスキーマ
const RefineContentSchema = z.object({
  refinedTitle: z.string().describe('より魅力的でクリックしたくなるタイトル案（元の意図を維持しつつ改善）'),
  refinedContent: z.string().describe('読みやすく構成された本文の改善案（Markdown形式）。見出し、箇条書き、改行を適切に使用。'),
  suggestedTags: z.array(z.string()).describe('記事の内容に基づいた適切なタグ（ターゲット職種、関連ツール、カテゴリなど）10個程度'),
  feedback: z.string().describe('なぜこのように修正したかの解説と、執筆者へのアドバイス'),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { title, content } = await request.json();

    if (!content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    const { object } = await generateObject({
      model: openai('gpt-4o-mini'),
      schema: RefineContentSchema,
      prompt: `
      あなたはプロのWebメディア編集者です。以下の記事の下書きを添削し、読者にとって有益で読みやすい記事にブラッシュアップしてください。

      # 下書き
      タイトル: ${title || '（未設定）'}
      本文:
      ${content}

      # 要件
      1. **タイトル**: キャッチーで、内容を端的に表すものに。
      2. **本文**: 
         - 読みやすい構成（H2, H3見出し、箇条書き）にMarkdownで整形してください。
         - 初心者にもわかりやすい平易な言葉を使ってください。
         - 「画像挿入位置」などのプレースホルダーがあればそのまま残してください。
      3. **タグ**: 
         - ユーザーへのリコメンドに使われるため、記事に関連する「職種（Sales, HRなど）」「AIツール名」「課題（議事録、要約など）」を網羅的に抽出してください。
      `,
    });

    return NextResponse.json({ result: object });
  } catch (error) {
    console.error('Refine API Error:', error);
    return NextResponse.json({ error: 'Failed to refine content' }, { status: 500 });
  }
}

