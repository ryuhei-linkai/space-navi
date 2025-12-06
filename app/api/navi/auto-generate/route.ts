import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * 自動入力API
 * gpt-5-nanoを使って、選択されたカードと質問から補足プロンプトを生成
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { context } = await request.json();

    if (!context || typeof context !== 'object') {
      return NextResponse.json(
        { error: 'コンテキストが必要です' },
        { status: 400 }
      );
    }

    const { question, selectedCards, conversationHistory } = context;

    // プロンプトを構築
    const prompt = `
あなたはユーザーの代わりに回答を入力するAIアシスタントです。

【AIからの質問】
${question || 'カテゴリーを選んでください'}

【ユーザーが選択したカード】
${selectedCards?.join(', ') || 'なし'}

【あなたの役割】
上記の質問に対して、ユーザーが回答として入力しそうな**具体的な補足情報**を50文字以内で生成してください。

**重要**: 
- あなたは質問する側ではなく、**回答する側**です
- 「〜を教えてください」ではなく、「〜について詳しく知りたい」「〜を作成したい」のような回答文を生成
- ユーザーがカードを選んだ上で、さらに詳細を伝えたい内容を想定

【良い例】
質問: 「どのような文書を作成しますか？」
選択: 「プレゼン資料」
→ 「新製品発表会用、経営層向け、視覚的で分かりやすく」

質問: 「どんな分析をしたいですか？」
選択: 「市場分析」
→ 「AI業界の市場規模とトレンド、今後3年の成長予測」

【悪い例】
- 「興味のある分野を教えてください」← これは質問（NG）
- 「具体的な目的は？」← これは質問（NG）

回答文のみを返してください（JSON不要）。
`.trim();

    // gpt-4o-mini で生成（高速・低コスト）
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'user', content: prompt }
      ],
      max_tokens: 100,
      temperature: 0.7,
    });

    const generatedText = completion.choices[0]?.message?.content || '';

    return NextResponse.json({
      generatedText: generatedText.trim(),
    });
  } catch (error: any) {
    console.error('Auto Generate API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

