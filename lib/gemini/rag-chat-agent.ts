/**
 * Gemini 2.5 Flash + File Search APIを使ったRAGチャットエージェント
 */

const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
if (!apiKey) {
  throw new Error('GOOGLE_GENERATIVE_AI_API_KEY is not set');
}

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp';

export interface ChatMessage {
  role: 'user' | 'model';
  parts: string;
}

export interface RAGChatOptions {
  fileSearchStoreName?: string; // File Search Store名
  temperature?: number;
  maxOutputTokens?: number;
}

/**
 * RAG検索を含む会話実行（非ストリーミング）
 */
export async function executeRAGChat(
  message: string,
  history: ChatMessage[] = [],
  options: RAGChatOptions = {}
): Promise<{ success: boolean; output: string; error?: string }> {
  try {
    const { fileSearchStoreName, temperature = 0.7, maxOutputTokens = 2048 } = options;

    if (!fileSearchStoreName) {
      throw new Error('fileSearchStoreName is required');
    }

    // リクエストボディを構築
    const contents = [
      ...history.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.parts }],
      })),
      {
        role: 'user',
        parts: [{ text: message }],
      },
    ];

    const requestBody = {
      contents,
      generationConfig: {
        temperature,
        maxOutputTokens,
      },
      tools: [
        {
          fileSearch: {
            fileSearchStoreNames: [fileSearchStoreName],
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
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    return {
      success: true,
      output: text,
    };
  } catch (error: any) {
    console.error('Failed to execute RAG chat:', error);
    return {
      success: false,
      output: '',
      error: error.message || 'RAGチャットの実行に失敗しました',
    };
  }
}

/**
 * RAG検索を含む会話実行（ストリーミング）
 * 注: REST APIではストリーミングは非対応のため、通常のexecuteRAGChatを使用
 */
export async function executeRAGChatStream(
  message: string,
  history: ChatMessage[] = [],
  options: RAGChatOptions = {}
) {
  // File Search APIのREST版はストリーミング非対応のため、
  // 通常のexecuteRAGChatを使用し、結果を疑似ストリーム形式で返す
  const result = await executeRAGChat(message, history, options);
  
  if (!result.success) {
    throw new Error(result.error || 'RAGチャット実行失敗');
  }

  // 疑似ストリーム: 一度に全テキストを返す
  async function* generateStream() {
    yield { text: () => result.output };
  }

  return {
    stream: generateStream(),
    response: Promise.resolve({ text: () => result.output }),
  };
}

/**
 * システムプロンプトを含むRAGチャット（宇宙業界特化）
 */
export async function executeSpaceRAGChat(
  message: string,
  history: ChatMessage[] = [],
  options: RAGChatOptions = {}
): Promise<{ success: boolean; output: string; error?: string }> {
  const systemMessage = `あなたは宇宙業界専門のAIアシスタントです。
アップロードされた設計図、論文、技術文書などを参照しながら、専門的で正確な回答を提供してください。

回答する際は：
- 技術的な正確性を最優先する
- 参照したファイルの情報源を明示する
- 専門用語を使用する際は必要に応じて説明を加える
- 不確実な情報については明確に示す

以下がユーザーの質問です：
${message}`;

  return executeRAGChat(systemMessage, history, options);
}

