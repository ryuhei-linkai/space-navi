import { NextRequest, NextResponse } from 'next/server';
import { executeChat } from '@/lib/agents/chat-agent';
import { getUser } from '@/lib/db/queries';

/**
 * グローバルチャットサイドバー用のAPI
 * AI活用提案のコンテキストを含めてチャットを処理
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

    const { messages, suggestions } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'メッセージが必要です' },
        { status: 400 }
      );
    }

    // AI活用提案をコンテキストとして追加
    let contextPrompt = '';
    if (suggestions && suggestions.length > 0) {
      contextPrompt = `
以下のAI活用提案を参照しながら、ユーザーの質問に答えてください：

${suggestions.map((s: any, idx: number) => `
【提案${idx + 1}: ${s.title}】
- ツール: ${s.tool}
- 内容: ${s.description}
`).join('\n')}

これらの提案について、具体的な実装方法、使い方、注意点などを詳しく説明してください。
---

`;
    }

    // 会話履歴を文字列に変換してプロンプト化
    const conversationPrompt = contextPrompt + messages
      .map((msg: { role: string; content: string }) => 
        `${msg.role === 'user' ? 'ユーザー' : 'アシスタント'}: ${msg.content}`
      )
      .join('\n\n');

    // チャットエージェントでチャット応答を生成
    const result = await executeChat(conversationPrompt);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || '応答の生成に失敗しました' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: {
        role: 'assistant',
        content: result.output,
      },
    });
  } catch (error: any) {
    console.error('Global Chat API Error:', error);
    
    if (error?.message?.includes('API key')) {
      return NextResponse.json(
        { error: 'OpenAI APIキーが無効です。環境変数を確認してください。' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: error?.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

