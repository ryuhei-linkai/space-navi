import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/db/queries';
import { generateAIUsageSuggestions } from '@/lib/agents/usage-generation-agent';

export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    
    if (!user) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    const body = await request.json();
    const { context } = body;

    if (!context) {
      return NextResponse.json(
        { error: 'コンテキストが必要です' },
        { status: 400 }
      );
    }

    const suggestions = await generateAIUsageSuggestions(context);

    return NextResponse.json({ suggestions });
  } catch (error: any) {
    console.error('AI Usage API Error:', error);
    return NextResponse.json(
      { error: error.message || 'エラーが発生しました' },
      { status: 500 }
    );
  }
}

