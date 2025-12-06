import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { conversations, messages } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import { executeChat } from '@/lib/agents/chat-agent';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const conversationId = parseInt(id);

    // 会話の存在確認と権限チェック
    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .limit(1);

    if (!conversation) {
      return NextResponse.json(
        { error: '会話が見つかりません' },
        { status: 404 }
      );
    }

    if (conversation.userId !== user.id) {
      return NextResponse.json(
        { error: '権限がありません' },
        { status: 403 }
      );
    }

    const { content } = await request.json();

    if (!content || typeof content !== 'string') {
      return NextResponse.json(
        { error: 'メッセージが必要です' },
        { status: 400 }
      );
    }

    // 会話履歴を取得
    const conversationMessages = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.createdAt));

    // ユーザーメッセージを保存
    await db.insert(messages).values({
      conversationId,
      role: 'user',
      content: content,
      createdAt: new Date(),
    });

    // 会話履歴を文字列に変換してプロンプト化
    const conversationPrompt = [
      ...conversationMessages.reverse().map((msg) => `${msg.role}: ${msg.content}`),
      `user: ${content}`
    ].join('\n\n');

    // チャットエージェントで応答を生成
    // 注: gpt-5のストリーミングには組織検証が必要な場合があるため、
    //     まず非ストリーミングで実装し、後でストリーミング対応
    const result = await executeChat(conversationPrompt);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || '応答の生成に失敗しました' },
        { status: 500 }
      );
    }

    const fullResponse = result.output;

    // アシスタントの応答を保存
    await db.insert(messages).values({
      conversationId,
      role: 'assistant',
      content: fullResponse,
      createdAt: new Date(),
    });

    // 会話のタイトルを更新
    if (!conversation.title || conversation.title === '新しい会話') {
      const newTitle = content.slice(0, 50) + (content.length > 50 ? '...' : '');
      await db
        .update(conversations)
        .set({ 
          title: newTitle,
          updatedAt: new Date(),
        })
        .where(eq(conversations.id, conversationId));
    } else {
      await db
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(eq(conversations.id, conversationId));
    }

    // 通常のレスポンスとして返す（ストリーミング風にするため、SSEフォーマットで）
    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      start(controller) {
        // 全テキストを一度に送信（将来的にストリーミング対応時に変更）
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: fullResponse })}\n\n`));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: any) {
    console.error('Stream API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

