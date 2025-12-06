/**
 * NotebookLM風の個別エージェント実装
 * File Search APIを使用してファイルから様々な形式のアウトプットを生成
 */

const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
if (!apiKey) {
  throw new Error('GOOGLE_GENERATIVE_AI_API_KEY is not set');
}

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp';

export interface AgentOptions {
  fileSearchStoreName: string; // File Search Store名
  language?: 'ja' | 'en';
  detailLevel?: 'brief' | 'detailed' | 'comprehensive';
}

/**
 * File Search APIを使用してコンテンツを生成
 */
async function generateWithFileSearch(
  prompt: string,
  storeName: string
): Promise<string> {
  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 4096,
    },
    tools: [
      {
        fileSearch: {
          fileSearchStoreNames: [storeName],
        },
      },
    ],
  };

  const response = await fetch(
    `${BASE_URL}/models/${MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`API request failed: ${error}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

/**
 * スライド生成エージェント
 */
export async function generateSlide(
  topic: string,
  options: AgentOptions
): Promise<{ success: boolean; output: string; error?: string }> {
  try {
    const { fileSearchStoreName, language = 'ja', detailLevel = 'detailed' } = options;

    const prompt = `アップロードされたファイルを基に、「${topic}」についてのプレゼンテーションスライドの内容を作成してください。

要件：
- 言語: ${language === 'ja' ? '日本語' : '英語'}
- 詳細レベル: ${detailLevel === 'brief' ? '簡潔' : detailLevel === 'detailed' ? '詳細' : '包括的'}
- スライド枚数: 10-15枚程度
- 各スライドには以下を含める：
  * タイトル
  * 箇条書きの要点（3-5項目）
  * 必要に応じて図表の説明

フォーマット：
各スライドを「---」で区切り、以下の形式で出力してください：

---
スライド 1: [タイトル]
- [要点1]
- [要点2]
- [要点3]

[補足説明や図表の説明]
---`;

    const text = await generateWithFileSearch(prompt, fileSearchStoreName);

    return {
      success: true,
      output: text,
    };
  } catch (error: any) {
    console.error('Failed to generate slide:', error);
    return {
      success: false,
      output: '',
      error: error.message || 'スライド生成に失敗しました',
    };
  }
}

/**
 * インフォグラフィック生成エージェント
 */
export async function generateInfographic(
  topic: string,
  options: AgentOptions
): Promise<{ success: boolean; output: string; error?: string }> {
  try {
    const { fileSearchStoreName, language = 'ja' } = options;

    const prompt = `アップロードされたファイルを基に、「${topic}」についてのインフォグラフィックの内容を設計してください。

要件：
- 言語: ${language === 'ja' ? '日本語' : '英語'}
- データの視覚化に適した形式で提示
- 数値データ、統計、関係性を明確に

以下の形式で出力してください：
1. タイトル
2. キーメッセージ（1-2行）
3. セクションごとの情報：
   - セクション名
   - データポイント（数値、パーセンテージなど）
   - 視覚化の提案（グラフの種類、レイアウトなど）
4. 出典情報`;

    const text = await generateWithFileSearch(prompt, fileSearchStoreName);

    return {
      success: true,
      output: text,
    };
  } catch (error: any) {
    console.error('Failed to generate infographic:', error);
    return {
      success: false,
      output: '',
      error: error.message || 'インフォグラフィック生成に失敗しました',
    };
  }
}

/**
 * クイズ生成エージェント
 */
export async function generateQuiz(
  topic: string,
  options: AgentOptions
): Promise<{ success: boolean; output: string; error?: string }> {
  try {
    const { fileSearchStoreName, language = 'ja', detailLevel = 'detailed' } = options;

    const questionCount = detailLevel === 'brief' ? 5 : detailLevel === 'detailed' ? 10 : 15;

    const prompt = `アップロードされたファイルの内容を基に、「${topic}」に関する学習用クイズを${questionCount}問作成してください。

要件：
- 言語: ${language === 'ja' ? '日本語' : '英語'}
- 難易度: 基礎から応用まで段階的に
- 形式: 4択問題

各問題の形式：
問題 [番号]: [問題文]
A) [選択肢1]
B) [選択肢2]
C) [選択肢3]
D) [選択肢4]

正解: [A/B/C/D]
解説: [なぜその答えが正しいのか、ファイルのどの部分に基づいているか]

---`;

    const text = await generateWithFileSearch(prompt, fileSearchStoreName);

    return {
      success: true,
      output: text,
    };
  } catch (error: any) {
    console.error('Failed to generate quiz:', error);
    return {
      success: false,
      output: '',
      error: error.message || 'クイズ生成に失敗しました',
    };
  }
}

/**
 * 要約生成エージェント
 */
export async function generateSummary(
  options: AgentOptions
): Promise<{ success: boolean; output: string; error?: string }> {
  try {
    const { fileSearchStoreName, language = 'ja', detailLevel = 'detailed' } = options;

    const lengthGuide =
      detailLevel === 'brief'
        ? '200-300文字'
        : detailLevel === 'detailed'
        ? '500-800文字'
        : '1000-1500文字';

    const prompt = `アップロードされたファイルの内容を要約してください。

要件：
- 言語: ${language === 'ja' ? '日本語' : '英語'}
- 文字数: ${lengthGuide}
- 構成:
  1. 概要（全体の主題）
  2. 主要なポイント（3-5点）
  3. 結論・示唆

重要な技術用語や数値は正確に記載してください。`;

    const text = await generateWithFileSearch(prompt, fileSearchStoreName);

    return {
      success: true,
      output: text,
    };
  } catch (error: any) {
    console.error('Failed to generate summary:', error);
    return {
      success: false,
      output: '',
      error: error.message || '要約生成に失敗しました',
    };
  }
}

/**
 * レポート生成エージェント
 */
export async function generateReport(
  topic: string,
  options: AgentOptions
): Promise<{ success: boolean; output: string; error?: string }> {
  try {
    const { fileSearchStoreName, language = 'ja', detailLevel = 'comprehensive' } = options;

    const prompt = `アップロードされたファイルを基に、「${topic}」についての詳細なレポートを作成してください。

要件：
- 言語: ${language === 'ja' ? '日本語' : '英語'}
- 詳細レベル: ${detailLevel}
- 構成:
  1. エグゼクティブサマリー
  2. 背景・目的
  3. 方法論・アプローチ
  4. 主要な発見事項
  5. 分析・考察
  6. 結論・推奨事項
  7. 参考文献（ファイル内の情報源）

各セクションには適切な見出しをつけ、データや事実に基づいた客観的な記述を心がけてください。`;

    const text = await generateWithFileSearch(prompt, fileSearchStoreName);

    return {
      success: true,
      output: text,
    };
  } catch (error: any) {
    console.error('Failed to generate report:', error);
    return {
      success: false,
      output: '',
      error: error.message || 'レポート生成に失敗しました',
    };
  }
}

