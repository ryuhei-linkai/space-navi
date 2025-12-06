import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import { anthropic } from '@ai-sdk/anthropic';

// テスト: 各プロバイダーのモデル指定方法を確認
console.log('OpenAI model:', openai('gpt-4o-mini'));
console.log('Google model:', google('gemini-2.5-pro'));
console.log('Anthropic model:', anthropic('claude-3-5-haiku-20241022'));
