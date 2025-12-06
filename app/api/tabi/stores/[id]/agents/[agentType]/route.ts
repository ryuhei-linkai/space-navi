import { NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { fileStores, storeAgents } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { eq, and } from 'drizzle-orm';
import {
  generateSlide,
  generateInfographic,
  generateQuiz,
  generateSummary,
  generateReport,
} from '@/lib/gemini/document-agents';

/**
 * POST /api/tabi/stores/[id]/agents/[agentType]
 * 個別エージェントを実行
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; agentType: string }> }
) {
  try {
    const { id, agentType } = await params;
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

    const body = await request.json();
    const { topic, language = 'ja', detailLevel = 'detailed' } = body;

    const options = { fileSearchStoreName: store.geminiFileStoreId, language, detailLevel };

    let result;

    switch (agentType) {
      case 'slide':
        if (!topic) {
          return NextResponse.json(
            { error: 'Topic is required for slide generation' },
            { status: 400 }
          );
        }
        result = await generateSlide(topic, options);
        break;

      case 'infographic':
        if (!topic) {
          return NextResponse.json(
            { error: 'Topic is required for infographic generation' },
            { status: 400 }
          );
        }
        result = await generateInfographic(topic, options);
        break;

      case 'quiz':
        if (!topic) {
          return NextResponse.json(
            { error: 'Topic is required for quiz generation' },
            { status: 400 }
          );
        }
        result = await generateQuiz(topic, options);
        break;

      case 'summary':
        result = await generateSummary(options);
        break;

      case 'report':
        if (!topic) {
          return NextResponse.json(
            { error: 'Topic is required for report generation' },
            { status: 400 }
          );
        }
        result = await generateReport(topic, options);
        break;

      default:
        return NextResponse.json(
          { error: `Unknown agent type: ${agentType}` },
          { status: 400 }
        );
    }

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to execute agent' },
        { status: 500 }
      );
    }

    // エージェント実行統計を更新
    const agentName = {
      slide: 'スライド生成',
      infographic: 'インフォグラフィック生成',
      quiz: 'クイズ生成',
      summary: '要約生成',
      report: 'レポート生成',
    }[agentType] || agentType;

    // 既存のエージェント記録を確認
    const existingAgent = await db.query.storeAgents.findFirst({
      where: and(
        eq(storeAgents.storeId, parseInt(id)),
        eq(storeAgents.agentType, agentType)
      ),
    });

    if (existingAgent) {
      // 実行回数を更新
      await db
        .update(storeAgents)
        .set({
          executionCount: existingAgent.executionCount + 1,
          lastExecutedAt: new Date(),
        })
        .where(eq(storeAgents.id, existingAgent.id));
    } else {
      // 新規エージェント記録を作成
      await db.insert(storeAgents).values({
        storeId: parseInt(id),
        agentType,
        name: agentName,
        description: `${agentName}エージェント`,
        config: { language, detailLevel },
        executionCount: 1,
        lastExecutedAt: new Date(),
        createdAt: new Date(),
      });
    }

    return NextResponse.json({ output: result.output });
  } catch (error: any) {
    console.error('Failed to execute agent:', error);
    return NextResponse.json(
      { error: 'Failed to execute agent' },
      { status: 500 }
    );
  }
}

