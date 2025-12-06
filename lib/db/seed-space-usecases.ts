import { db } from './drizzle';
import { useCases, useCaseSteps, useCaseAssets, aiAssets } from './schema';
import { eq } from 'drizzle-orm';

async function seedSpaceUseCases() {
  console.log('🚀 Seeding Space Industry Use Cases...');

  // テストユーザーを取得
  const testUser = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.email, 'test@test.com'),
  });

  if (!testUser) {
    console.error('❌ Test user not found. Run db:seed first.');
    process.exit(1);
  }

  // 必要なツールを取得
  const chatgpt = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'chatgpt-space'),
  });
  const gemini = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'gemini-space'),
  });
  const gmat = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'gmat'),
  });
  const python = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'python-space'),
  });

  // ============================================
  // ユースケース 1: 論文データベースの構築と検索
  // ============================================
  const [useCase1] = await db
    .insert(useCases)
    .values({
      userId: testUser.id,
      title: '宇宙技術論文のデータベース構築',
      slug: 'space-paper-database',
      shortDescription: 'PDFの論文を一元管理し、AI検索で必要な情報を瞬時に見つける',
      goal: '散在する論文ファイルを整理し、必要な技術情報を素早く検索できるようにする',
      scenarioText: '研究や設計で参照する論文が数百件あり、必要な情報を探すのに時間がかかっている研究者・エンジニア向け。',
      expectedOutcome: '論文検索時間を80%削減。関連情報を横断的に検索可能。',
      difficulty: 'beginner',
      estimatedTime: '30分',
      isPublic: 1,
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (gemini) {
    await db.insert(useCaseAssets).values([
      { useCaseId: useCase1.id, assetId: gemini.id, role: 'primary_service', isRequired: true },
    ]);
  }

  await db.insert(useCaseSteps).values([
    {
      useCaseId: useCase1.id,
      stepNumber: 1,
      stepTitle: '論文PDFをアップロード',
      bodyText: 'TABIモードで新しいナレッジを作成し、論文PDFファイルをドラッグ&ドロップでアップロードします。',
      samplePrompt: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase1.id,
      stepNumber: 2,
      stepTitle: 'AIに質問',
      bodyText: 'アップロードした論文について質問すると、AIが内容を解析して回答します。',
      samplePrompt: 'この論文の主要な発見事項は何ですか？',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase1.id,
      stepNumber: 3,
      stepTitle: '要約やレポートを生成',
      bodyText: '右サイドバーの「要約」エージェントを使って、論文の要約を自動生成できます。',
      samplePrompt: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);

  // ============================================
  // ユースケース 2: ミッション計画書の自動生成
  // ============================================
  const [useCase2] = await db
    .insert(useCases)
    .values({
      userId: testUser.id,
      title: 'ミッション計画書の自動生成',
      slug: 'mission-plan-generation',
      shortDescription: '過去のミッション資料からAIが新しい計画書のドラフトを作成',
      goal: 'ミッション計画書作成時間を50%削減し、過去の知見を活用する',
      scenarioText: '新しい衛星ミッションの計画書を作成する際、過去の類似ミッションを参考にしたいプロジェクトマネージャー向け。',
      expectedOutcome: '計画書作成時間を3日から1.5日に短縮。過去の成功事例を漏れなく反映。',
      difficulty: 'intermediate',
      estimatedTime: '2時間',
      isPublic: 1,
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (chatgpt && gemini) {
    await db.insert(useCaseAssets).values([
      { useCaseId: useCase2.id, assetId: chatgpt.id, role: 'primary_service', isRequired: true },
      { useCaseId: useCase2.id, assetId: gemini.id, role: 'alternative_service', isRequired: false },
    ]);
  }

  await db.insert(useCaseSteps).values([
    {
      useCaseId: useCase2.id,
      stepNumber: 1,
      stepTitle: '過去のミッション計画書をアップロード',
      bodyText: '参考にしたい過去のミッション計画書（PDF、Word）を複数アップロードします。',
      samplePrompt: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase2.id,
      stepNumber: 2,
      stepTitle: 'レポート生成エージェントを実行',
      bodyText: '右サイドバーの「レポート生成」エージェントを選択し、新しいミッションのテーマを入力します。',
      samplePrompt: '地球観測衛星ミッション計画',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase2.id,
      stepNumber: 3,
      stepTitle: '生成された計画書を確認・編集',
      bodyText: 'AIが生成した計画書ドラフトをダウンロードし、必要に応じて編集します。',
      samplePrompt: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);

  // ============================================
  // ユースケース 3: 軌道計算の自動化
  // ============================================
  const [useCase3] = await db
    .insert(useCases)
    .values({
      userId: testUser.id,
      title: 'AIによる軌道計算アシスタント',
      slug: 'orbit-calculation-ai',
      shortDescription: 'Pythonスクリプトの生成と軌道計算の支援',
      goal: '軌道計算の初期設定とコード生成を自動化し、エラーを削減',
      scenarioText: 'GMATやPythonで軌道計算を行う際、初期設定やコードのエラーに時間を取られているエンジニア向け。',
      expectedOutcome: 'セットアップ時間を70%削減。コーディングエラーを大幅に減少。',
      difficulty: 'intermediate',
      estimatedTime: '1時間',
      isPublic: 1,
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (chatgpt && gmat && python) {
    await db.insert(useCaseAssets).values([
      { useCaseId: useCase3.id, assetId: chatgpt.id, role: 'primary_service', isRequired: true },
      { useCaseId: useCase3.id, assetId: gmat.id, role: 'tool', isRequired: false },
      { useCaseId: useCase3.id, assetId: python.id, role: 'tool', isRequired: false },
    ]);
  }

  await db.insert(useCaseSteps).values([
    {
      useCaseId: useCase3.id,
      stepNumber: 1,
      stepTitle: 'GMATやPython軌道計算マニュアルをアップロード',
      bodyText: 'GMAT/Pythonの軌道計算関連ドキュメントやサンプルコードをアップロードします。',
      samplePrompt: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase3.id,
      stepNumber: 2,
      stepTitle: 'AIにコード生成を依頼',
      bodyText: 'チャットで軌道パラメータを指定し、Pythonスクリプトの生成を依頼します。',
      samplePrompt: 'LEO軌道（高度400km、傾斜角51.6度）の衛星軌道をPythonで計算するコードを生成してください',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase3.id,
      stepNumber: 3,
      stepTitle: 'コードを実行・検証',
      bodyText: '生成されたコードを実行し、結果を検証します。エラーがあればAIに修正を依頼。',
      samplePrompt: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);

  console.log('✅ Space industry use cases seeded successfully!');
}

seedSpaceUseCases()
  .catch((error) => {
    console.error('❌ Seed process failed:', error);
    process.exit(1);
  })
  .then(() => {
    console.log('✅ Seed process completed');
    process.exit(0);
  });

