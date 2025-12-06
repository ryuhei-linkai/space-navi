/**
 * Embedding生成サービス
 * OpenAI Embeddings APIを使用してテキストをベクトル化
 */
import OpenAI from 'openai';

// OpenAIクライアントの初期化（遅延初期化）
let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not set');
    }
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openaiClient;
}

/**
 * テキストからEmbeddingベクトルを生成
 * @param text - ベクトル化するテキスト
 * @returns 1536次元のベクトル配列
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  if (!text || text.trim().length === 0) {
    throw new Error('Text cannot be empty');
  }

  try {
    const openai = getOpenAIClient();
    
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small', // 1536次元、高速、低コスト
      input: text.trim(),
      encoding_format: 'float', // 浮動小数点形式
    });

    return response.data[0].embedding;
  } catch (error: any) {
    console.error('Failed to generate embedding:', error);
    throw new Error(`Embedding generation failed: ${error.message}`);
  }
}

/**
 * 複数のテキストを一度にベクトル化（バッチ処理）
 * @param texts - ベクトル化するテキストの配列
 * @returns ベクトル配列の配列
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  // 空文字列を除外
  const validTexts = texts.filter(t => t && t.trim().length > 0);
  
  if (validTexts.length === 0) {
    throw new Error('No valid texts to embed');
  }

  try {
    const openai = getOpenAIClient();
    
    // OpenAI APIは最大2048個のテキストを一度に処理可能
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: validTexts.map(t => t.trim()),
      encoding_format: 'float',
    });

    return response.data.map(item => item.embedding);
  } catch (error: any) {
    console.error('Failed to generate embeddings:', error);
    throw new Error(`Batch embedding generation failed: ${error.message}`);
  }
}

/**
 * ユースケース用のテキストを生成
 * タイトル、説明、ゴールなどを結合
 */
export function buildUseCaseText(useCase: {
  title: string;
  shortDescription?: string | null;
  goal?: string | null;
  scenarioText?: string | null;
}): string {
  const parts = [
    useCase.title,
    useCase.shortDescription,
    useCase.goal,
    useCase.scenarioText,
  ].filter(Boolean);
  
  return parts.join(' ').trim();
}

/**
 * AIアセット用のテキストを生成
 * 名前、説明などを結合
 */
export function buildAiAssetText(asset: {
  name: string;
  shortDescription?: string | null;
  fullDescription?: string | null;
}): string {
  const parts = [
    asset.name,
    asset.shortDescription,
    asset.fullDescription,
  ].filter(Boolean);
  
  return parts.join(' ').trim();
}

/**
 * 記事用のテキストを生成
 * タイトル、要約、AI要約などを結合
 */
export function buildArticleText(article: {
  title: string;
  summary?: string | null;
  aiSummary?: string | null;
}): string {
  const parts = [
    article.title,
    article.summary,
    article.aiSummary,
  ].filter(Boolean);
  
  return parts.join(' ').trim();
}

