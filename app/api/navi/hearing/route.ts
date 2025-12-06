import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { getHearingScenarioForRole } from '@/lib/agents/hearing-scenario';

/**
 * ヒアリングAPIエンドポイント (役職別条件分岐シナリオ版)
 * AI処理は行わず、固定の質問フローのみを管理
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const body = await request.json();
    const { message, conversationHistory = [], selectedRoleId } = body;

    // ユーザーの現在の回答を履歴に追加
    const currentHistory = [
      ...conversationHistory,
      { role: 'user', content: message },
    ];

    // 現在のステップ数を計算 (ユーザーの発言数 - 1)
    // ※最初の発言は「役職選択」の結果
    const userTurns = currentHistory.filter((m: any) => m.role === 'user').length;
    const currentStepIndex = userTurns - 1; // 0 start

    // 役職に応じたシナリオを取得
    const scenario = getHearingScenarioForRole(selectedRoleId || '');

    console.log('=== Hearing API ===');
    console.log('Selected role ID:', selectedRoleId);
    console.log('Current step index:', currentStepIndex);
    console.log('Scenario length:', scenario.length);
    console.log('===================');

    // シナリオの範囲内であれば、次の質問カードを返す
    if (currentStepIndex < scenario.length) {
      const nextStep = scenario[currentStepIndex];
      
      const toolCall = {
        type: 'show_cards',
        question: nextStep.question,
        description: nextStep.description,
        options: nextStep.options,
      };

      // アシスタントの応答として履歴に追加
      const updatedHistory = [
        ...currentHistory,
        { role: 'assistant', content: nextStep.question },
      ];

      return NextResponse.json({
        isComplete: false,
        toolCalls: [toolCall],
        conversationHistory: updatedHistory,
      });
    }

    // シナリオ終了：収集した情報をそのまま返す（AI処理なし）
    return NextResponse.json({
      isComplete: true,
      context: {
        role: currentHistory[0]?.content || '',
        responses: userTurns > 1 ? currentHistory.filter((m: any) => m.role === 'user').slice(1).map((m: any) => m.content) : [],
        rawHistory: currentHistory,
      },
      conversationHistory: currentHistory,
    });

  } catch (error: any) {
    console.error('Hearing API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}
