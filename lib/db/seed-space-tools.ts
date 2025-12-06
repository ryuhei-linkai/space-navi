import { db } from './drizzle';
import { aiAssets, tags, assetTags, assetRelations } from './schema';
import { eq } from 'drizzle-orm';

async function seedSpaceTools() {
  console.log('🚀 Seeding Space Industry Tools...');

  // 既存データをクリア
  console.log('🗑️  Clearing existing data...');
  await db.delete(assetRelations);
  await db.delete(assetTags);
  await db.delete(aiAssets);
  await db.delete(tags);
  console.log('✅ Existing data cleared');

  // ============================================
  // タグの作成
  // ============================================
  const tagData = [
    // 用途
    { name: '衛星設計', slug: 'satellite-design', tagType: 'use_case', color: '#3B82F6' },
    { name: 'ミッション計画', slug: 'mission-planning', tagType: 'use_case', color: '#3B82F6' },
    { name: '軌道計算', slug: 'orbit-calculation', tagType: 'use_case', color: '#3B82F6' },
    { name: 'データ分析', slug: 'data-analysis', tagType: 'use_case', color: '#3B82F6' },
    { name: 'プロジェクト管理', slug: 'project-management', tagType: 'use_case', color: '#3B82F6' },
    { name: 'シミュレーション', slug: 'simulation', tagType: 'use_case', color: '#3B82F6' },
    
    // 職種
    { name: '衛星設計エンジニア', slug: 'satellite-engineer', tagType: 'role', color: '#8B5CF6' },
    { name: 'システムエンジニア', slug: 'systems-engineer', tagType: 'role', color: '#8B5CF6' },
    { name: 'プロジェクトマネージャー', slug: 'project-manager', tagType: 'role', color: '#8B5CF6' },
    { name: '研究者', slug: 'researcher', tagType: 'role', color: '#8B5CF6' },
    { name: 'オペレーター', slug: 'operator', tagType: 'role', color: '#8B5CF6' },
    
    // 技術
    { name: 'CAD', slug: 'cad', tagType: 'tech', color: '#10B981' },
    { name: 'Python', slug: 'python', tagType: 'tech', color: '#10B981' },
    { name: 'MATLAB', slug: 'matlab', tagType: 'tech', color: '#10B981' },
    { name: 'クラウド', slug: 'cloud', tagType: 'tech', color: '#10B981' },
  ];

  console.log('Creating tags...');
  const createdTags: Record<string, number> = {};
  for (const tag of tagData) {
    const [created] = await db.insert(tags).values(tag).returning();
    createdTags[tag.slug] = created.id;
    console.log(`✅ Tag created: ${tag.name}`);
  }

  // ============================================
  // CADソフトウェア
  // ============================================
  const [catia] = await db.insert(aiAssets).values({
    assetType: 'tool',
    name: 'CATIA',
    slug: 'catia',
    shortDescription: '航空宇宙業界標準の3D CADソフトウェア',
    fullDescription: 'Dassault Systèmes社が開発する、航空宇宙業界で広く使用される高度な3D設計・エンジニアリングツール。複雑な衛星構造の設計、解析、製造まで一貫してサポート。',
    officialUrl: 'https://www.3ds.com/products-services/catia/',
    typeSpecificData: {
      platforms: ['desktop'],
      hasFreePlan: false,
      supportsJapanese: true,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  const [solidworks] = await db.insert(aiAssets).values({
    assetType: 'tool',
    name: 'SolidWorks',
    slug: 'solidworks',
    shortDescription: '3D CAD設計ソフトウェア',
    fullDescription: '機械設計および製品開発のための強力な3D CADツール。衛星コンポーネントや地上設備の設計に使用される。',
    officialUrl: 'https://www.solidworks.com/',
    typeSpecificData: {
      platforms: ['desktop'],
      hasFreePlan: false,
      supportsJapanese: true,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  // ============================================
  // シミュレーションツール
  // ============================================
  const [stk] = await db.insert(aiAssets).values({
    assetType: 'tool',
    name: 'STK (Systems Tool Kit)',
    slug: 'stk',
    shortDescription: '衛星軌道シミュレーションツール',
    fullDescription: 'AGI社の宇宙ミッション解析・シミュレーションツール。衛星軌道、通信リンク、センサーカバレッジなどの詳細な解析が可能。',
    officialUrl: 'https://www.agi.com/products/stk',
    typeSpecificData: {
      platforms: ['desktop'],
      hasFreePlan: false,
      supportsJapanese: false,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  const [gmat] = await db.insert(aiAssets).values({
    assetType: 'tool',
    name: 'GMAT',
    slug: 'gmat',
    shortDescription: 'NASAのオープンソース軌道解析ツール',
    fullDescription: 'NASA Goddard Space Flight Centerが開発するオープンソースの軌道計算・ミッション設計ツール。無料で高度な軌道解析が可能。',
    officialUrl: 'https://gmat.gsfc.nasa.gov/',
    documentationUrl: 'https://gmat.gsfc.nasa.gov/docs/',
    typeSpecificData: {
      platforms: ['desktop'],
      hasFreePlan: true,
      supportsJapanese: false,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  const [freeflyer] = await db.insert(aiAssets).values({
    assetType: 'tool',
    name: 'FreeFlyer',
    slug: 'freeflyer',
    shortDescription: '軌道力学解析ソフトウェア',
    fullDescription: 'ai solutions社の宇宙飛行力学解析ツール。高精度な軌道計算、姿勢制御、ミッション設計に使用される。',
    officialUrl: 'https://ai-solutions.com/freeflyer/',
    typeSpecificData: {
      platforms: ['desktop'],
      hasFreePlan: false,
      supportsJapanese: false,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  // ============================================
  // データ分析ツール
  // ============================================
  const [matlab] = await db.insert(aiAssets).values({
    assetType: 'tool',
    name: 'MATLAB',
    slug: 'matlab',
    shortDescription: '数値計算・データ解析プラットフォーム',
    fullDescription: 'MathWorks社の数値計算環境。衛星データ解析、アルゴリズム開発、シミュレーションに広く使用される。',
    officialUrl: 'https://www.mathworks.com/products/matlab.html',
    typeSpecificData: {
      platforms: ['desktop'],
      hasFreePlan: false,
      supportsJapanese: true,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  const [python] = await db.insert(aiAssets).values({
    assetType: 'tool',
    name: 'Python (宇宙データ解析)',
    slug: 'python-space',
    shortDescription: '宇宙データ解析用Pythonライブラリ群',
    fullDescription: 'AstroPy、Poliastro、Skyfield等の宇宙工学向けPythonライブラリ。衛星軌道計算、天文計算、データ解析に使用。',
    officialUrl: 'https://www.astropy.org/',
    documentationUrl: 'https://docs.astropy.org/',
    typeSpecificData: {
      platforms: ['desktop', 'cloud'],
      hasFreePlan: true,
      supportsJapanese: true,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  // ============================================
  // プロジェクト管理
  // ============================================
  const [jira] = await db.insert(aiAssets).values({
    assetType: 'tool',
    name: 'Jira',
    slug: 'jira',
    shortDescription: 'プロジェクト管理・課題追跡ツール',
    fullDescription: 'Atlassian社のプロジェクト管理ツール。宇宙プロジェクトのタスク管理、スプリント計画、バグ追跡に使用される。',
    officialUrl: 'https://www.atlassian.com/software/jira',
    typeSpecificData: {
      platforms: ['web', 'mobile'],
      hasFreePlan: true,
      supportsJapanese: true,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  const [msproject] = await db.insert(aiAssets).values({
    assetType: 'tool',
    name: 'Microsoft Project',
    slug: 'ms-project',
    shortDescription: 'プロジェクトスケジュール管理ツール',
    fullDescription: 'Microsoft社のプロジェクト管理ソフトウェア。複雑な宇宙ミッションのスケジュール管理、リソース配分、ガントチャート作成に使用。',
    officialUrl: 'https://www.microsoft.com/microsoft-365/project/',
    typeSpecificData: {
      platforms: ['desktop', 'web'],
      hasFreePlan: false,
      supportsJapanese: true,
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  // ============================================
  // AIツール（宇宙業界向け）
  // ============================================
  const [chatgptSpace] = await db.insert(aiAssets).values({
    assetType: 'service',
    name: 'ChatGPT',
    slug: 'chatgpt-space',
    shortDescription: 'OpenAIの対話型AIサービス',
    fullDescription: '宇宙業界でも活用されるAIアシスタント。論文要約、技術文書の作成、コーディング支援など幅広く使用される。',
    officialUrl: 'https://chat.openai.com/',
    documentationUrl: 'https://platform.openai.com/docs',
    typeSpecificData: {
      requiresLogin: true,
      hasApi: true,
      supportedRegions: ['global'],
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  const [gemini] = await db.insert(aiAssets).values({
    assetType: 'service',
    name: 'Gemini',
    slug: 'gemini-space',
    shortDescription: 'Googleの大規模言語モデル',
    fullDescription: '長いコンテキストウィンドウにより、長大な技術文書や設計書の解析に適したAIモデル。',
    officialUrl: 'https://gemini.google.com/',
    typeSpecificData: {
      requiresLogin: true,
      hasApi: true,
      supportedRegions: ['global'],
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }).returning();

  // ============================================
  // タグ付け
  // ============================================
  console.log('Assigning tags...');

  // CATIA
  await db.insert(assetTags).values([
    { assetId: catia.id, tagId: createdTags['satellite-design'] },
    { assetId: catia.id, tagId: createdTags['cad'] },
    { assetId: catia.id, tagId: createdTags['satellite-engineer'] },
  ]);

  // SolidWorks
  await db.insert(assetTags).values([
    { assetId: solidworks.id, tagId: createdTags['satellite-design'] },
    { assetId: solidworks.id, tagId: createdTags['cad'] },
    { assetId: solidworks.id, tagId: createdTags['satellite-engineer'] },
  ]);

  // STK
  await db.insert(assetTags).values([
    { assetId: stk.id, tagId: createdTags['orbit-calculation'] },
    { assetId: stk.id, tagId: createdTags['mission-planning'] },
    { assetId: stk.id, tagId: createdTags['simulation'] },
    { assetId: stk.id, tagId: createdTags['systems-engineer'] },
  ]);

  // GMAT
  await db.insert(assetTags).values([
    { assetId: gmat.id, tagId: createdTags['orbit-calculation'] },
    { assetId: gmat.id, tagId: createdTags['mission-planning'] },
    { assetId: gmat.id, tagId: createdTags['systems-engineer'] },
  ]);

  // FreeFlyer
  await db.insert(assetTags).values([
    { assetId: freeflyer.id, tagId: createdTags['orbit-calculation'] },
    { assetId: freeflyer.id, tagId: createdTags['simulation'] },
  ]);

  // MATLAB
  await db.insert(assetTags).values([
    { assetId: matlab.id, tagId: createdTags['data-analysis'] },
    { assetId: matlab.id, tagId: createdTags['matlab'] },
    { assetId: matlab.id, tagId: createdTags['researcher'] },
  ]);

  // Python
  await db.insert(assetTags).values([
    { assetId: python.id, tagId: createdTags['data-analysis'] },
    { assetId: python.id, tagId: createdTags['orbit-calculation'] },
    { assetId: python.id, tagId: createdTags['python'] },
  ]);

  // Jira
  await db.insert(assetTags).values([
    { assetId: jira.id, tagId: createdTags['project-management'] },
    { assetId: jira.id, tagId: createdTags['project-manager'] },
  ]);

  // MS Project
  await db.insert(assetTags).values([
    { assetId: msproject.id, tagId: createdTags['project-management'] },
    { assetId: msproject.id, tagId: createdTags['project-manager'] },
  ]);

  // ChatGPT
  await db.insert(assetTags).values([
    { assetId: chatgptSpace.id, tagId: createdTags['data-analysis'] },
  ]);

  // Gemini
  await db.insert(assetTags).values([
    { assetId: gemini.id, tagId: createdTags['data-analysis'] },
  ]);

  console.log('✅ Space industry tools seeded successfully!');
}

seedSpaceTools()
  .catch((error) => {
    console.error('❌ Seed process failed:', error);
    process.exit(1);
  })
  .then(() => {
    console.log('✅ Seed process completed');
    process.exit(0);
  });

