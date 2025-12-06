import { db } from './drizzle';
import { aiAssets, tags, assetTags, assetRelations } from './schema';
import { eq } from 'drizzle-orm';

async function seedToolPlaza() {
  console.log('🌱 Seeding Tool Plaza data...');

  // 既存データをクリア
  console.log('🗑️  Clearing existing data...');
  await db.delete(assetRelations);
  await db.delete(assetTags);
  await db.delete(aiAssets);
  await db.delete(tags);
  console.log('✅ Existing data cleared');

  // ============================================
  // 1. Providers（企業）
  // ============================================
  const providers = [
    {
      assetType: 'provider',
      name: 'OpenAI',
      slug: 'openai',
      shortDescription: 'ChatGPTやGPTシリーズを開発するAI研究企業',
      fullDescription: 'OpenAIは、人工知能の安全な開発と普及を目指す研究機関です。ChatGPT、GPT-5シリーズ、DALL-E、Soraなど、業界をリードするAIモデルを開発しています。',
      iconUrl: 'https://cdn.oaistatic.com/_next/static/media/apple-touch-icon.82af6fe1.png',
      officialUrl: 'https://openai.com',
      documentationUrl: 'https://platform.openai.com/docs',
      typeSpecificData: { country: 'USA' },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-20'),
      isActive: true,
    },
    {
      assetType: 'provider',
      name: 'Google',
      slug: 'google',
      shortDescription: 'Geminiシリーズを開発する世界最大級のテクノロジー企業',
      fullDescription: 'Googleは検索エンジンからAI技術まで幅広く展開するテクノロジー企業です。Gemini 3.0 Proをはじめとする最先端のAIモデルを開発しています。',
      iconUrl: 'https://www.google.com/favicon.ico',
      officialUrl: 'https://ai.google',
      documentationUrl: 'https://ai.google.dev',
      typeSpecificData: { country: 'USA' },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-12-15'),
      isActive: true,
    },
    {
      assetType: 'provider',
      name: 'Anthropic',
      slug: 'anthropic',
      shortDescription: 'Claudeシリーズを開発する安全性重視のAI企業',
      fullDescription: 'AnthropicはAIの安全性と信頼性を重視する研究企業です。Claude 3シリーズで高い評価を得ており、長文処理と倫理的な応答に優れています。',
      iconUrl: 'https://www.anthropic.com/images/icons/apple-touch-icon.png',
      officialUrl: 'https://www.anthropic.com',
      documentationUrl: 'https://docs.anthropic.com',
      typeSpecificData: { country: 'USA' },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-10'),
      isActive: true,
    },
    {
      assetType: 'provider',
      name: 'Meta',
      slug: 'meta',
      shortDescription: 'Llamaシリーズを開発するオープンソースAIのリーダー',
      fullDescription: 'Metaは旧Facebookで、オープンソースAIモデルLlamaシリーズを開発しています。Llama 3.3はコミュニティで広く利用されています。',
      iconUrl: 'https://static.xx.fbcdn.net/rsrc.php/y1/r/4lCu2zih0ca.svg',
      officialUrl: 'https://ai.meta.com',
      documentationUrl: 'https://llama.meta.com/docs',
      typeSpecificData: { country: 'USA' },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-25'),
      isActive: true,
    },
    {
      assetType: 'provider',
      name: 'Microsoft',
      slug: 'microsoft',
      shortDescription: 'Azure AIとCopilotシリーズを展開する大手テクノロジー企業',
      fullDescription: 'MicrosoftはOpenAIと提携し、Azure AIプラットフォームを提供。Microsoft 365 CopilotやDesignerなど、ビジネス向けAIツールを展開しています。',
      iconUrl: 'https://www.microsoft.com/favicon.ico',
      officialUrl: 'https://www.microsoft.com/ai',
      documentationUrl: 'https://learn.microsoft.com/azure/ai-services',
      typeSpecificData: { country: 'USA' },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-12-10'),
      isActive: true,
    },
  ];

  const insertedProviders = await db.insert(aiAssets).values(providers).returning();
  console.log(`✅ Inserted ${insertedProviders.length} providers`);

  const openaiId = insertedProviders.find(p => p.slug === 'openai')!.id;
  const googleId = insertedProviders.find(p => p.slug === 'google')!.id;
  const anthropicId = insertedProviders.find(p => p.slug === 'anthropic')!.id;
  const metaId = insertedProviders.find(p => p.slug === 'meta')!.id;
  const microsoftId = insertedProviders.find(p => p.slug === 'microsoft')!.id;

  // ============================================
  // 2. Models（AIモデル）
  // ============================================
  const models = [
    {
      assetType: 'model',
      name: 'GPT-5',
      slug: 'gpt-5',
      shortDescription: 'OpenAIの最新フラッグシップモデル。マルチモーダル対応で高精度',
      fullDescription: 'GPT-5は2025年にリリースされたOpenAIの最新大規模言語モデルです。テキスト、画像、音声、動画を統合的に処理でき、推論能力が大幅に向上しています。',
      providerId: openaiId,
      iconUrl: 'https://cdn.oaistatic.com/_next/static/media/apple-touch-icon.82af6fe1.png',
      officialUrl: 'https://openai.com/gpt-5',
      documentationUrl: 'https://platform.openai.com/docs/models/gpt-5',
      typeSpecificData: {
        contextWindow: 1000000,
        modalities: ['text', 'image', 'audio', 'video'],
        isApiOnly: false,
        modelStatus: 'GA',
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-20'),
      isActive: true,
    },
    {
      assetType: 'model',
      name: 'GPT-5.1',
      slug: 'gpt-5-1',
      shortDescription: 'GPT-5の改良版。処理速度と精度がさらに向上',
      fullDescription: 'GPT-5.1はGPT-5のマイナーアップデート版で、推論速度が30%向上し、日本語を含む多言語性能が改善されています。',
      providerId: openaiId,
      iconUrl: 'https://cdn.oaistatic.com/_next/static/media/apple-touch-icon.82af6fe1.png',
      officialUrl: 'https://openai.com/gpt-5',
      documentationUrl: 'https://platform.openai.com/docs/models/gpt-5-1',
      typeSpecificData: {
        contextWindow: 1000000,
        modalities: ['text', 'image', 'audio', 'video'],
        isApiOnly: false,
        modelStatus: 'GA',
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-12-15'),
      isActive: true,
    },
    {
      assetType: 'model',
      name: 'Gemini 3.0 Pro',
      slug: 'gemini-3-0-pro',
      shortDescription: 'Googleの最新フラッグシップモデル。超長文コンテキストに対応',
      fullDescription: 'Gemini 3.0 Proは2025年12月にリリースされたGoogleの最新AIモデルです。200万トークンの超長文コンテキストに対応し、マルチモーダル性能が大幅に向上しています。',
      providerId: googleId,
      iconUrl: 'https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg',
      officialUrl: 'https://deepmind.google/technologies/gemini',
      documentationUrl: 'https://ai.google.dev/gemini-api/docs',
      typeSpecificData: {
        contextWindow: 2000000,
        modalities: ['text', 'image', 'audio', 'video'],
        isApiOnly: false,
        modelStatus: 'GA',
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-12-15'),
      isActive: true,
    },
    {
      assetType: 'model',
      name: 'Gemini 2.0 Flash',
      slug: 'gemini-2-0-flash',
      shortDescription: '高速軽量版Gemini。リアルタイム処理に最適',
      fullDescription: 'Gemini 2.0 Flashは高速応答を重視した軽量版モデルです。レイテンシが低く、チャットボットやリアルタイムアプリケーションに最適です。',
      providerId: googleId,
      iconUrl: 'https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg',
      officialUrl: 'https://deepmind.google/technologies/gemini',
      documentationUrl: 'https://ai.google.dev/gemini-api/docs',
      typeSpecificData: {
        contextWindow: 1000000,
        modalities: ['text', 'image'],
        isApiOnly: false,
        modelStatus: 'GA',
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-28'),
      isActive: true,
    },
    {
      assetType: 'model',
      name: 'Claude 3.7 Sonnet',
      slug: 'claude-3-7-sonnet',
      shortDescription: 'Anthropicの最新バランス型モデル。長文処理に強み',
      fullDescription: 'Claude 3.7 Sonnetは品質と速度のバランスに優れたモデルです。20万トークンのコンテキストウィンドウで、長文ドキュメント処理に最適です。',
      providerId: anthropicId,
      iconUrl: 'https://www.anthropic.com/images/icons/apple-touch-icon.png',
      officialUrl: 'https://www.anthropic.com/claude',
      documentationUrl: 'https://docs.anthropic.com/claude/docs',
      typeSpecificData: {
        contextWindow: 200000,
        modalities: ['text', 'image'],
        isApiOnly: false,
        modelStatus: 'GA',
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-10'),
      isActive: true,
    },
    {
      assetType: 'model',
      name: 'Llama 3.3 70B',
      slug: 'llama-3-3-70b',
      shortDescription: 'Metaの最新オープンソースモデル。無料で高性能',
      fullDescription: 'Llama 3.3 70Bは数学や推論タスクに優れたオープンソースモデルです。前世代の405Bモデルと同等の性能を70Bパラメータで実現しています。',
      providerId: metaId,
      iconUrl: 'https://llama.meta.com/favicon.ico',
      officialUrl: 'https://llama.meta.com',
      documentationUrl: 'https://llama.meta.com/docs',
      typeSpecificData: {
        contextWindow: 128000,
        modalities: ['text'],
        isApiOnly: true,
        modelStatus: 'GA',
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-25'),
      isActive: true,
    },
    {
      assetType: 'model',
      name: 'Sora 2',
      slug: 'sora-2',
      shortDescription: 'OpenAIの動画生成AI。テキストから高品質な動画を生成',
      fullDescription: 'Sora 2は最大5分の高品質動画を生成できるAIモデルです。同期音声や効果音の追加にも対応し、商用利用が可能になりました。',
      providerId: openaiId,
      iconUrl: 'https://cdn.oaistatic.com/_next/static/media/apple-touch-icon.82af6fe1.png',
      officialUrl: 'https://openai.com/sora',
      documentationUrl: 'https://platform.openai.com/docs/models/sora',
      typeSpecificData: {
        contextWindow: 0,
        modalities: ['text', 'video', 'audio'],
        isApiOnly: false,
        modelStatus: 'GA',
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-12-10'),
      isActive: true,
    },
  ];

  const insertedModels = await db.insert(aiAssets).values(models).returning();
  console.log(`✅ Inserted ${insertedModels.length} models`);

  // ============================================
  // 3. Services（サービス・プラットフォーム）
  // ============================================
  const services = [
    {
      assetType: 'service',
      name: 'ChatGPT',
      slug: 'chatgpt',
      shortDescription: 'OpenAIの対話型AIサービス。最も人気のあるAIチャット',
      fullDescription: 'ChatGPTはOpenAIが提供する対話型AIサービスです。GPT-5を搭載し、無料版からPlusプラン、Enterpriseまで幅広いプランを提供しています。',
      providerId: openaiId,
      iconUrl: 'https://cdn.oaistatic.com/_next/static/media/apple-touch-icon.82af6fe1.png',
      officialUrl: 'https://chat.openai.com',
      documentationUrl: 'https://help.openai.com',
      typeSpecificData: {
        requiresLogin: true,
        hasApi: true,
        supportedRegions: ['global'],
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-20'),
      isActive: true,
    },
    {
      assetType: 'service',
      name: 'Gemini Chat',
      slug: 'gemini-chat',
      shortDescription: 'Googleの対話型AIサービス。Gemini 3.0 Proを搭載',
      fullDescription: 'Gemini ChatはGoogleの対話型AIサービスです。無料で利用でき、Googleアカウントとの連携でGmail、ドライブなどとシームレスに統合できます。',
      providerId: googleId,
      iconUrl: 'https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg',
      officialUrl: 'https://gemini.google.com',
      documentationUrl: 'https://support.google.com/gemini',
      typeSpecificData: {
        requiresLogin: true,
        hasApi: true,
        supportedRegions: ['global'],
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-12-15'),
      isActive: true,
    },
    {
      assetType: 'service',
      name: 'Claude.ai',
      slug: 'claude-ai',
      shortDescription: 'Anthropicの対話型AIサービス。安全性と倫理性に優れる',
      fullDescription: 'Claude.aiはAnthropicの対話型AIサービスです。長文処理に優れ、ビジネス文書の分析や要約に最適です。',
      providerId: anthropicId,
      iconUrl: 'https://www.anthropic.com/images/icons/apple-touch-icon.png',
      officialUrl: 'https://claude.ai',
      documentationUrl: 'https://support.anthropic.com',
      typeSpecificData: {
        requiresLogin: true,
        hasApi: true,
        supportedRegions: ['USA', 'Europe', 'Japan'],
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-10'),
      isActive: true,
    },
    {
      assetType: 'service',
      name: 'Google AI Studio',
      slug: 'google-ai-studio',
      shortDescription: 'Googleのプロンプト開発環境。Gemini APIを手軽にテスト',
      fullDescription: 'Google AI Studioは開発者向けのプロンプト開発環境です。Geminiモデルを無料でテストでき、プロンプトのチューニングが簡単にできます。',
      providerId: googleId,
      iconUrl: 'https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg',
      officialUrl: 'https://aistudio.google.com',
      documentationUrl: 'https://ai.google.dev/tutorials/ai-studio',
      typeSpecificData: {
        requiresLogin: true,
        hasApi: true,
        supportedRegions: ['global'],
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-12-05'),
      isActive: true,
    },
  ];

  const insertedServices = await db.insert(aiAssets).values(services).returning();
  console.log(`✅ Inserted ${insertedServices.length} services`);

  // ============================================
  // 4. Tools（アプリケーション・ツール）
  // ============================================
  const tools = [
    {
      assetType: 'tool',
      name: 'Cursor',
      slug: 'cursor',
      shortDescription: 'AIペアプログラミング統合開発環境。コード生成に特化',
      fullDescription: 'CursorはAIを統合したVSCodeベースの開発環境です。コード補完、バグ修正、リファクタリングをAIがサポートし、開発速度が大幅に向上します。',
      providerId: null,
      iconUrl: 'https://cursor.sh/brand/icon.svg',
      officialUrl: 'https://cursor.sh',
      documentationUrl: 'https://docs.cursor.sh',
      typeSpecificData: {
        platforms: ['desktop', 'windows', 'mac', 'linux'],
        hasFreePlan: true,
        supportsJapanese: true,
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-12-01'),
      isActive: true,
    },
    {
      assetType: 'tool',
      name: 'Perplexity AI',
      slug: 'perplexity-ai',
      shortDescription: 'AI対話型検索エンジン。情報源を明示しながら回答',
      fullDescription: 'Perplexity AIは検索とAIを融合した対話型検索エンジンです。最新情報にアクセスしながら、ソースを明示した信頼性の高い回答を提供します。',
      providerId: null,
      iconUrl: 'https://www.perplexity.ai/favicon.svg',
      officialUrl: 'https://www.perplexity.ai',
      documentationUrl: 'https://docs.perplexity.ai',
      typeSpecificData: {
        platforms: ['web', 'mobile', 'ios', 'android'],
        hasFreePlan: true,
        supportsJapanese: true,
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-25'),
      isActive: true,
    },
    {
      assetType: 'tool',
      name: 'Notion AI',
      slug: 'notion-ai',
      shortDescription: 'Notionに統合されたAIアシスタント。文書作成を支援',
      fullDescription: 'Notion AIはNotionに統合されたAI機能です。議事録の要約、文章の改善、翻訳、アイデア出しなど、ドキュメント作成を全面的にサポートします。',
      providerId: null,
      iconUrl: 'https://www.notion.so/images/favicon.ico',
      officialUrl: 'https://www.notion.so/product/ai',
      documentationUrl: 'https://www.notion.so/help/guides/what-is-notion-ai',
      typeSpecificData: {
        platforms: ['web', 'desktop', 'mobile'],
        hasFreePlan: false,
        supportsJapanese: true,
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-15'),
      isActive: true,
    },
    {
      assetType: 'tool',
      name: 'Microsoft 365 Copilot',
      slug: 'microsoft-365-copilot',
      shortDescription: 'Office製品に統合されたAI。業務効率化の決定版',
      fullDescription: 'Microsoft 365 CopilotはWord、Excel、PowerPoint、Outlook、Teamsに統合されたAIアシスタントです。データ分析、文書作成、プレゼン資料生成などを自動化します。',
      providerId: microsoftId,
      iconUrl: 'https://www.microsoft.com/favicon.ico',
      officialUrl: 'https://www.microsoft.com/microsoft-365/copilot',
      documentationUrl: 'https://learn.microsoft.com/copilot',
      typeSpecificData: {
        platforms: ['web', 'desktop', 'mobile'],
        hasFreePlan: false,
        supportsJapanese: true,
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-12-10'),
      isActive: true,
    },
    {
      assetType: 'tool',
      name: 'Runway',
      slug: 'runway',
      shortDescription: '動画生成・編集AIツール。Gen-4エンジン搭載',
      fullDescription: 'Runwayはテキストや画像から動画を生成できるAIツールです。Gen-4エンジンで高品質な動画生成が可能で、映像クリエイターに人気です。',
      providerId: null,
      iconUrl: 'https://runwayml.com/favicon.ico',
      officialUrl: 'https://runwayml.com',
      documentationUrl: 'https://help.runwayml.com',
      typeSpecificData: {
        platforms: ['web'],
        hasFreePlan: true,
        supportsJapanese: false,
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-20'),
      isActive: true,
    },
    {
      assetType: 'tool',
      name: 'Suno AI',
      slug: 'suno-ai',
      shortDescription: 'AI音楽生成サービス。歌詞から楽曲を自動生成',
      fullDescription: 'Suno AIはテキストから音楽を生成できるAIサービスです。歌詞を入力するとボーカル入りの楽曲を生成でき、商用利用も可能です。',
      providerId: null,
      iconUrl: 'https://suno.ai/favicon.ico',
      officialUrl: 'https://suno.ai',
      documentationUrl: 'https://help.suno.ai',
      typeSpecificData: {
        platforms: ['web'],
        hasFreePlan: true,
        supportsJapanese: true,
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-28'),
      isActive: true,
    },
    {
      assetType: 'tool',
      name: 'Notta',
      slug: 'notta',
      shortDescription: 'AI文字起こし・議事録作成ツール。多言語対応',
      fullDescription: 'Nottaは会議の音声を自動で文字起こしし、議事録を作成するAIツールです。リアルタイム文字起こしや多言語翻訳に対応し、ビジネス利用に最適です。',
      providerId: null,
      iconUrl: 'https://www.notta.ai/favicon.ico',
      officialUrl: 'https://www.notta.ai',
      documentationUrl: 'https://help.notta.ai',
      typeSpecificData: {
        platforms: ['web', 'mobile', 'extension'],
        hasFreePlan: true,
        supportsJapanese: true,
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-15'),
      isActive: true,
    },
    {
      assetType: 'tool',
      name: 'Microsoft Designer',
      slug: 'microsoft-designer',
      shortDescription: 'AI画像生成・編集ツール。DALL-E 3搭載',
      fullDescription: 'Microsoft DesignerはAIによる画像生成と編集を統合したデザインツールです。DALL-E 3を搭載し、SNS投稿やプレゼン資料用の画像を簡単に作成できます。',
      providerId: microsoftId,
      iconUrl: 'https://designer.microsoft.com/favicon.ico',
      officialUrl: 'https://designer.microsoft.com',
      documentationUrl: 'https://support.microsoft.com/designer',
      typeSpecificData: {
        platforms: ['web', 'mobile'],
        hasFreePlan: true,
        supportsJapanese: true,
      },
      recordUpdatedAt: new Date('2025-12-01'),
      sourceLastCheckedAt: new Date('2025-12-01'),
      officialLastUpdateDate: new Date('2025-11-30'),
      isActive: true,
    },
  ];

  const insertedTools = await db.insert(aiAssets).values(tools).returning();
  console.log(`✅ Inserted ${insertedTools.length} tools`);

  // ============================================
  // 5. Tags（タグ）
  // ============================================
  const tagsData = [
    // 用途カテゴリ（use_case）
    { name: '営業支援', slug: 'sales-support', tagType: 'use_case', color: '#3B82F6' },
    { name: '資料作成', slug: 'document-creation', tagType: 'use_case', color: '#8B5CF6' },
    { name: 'コーディング', slug: 'coding', tagType: 'use_case', color: '#10B981' },
    { name: '議事録', slug: 'meeting-minutes', tagType: 'use_case', color: '#F59E0B' },
    { name: '画像生成', slug: 'image-generation', tagType: 'use_case', color: '#EC4899' },
    { name: '動画生成', slug: 'video-generation', tagType: 'use_case', color: '#EF4444' },
    { name: '音楽生成', slug: 'music-generation', tagType: 'use_case', color: '#8B5CF6' },
    { name: 'データ分析', slug: 'data-analysis', tagType: 'use_case', color: '#06B6D4' },
    { name: '検索', slug: 'search', tagType: 'use_case', color: '#6366F1' },
    
    // 職種（role）
    { name: '営業', slug: 'sales', tagType: 'role', color: '#3B82F6' },
    { name: 'エンジニア', slug: 'engineer', tagType: 'role', color: '#10B981' },
    { name: 'デザイナー', slug: 'designer', tagType: 'role', color: '#EC4899' },
    { name: 'マーケター', slug: 'marketer', tagType: 'role', color: '#F59E0B' },
    { name: '経営者', slug: 'executive', tagType: 'role', color: '#8B5CF6' },
    { name: '人事', slug: 'hr', tagType: 'role', color: '#06B6D4' },
    { name: 'CS', slug: 'customer-success', tagType: 'role', color: '#14B8A6' },
    
    // 技術/機能（tech）
    { name: 'マルチモーダル', slug: 'multimodal', tagType: 'tech', color: '#8B5CF6' },
    { name: '長文処理', slug: 'long-context', tagType: 'tech', color: '#06B6D4' },
    { name: 'リアルタイム', slug: 'realtime', tagType: 'tech', color: '#EF4444' },
    { name: 'API対応', slug: 'api-available', tagType: 'tech', color: '#10B981' },
    { name: 'ブラウザ拡張', slug: 'browser-extension', tagType: 'tech', color: '#F59E0B' },
    { name: 'モバイル対応', slug: 'mobile-support', tagType: 'tech', color: '#EC4899' },
    
    // ベンダー（vendor）
    { name: 'OpenAI', slug: 'vendor-openai', tagType: 'vendor', color: '#10B981' },
    { name: 'Google', slug: 'vendor-google', tagType: 'vendor', color: '#3B82F6' },
    { name: 'Anthropic', slug: 'vendor-anthropic', tagType: 'vendor', color: '#8B5CF6' },
    { name: 'Microsoft', slug: 'vendor-microsoft', tagType: 'vendor', color: '#06B6D4' },
    { name: 'Meta', slug: 'vendor-meta', tagType: 'vendor', color: '#0EA5E9' },
    { name: 'OSS', slug: 'vendor-oss', tagType: 'vendor', color: '#10B981' },
    
    // 料金（pricing）
    { name: '無料プランあり', slug: 'free-plan', tagType: 'pricing', color: '#10B981' },
    { name: '個人向け', slug: 'personal', tagType: 'pricing', color: '#3B82F6' },
    { name: '企業向け', slug: 'enterprise', tagType: 'pricing', color: '#8B5CF6' },
  ];

  const insertedTags = await db.insert(tags).values(tagsData).returning();
  console.log(`✅ Inserted ${insertedTags.length} tags`);

  // ============================================
  // 6. Asset × Tag の紐付け
  // ============================================
  const tagMap = Object.fromEntries(insertedTags.map(t => [t.slug, t.id]));
  
  // ヘルパー関数：安全にタグを取得
  const getTagId = (slug: string): number | null => {
    const id = tagMap[slug];
    if (!id) {
      console.warn(`⚠️  Tag not found: ${slug}`);
      return null;
    }
    return id;
  };

  // ヘルパー関数：安全にアセットタグを作成
  const createAssetTags = (assetId: number, tagSlugs: string[]) => {
    return tagSlugs
      .map(slug => {
        const tagId = getTagId(slug);
        return tagId ? { assetId, tagId } : null;
      })
      .filter((item): item is { assetId: number; tagId: number } => item !== null);
  };
  
  // GPT-5のタグ付け
  const gpt5 = insertedModels.find(m => m.slug === 'gpt-5')!;
  const gpt5Tags = createAssetTags(gpt5.id, [
    'coding',
    'document-creation',
    'data-analysis',
    'multimodal',
    'api-available',
    'vendor-openai',
  ]);
  if (gpt5Tags.length > 0) {
    await db.insert(assetTags).values(gpt5Tags);
  }

  // Gemini 3.0 Proのタグ付け
  const gemini30 = insertedModels.find(m => m.slug === 'gemini-3-0-pro')!;
  const gemini30Tags = createAssetTags(gemini30.id, [
    'coding',
    'document-creation',
    'data-analysis',
    'multimodal',
    'long-context',
    'api-available',
    'vendor-google',
    'free-plan',
  ]);
  if (gemini30Tags.length > 0) {
    await db.insert(assetTags).values(gemini30Tags);
  }

  // Claude 3.7のタグ付け
  const claude37 = insertedModels.find(m => m.slug === 'claude-3-7-sonnet')!;
  const claude37Tags = createAssetTags(claude37.id, [
    'document-creation',
    'data-analysis',
    'long-context',
    'api-available',
    'vendor-anthropic',
  ]);
  if (claude37Tags.length > 0) {
    await db.insert(assetTags).values(claude37Tags);
  }

  // Cursorのタグ付け
  const cursor = insertedTools.find(t => t.slug === 'cursor')!;
  const cursorTags = createAssetTags(cursor.id, [
    'coding',
    'engineer',
    'free-plan',
  ]);
  if (cursorTags.length > 0) {
    await db.insert(assetTags).values(cursorTags);
  }

  // Perplexityのタグ付け
  const perplexity = insertedTools.find(t => t.slug === 'perplexity-ai')!;
  const perplexityTags = createAssetTags(perplexity.id, [
    'search',
    'realtime',
    'free-plan',
  ]);
  if (perplexityTags.length > 0) {
    await db.insert(assetTags).values(perplexityTags);
  }

  // Sora 2のタグ付け
  const sora2 = insertedModels.find(m => m.slug === 'sora-2')!;
  const sora2Tags = createAssetTags(sora2.id, [
    'video-generation',
    'designer',
    'marketer',
    'vendor-openai',
  ]);
  if (sora2Tags.length > 0) {
    await db.insert(assetTags).values(sora2Tags);
  }

  // Runwayのタグ付け
  const runway = insertedTools.find(t => t.slug === 'runway')!;
  const runwayTags = createAssetTags(runway.id, [
    'video-generation',
    'designer',
    'free-plan',
  ]);
  if (runwayTags.length > 0) {
    await db.insert(assetTags).values(runwayTags);
  }

  // Suno AIのタグ付け
  const suno = insertedTools.find(t => t.slug === 'suno-ai')!;
  const sunoTags = createAssetTags(suno.id, [
    'music-generation',
    'designer',
    'free-plan',
  ]);
  if (sunoTags.length > 0) {
    await db.insert(assetTags).values(sunoTags);
  }

  // Nottaのタグ付け
  const notta = insertedTools.find(t => t.slug === 'notta')!;
  const nottaTags = createAssetTags(notta.id, [
    'meeting-minutes',
    'sales',
    'customer-success',
    'free-plan',
  ]);
  if (nottaTags.length > 0) {
    await db.insert(assetTags).values(nottaTags);
  }

  // Microsoft 365 Copilotのタグ付け
  const m365copilot = insertedTools.find(t => t.slug === 'microsoft-365-copilot')!;
  const m365copilotTags = createAssetTags(m365copilot.id, [
    'document-creation',
    'data-analysis',
    'meeting-minutes',
    'sales',
    'vendor-microsoft',
    'enterprise',
  ]);
  if (m365copilotTags.length > 0) {
    await db.insert(assetTags).values(m365copilotTags);
  }

  console.log('✅ Asset-Tag relationships created');

  // ============================================
  // 7. Asset Relations（アセット間のリレーション）
  // ============================================
  const allModels = insertedModels;
  const allServices = insertedServices;
  const allTools = insertedTools;

  // Gemini Chat（Service）の関連付け
  const geminiChatService = allServices.find(s => s.slug === 'gemini-chat')!;
  await db.insert(assetRelations).values([
    { assetId: geminiChatService.id, relatedAssetId: googleId }, // Provider: Google
    { assetId: geminiChatService.id, relatedAssetId: gemini30.id }, // Model: Gemini 3.0 Pro
    { assetId: geminiChatService.id, relatedAssetId: insertedModels.find(m => m.slug === 'gemini-2-0-flash')!.id }, // Model: Gemini 2.0 Flash
  ]);

  // ChatGPT（Service）の関連付け
  const chatgptService = allServices.find(s => s.slug === 'chatgpt')!;
  await db.insert(assetRelations).values([
    { assetId: chatgptService.id, relatedAssetId: openaiId }, // Provider: OpenAI
    { assetId: chatgptService.id, relatedAssetId: gpt5.id }, // Model: GPT-5
    { assetId: chatgptService.id, relatedAssetId: insertedModels.find(m => m.slug === 'gpt-5-1')!.id }, // Model: GPT-5.1
  ]);

  // Claude.ai（Service）の関連付け
  const claudeService = allServices.find(s => s.slug === 'claude-ai')!;
  await db.insert(assetRelations).values([
    { assetId: claudeService.id, relatedAssetId: anthropicId }, // Provider: Anthropic
    { assetId: claudeService.id, relatedAssetId: claude37.id }, // Model: Claude 3.7 Sonnet
  ]);

  // Google AI Studio（Service）の関連付け
  const aiStudioService = allServices.find(s => s.slug === 'google-ai-studio')!;
  await db.insert(assetRelations).values([
    { assetId: aiStudioService.id, relatedAssetId: googleId }, // Provider: Google
    { assetId: aiStudioService.id, relatedAssetId: gemini30.id }, // Model: Gemini 3.0 Pro
    { assetId: aiStudioService.id, relatedAssetId: insertedModels.find(m => m.slug === 'gemini-2-0-flash')!.id }, // Model: Gemini 2.0 Flash
  ]);

  // Cursor（Tool）の関連付け
  await db.insert(assetRelations).values([
    { assetId: cursor.id, relatedAssetId: gpt5.id }, // Model: GPT-5
    { assetId: cursor.id, relatedAssetId: claude37.id }, // Model: Claude 3.7
  ]);

  // Microsoft 365 Copilot（Tool）の関連付け
  await db.insert(assetRelations).values([
    { assetId: m365copilot.id, relatedAssetId: microsoftId }, // Provider: Microsoft
    { assetId: m365copilot.id, relatedAssetId: gpt5.id }, // Model: GPT-5
  ]);

  // Notion AI（Tool）の関連付け
  const notionAI = allTools.find(t => t.slug === 'notion-ai')!;
  await db.insert(assetRelations).values([
    { assetId: notionAI.id, relatedAssetId: claude37.id }, // Model: Claude 3.7
  ]);

  console.log('✅ Asset relations created');

  console.log('🎉 Tool Plaza seeding completed!');
}

// 実行
seedToolPlaza()
  .then(() => {
    console.log('✅ Seeding finished successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  });

