import { stripe } from '../payments/stripe';
import { db } from './drizzle';
import { users, teams, teamMembers, feedSources, useCases } from './schema';
import { hashPassword } from '@/lib/auth/session';

async function createStripeProducts() {
  console.log('Creating Stripe products and prices...');
  // ... (省略: Stripe関連はそのまま) ...
  try {
  const baseProduct = await stripe.products.create({
    name: 'Base',
    description: 'Base subscription plan',
  });

  await stripe.prices.create({
    product: baseProduct.id,
      unit_amount: 800,
    currency: 'usd',
    recurring: {
      interval: 'month',
      trial_period_days: 7,
    },
  });

  const plusProduct = await stripe.products.create({
    name: 'Plus',
    description: 'Plus subscription plan',
  });

  await stripe.prices.create({
    product: plusProduct.id,
      unit_amount: 1200,
    currency: 'usd',
    recurring: {
      interval: 'month',
      trial_period_days: 7,
    },
  });
  console.log('Stripe products and prices created successfully.');
  } catch (error) {
    console.warn('Stripe setup skipped or failed (might be already configured):', error);
  }
}

async function seed() {
  const email = 'test@test.com';
  const password = 'password123'; // Changed to a simpler password for testing
  const passwordHash = await hashPassword(password);

  console.log('Seeding database...');

  // 1. Create Initial User and Team
  let user = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.email, email),
  });

  if (!user) {
    [user] = await db
    .insert(users)
    .values([
      {
          name: 'Test Admin',
        email: email,
        passwordHash: passwordHash,
        role: "owner",
      },
    ])
    .returning();
    console.log('Initial user created:', user.email);
  } else {
    console.log('Initial user already exists:', user.email);
  }

  let team = await db.query.teams.findFirst({
    where: (teams, { eq }) => eq(teams.name, 'Test Team'),
  });

  if (!team) {
    [team] = await db
    .insert(teams)
    .values({
      name: 'Test Team',
    })
    .returning();

  await db.insert(teamMembers).values({
    teamId: team.id,
    userId: user.id,
    role: 'owner',
  });
    console.log('Initial team created:', team.name);
  } else {
    console.log('Initial team already exists:', team.name);
  }

  // 2. Seed Feed Sources (AI Media)
  // 宇宙業界向けRSSソース
  const sources = [
    {
      name: 'NASA Breaking News',
      sourceType: 'rss',
      feedUrl: 'https://www.nasa.gov/rss/dyn/breaking_news.rss',
      category: 'news',
      status: 'published',
      isActive: true,
    },
    {
      name: 'SpaceNews',
      sourceType: 'rss',
      feedUrl: 'https://spacenews.com/feed/',
      category: 'news',
      status: 'published',
      isActive: true,
    },
    {
      name: 'Space.com',
      sourceType: 'rss',
      feedUrl: 'https://www.space.com/feeds/all',
      category: 'news',
      status: 'published',
      isActive: true,
    },
    {
      name: 'JAXA プレスリリース',
      sourceType: 'rss',
      feedUrl: 'https://www.jaxa.jp/rss/press_j.rss',
      category: 'news',
      status: 'published',
      isActive: true,
    },
    {
      name: 'ESA Top News',
      sourceType: 'rss',
      feedUrl: 'https://www.esa.int/rssfeed/Our_Activities/Space_News',
      category: 'news',
      status: 'published',
      isActive: true,
    },
  ];

  console.log('Seeding feed sources...');
  for (const source of sources) {
    const existing = await db.query.feedSources.findFirst({
      where: (fs, { eq }) => eq(fs.name, source.name),
    });
    if (!existing) {
      await db.insert(feedSources).values(source as any);
      console.log(`Added feed source: ${source.name}`);
    }
  }

  // 3. Seed Use Cases
  const dummyUseCases = [
    {
      title: '議事録の要約',
      description: '会議の議事録テキストを入力すると、主要な決定事項とアクションアイテムを抽出して要約します。',
      prompt: '以下の会議の議事録を読んで、1) 議論された主要なトピック、2) 決定事項、3) 次のアクションアイテム（担当者と期限を含む）を箇条書きでまとめてください。\n\n[議事録]',
      executionMode: 'chat',
      status: 'published',
      isPublic: 1,
    },
    {
      title: 'メール返信の作成',
      description: '受信したメールの内容に対して、丁寧で適切な返信メールのドラフトを作成します。',
      prompt: '以下のメールに対して、丁寧なビジネスメールで返信を作成してください。相手の要求を尊重しつつ、こちらの状況（[状況を入力]）を伝えてください。\n\n[受信メール]',
      executionMode: 'chat',
      status: 'published',
      isPublic: 1,
    },
    {
      title: 'アイデアのブレインストーミング',
      description: '特定のテーマについて、多角的な視点から新しいアイデアを10個提案します。',
      prompt: 'テーマ「[テーマ]」について、革新的でユニークなアイデアを10個出してください。それぞれのアイデアについて、1行で簡潔な説明を加えてください。',
      executionMode: 'chat',
      status: 'published',
      isPublic: 1,
    },
    {
      title: 'コードのバグ修正',
      description: '提供されたコードスニペットのバグを特定し、修正案と解説を提供します。',
      prompt: '以下のコードにはバグが含まれている可能性があります。問題点を特定し、修正されたコードと、なぜその修正が必要なのかの解説を提供してください。\n\n```\n[コード]\n```',
      executionMode: 'chat',
      status: 'published',
      isPublic: 1,
    },
    {
      title: 'ブログ記事の構成作成',
      description: '指定されたトピックに基づいて、SEOを意識したブログ記事の構成案（見出し構成）を作成します。',
      prompt: 'トピック「[トピック]」についてのブログ記事を書きたいです。ターゲット読者は「[ターゲット]」です。SEOを意識した魅力的なタイトルと、H2、H3を含む詳細な記事構成案を作成してください。',
      executionMode: 'chat',
      status: 'published',
      isPublic: 1,
    }
  ];

  console.log('Seeding use cases...');
  for (const uc of dummyUseCases) {
    const existing = await db.query.useCases.findFirst({
      where: (t, { eq }) => eq(t.title, uc.title),
    });
    if (!existing) {
      await db.insert(useCases).values({
        userId: user.id,
        ...uc,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);
      console.log(`Added use case: ${uc.title}`);
    }
  }

  // await createStripeProducts(); // Optional: Uncomment if Stripe setup is needed
}

seed()
  .catch((error) => {
    console.error('Seed process failed:', error);
    process.exit(1);
  })
  .finally(() => {
    console.log('Seed process finished.');
    process.exit(0);
  });
