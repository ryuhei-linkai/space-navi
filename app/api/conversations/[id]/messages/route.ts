import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { conversations, messages } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { eq, and } from 'drizzle-orm';
import { executeChat } from '@/lib/agents/chat-agent';

// メッセージを追加してAI応答を取得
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
    const { content } = await request.json();

    // 会話の存在確認
    const [conversation] = await db
      .select()
      .from(conversations)
      .where(
        and(
          eq(conversations.id, conversationId),
          eq(conversations.userId, user.id)
        )
      )
      .limit(1);

    if (!conversation) {
      return NextResponse.json(
        { error: '会話が見つかりません' },
        { status: 404 }
      );
    }

    // ユーザーメッセージを保存
    const [userMessage] = await db
      .insert(messages)
      .values({
        conversationId,
        role: 'user',
        content,
        createdAt: new Date(),
      })
      .returning();

    // 過去のメッセージを取得
    const previousMessages = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);

    // 会話履歴を文字列に変換してプロンプト化
    const conversationPrompt = previousMessages
      .map((msg) => `${msg.role}: ${msg.content}`)
      .join('\n\n');

    // チャットエージェントで応答を生成
    const result = await executeChat(conversationPrompt);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || '応答の生成に失敗しました' },
        { status: 500 }
      );
    }

    const assistantContent = result.output;

    // AI応答を保存
    const [assistantMessage] = await db
      .insert(messages)
      .values({
        conversationId,
        role: 'assistant',
        content: assistantContent,
        createdAt: new Date(),
      })
      .returning();

    // 会話のタイトルを最初のメッセージから生成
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
      // 更新日時のみ更新
      await db
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(eq(conversations.id, conversationId));
    }

    return NextResponse.json({
      userMessage,
      assistantMessage,
    });
  } catch (error: any) {
    console.error('Create message error:', error);
    
    if (error?.status === 401) {
      return NextResponse.json(
        { error: 'OpenAI APIキーが無効です。環境変数を確認してください。' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

