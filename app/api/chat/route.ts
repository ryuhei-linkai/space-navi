import { NextRequest, NextResponse } from 'next/server';
import { executeChat } from '@/lib/agents/chat-agent';

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'メッセージが必要です' },
        { status: 400 }
      );
    }

    // 会話履歴を文字列に変換してプロンプト化
    const conversationPrompt = messages
      .map((msg: { role: string; content: string }) => 
        `${msg.role}: ${msg.content}`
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
    console.error('Chat API Error:', error);
    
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

