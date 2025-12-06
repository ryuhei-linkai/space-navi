import { db } from './drizzle';
import { useCases, useCaseAssets, useCaseSteps, aiAssets } from './schema';
import { eq } from 'drizzle-orm';

async function seedUseCases() {
  console.log('🌱 Seeding Use Cases data...');

  // 必要なアセットを取得
  const chatgpt = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'chatgpt'),
  });
  const gpt5 = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'gpt-5'),
  });
  const openai = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'openai'),
  });
  const geminiChat = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'gemini-chat'),
  });
  const gemini30 = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'gemini-3-0-pro'),
  });
  const cursor = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'cursor'),
  });
  const notta = await db.query.aiAssets.findFirst({
    where: eq(aiAssets.slug, 'notta'),
  });

  // ユーザーIDを取得（test@test.com）
  const testUser = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.email, 'test@test.com'),
  });

  if (!testUser) {
    console.error('❌ Test user not found');
    return;
  }

  // ============================================
  // 1. ユースケース: ChatGPTで営業資料を自動生成
  // ============================================
  const [useCase1] = await db
    .insert(useCases)
    .values({
      userId: testUser.id,
      title: 'ChatGPTで営業資料を自動生成',
      slug: 'chatgpt-sales-document',
      shortDescription: 'ChatGPTを使って、顧客情報から営業提案資料を30分で作成',
      goal: '営業資料作成時間を2時間から30分に短縮し、提案の質を向上させる',
      scenarioText: '新規顧客への提案資料作成に毎回2時間以上かかっている営業担当者向け。顧客のニーズや業界情報を整理し、説得力のある提案資料を素早く作成したい。',
      expectedOutcome: '資料作成時間を75%削減（2時間→30分）。顧客ごとにカスタマイズされた高品質な提案資料を作成可能。',
      difficulty: 'beginner',
      estimatedTime: '30分',
      isPublic: 1,
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (chatgpt && gpt5 && openai) {
    await db.insert(useCaseAssets).values([
      { useCaseId: useCase1.id, assetId: chatgpt.id, role: 'primary_service', isRequired: true },
      { useCaseId: useCase1.id, assetId: gpt5.id, role: 'primary_model', isRequired: true },
      { useCaseId: useCase1.id, assetId: openai.id, role: 'provider', isRequired: false },
    ]);
  }

  await db.insert(useCaseSteps).values([
    {
      useCaseId: useCase1.id,
      stepNumber: 1,
      stepTitle: '顧客情報を整理する',
      bodyText: 'まず、顧客の業界、課題、予算、導入時期などの基本情報を箇条書きでまとめます。',
      samplePrompt: '以下の顧客情報をもとに、営業提案資料の構成案を作成してください。\n\n【顧客情報】\n- 業界: SaaS企業\n- 課題: リード獲得コストが高い\n- 予算: 月額50万円\n- 導入時期: 来月から',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase1.id,
      stepNumber: 2,
      stepTitle: '提案資料の骨子を生成',
      bodyText: 'ChatGPTに顧客情報を入力し、提案資料の構成を生成させます。',
      samplePrompt: '上記の構成案をもとに、各スライドの内容を詳細に記載してください。特に、課題解決のストーリーと具体的な導入効果を強調してください。',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase1.id,
      stepNumber: 3,
      stepTitle: 'スライドに落とし込む',
      bodyText: '生成されたコンテンツをPowerPointやGoogleスライドに貼り付け、デザインを調整します。',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);

  console.log('✅ Created use case 1: ChatGPTで営業資料を自動生成');

  // ============================================
  // 2. ユースケース: Cursorでコードレビューを自動化
  // ============================================
  const [useCase2] = await db
    .insert(useCases)
    .values({
      userId: testUser.id,
      title: 'Cursorでコードレビューを自動化',
      slug: 'cursor-code-review',
      shortDescription: 'CursorのAI機能を使って、コードレビューを効率化',
      goal: 'コードレビュー時間を50%削減し、バグ検出率を向上させる',
      scenarioText: 'チーム内でコードレビューに時間がかかり、レビュー待ちでリリースが遅れている開発チーム向け。',
      expectedOutcome: 'レビュー時間を50%削減。潜在的なバグを事前に発見。',
      difficulty: 'intermediate',
      estimatedTime: '15分',
      isPublic: 1,
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (cursor && gpt5) {
    await db.insert(useCaseAssets).values([
      { useCaseId: useCase2.id, assetId: cursor.id, role: 'primary_tool', isRequired: true },
      { useCaseId: useCase2.id, assetId: gpt5.id, role: 'primary_model', isRequired: true },
    ]);
  }

  await db.insert(useCaseSteps).values([
    {
      useCaseId: useCase2.id,
      stepNumber: 1,
      stepTitle: 'CursorでコードをAIに確認させる',
      bodyText: 'Cursorエディタで Cmd+K を押し、「このコードをレビューしてください」と入力します。',
      samplePrompt: 'このコードをレビューして、潜在的なバグ、パフォーマンスの問題、セキュリティリスクを指摘してください。',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase2.id,
      stepNumber: 2,
      stepTitle: '指摘事項を修正',
      bodyText: 'AIが指摘した問題点を確認し、Cursorの自動修正機能を使って改善します。',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);

  console.log('✅ Created use case 2: Cursorでコードレビューを自動化');

  // ============================================
  // 3. ユースケース: Nottaで議事録を自動作成
  // ============================================
  const [useCase3] = await db
    .insert(useCases)
    .values({
      userId: testUser.id,
      title: 'Nottaで議事録を自動作成',
      slug: 'notta-meeting-minutes',
      shortDescription: 'Nottaで会議を文字起こしし、議事録作成を10分で完了',
      goal: '会議後の議事録作成時間をゼロにする',
      scenarioText: '毎週の定例会議の後、議事録作成に30分以上かかっている状況。会議中のメモも追いつかず、重要な発言を見逃すことも。',
      expectedOutcome: '議事録作成時間をほぼゼロに。会議中は議論に集中でき、正確な記録が残る。',
      difficulty: 'beginner',
      estimatedTime: '10分',
      isPublic: 1,
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  if (notta) {
    await db.insert(useCaseAssets).values([
      { useCaseId: useCase3.id, assetId: notta.id, role: 'primary_tool', isRequired: true },
    ]);
  }

  await db.insert(useCaseSteps).values([
    {
      useCaseId: useCase3.id,
      stepNumber: 1,
      stepTitle: 'Nottaで会議を録音',
      bodyText: 'Nottaアプリを起動し、会議開始と同時に録音ボタンを押します。リアルタイムで文字起こしされます。',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase3.id,
      stepNumber: 2,
      stepTitle: 'AI要約機能で議事録を生成',
      bodyText: '会議終了後、Nottaの「AI要約」ボタンを押すと、自動で議事録が生成されます。',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      useCaseId: useCase3.id,
      stepNumber: 3,
      stepTitle: '議事録を共有',
      bodyText: '生成された議事録を確認し、SlackやNotionに共有します。',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);

  console.log('✅ Created use case 3: Nottaで議事録を自動作成');

  console.log('🎉 Use Cases seeding completed!');
}

// 実行
seedUseCases()
  .then(() => {
    console.log('✅ Seeding finished successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  });

