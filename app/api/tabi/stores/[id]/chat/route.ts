import { NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { fileStores } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { eq, and } from 'drizzle-orm';
import { executeSpaceRAGChat, executeRAGChatStream } from '@/lib/gemini/rag-chat-agent';

/**
 * POST /api/tabi/stores/[id]/chat
 * RAGチャットメッセージを送信（ストリーミング対応）
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ストアの所有権確認とファイル取得
    const store = await db.query.fileStores.findFirst({
      where: and(
        eq(fileStores.id, parseInt(id)),
        eq(fileStores.userId, user.id)
      ),
      with: {
        files: true,
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    const body = await request.json();
    const { message, history = [], stream = true } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // File Search Store名を確認
    if (!store.geminiFileStoreId) {
      return NextResponse.json(
        { error: 'Gemini File Search Store not configured' },
        { status: 400 }
      );
    }

    if (store.files.length === 0) {
      return NextResponse.json(
        { error: 'No files uploaded to this store yet' },
        { status: 400 }
      );
    }

    // ストリーミングモード
    if (stream) {
      try {
        const { stream: geminiStream, response } = await executeRAGChatStream(
          message,
          history,
          { fileSearchStoreName: store.geminiFileStoreId }
        );

        // ストリーミングレスポンスを作成
        const encoder = new TextEncoder();
        const readableStream = new ReadableStream({
          async start(controller) {
            try {
              for await (const chunk of geminiStream) {
                const text = chunk.text();
                const data = JSON.stringify({ content: text });
                controller.enqueue(encoder.encode(`data: ${data}\n\n`));
              }
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              controller.close();
            } catch (error) {
              console.error('Stream error:', error);
              controller.error(error);
            }
          },
        });

        return new Response(readableStream, {
          headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
          },
        });
      } catch (error: any) {
        console.error('Failed to execute RAG chat stream:', error);
        return NextResponse.json(
          { error: 'Failed to execute RAG chat stream' },
          { status: 500 }
        );
      }
    }

    // 非ストリーミングモード
    const result = await executeSpaceRAGChat(message, history, { 
      fileSearchStoreName: store.geminiFileStoreId 
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to execute RAG chat' },
        { status: 500 }
      );
    }

    return NextResponse.json({ output: result.output });
  } catch (error: any) {
    console.error('Failed to execute RAG chat:', error);
    return NextResponse.json(
      { error: 'Failed to execute RAG chat' },
      { status: 500 }
    );
  }
}

