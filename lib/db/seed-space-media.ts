import { db } from './drizzle';
import { feedSources } from './schema';
import { eq } from 'drizzle-orm';

async function seedSpaceMedia() {
  console.log('🚀 Seeding Space Industry Media Sources...');

  // 既存の宇宙業界向けフィードソースをクリア
  const existingSources = await db.query.feedSources.findMany();
  for (const source of existingSources) {
    await db.delete(feedSources).where(eq(feedSources.id, source.id));
  }

  const spaceFeedSources = [
    {
      name: 'NASA Breaking News',
      sourceType: 'rss',
      feedUrl: 'https://www.nasa.gov/rss/dyn/breaking_news.rss',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['nasa', 'space_exploration', 'astronomy'],
      isActive: true,
      createdAt: new Date(),
    },
    {
      name: 'SpaceNews',
      sourceType: 'rss',
      feedUrl: 'https://spacenews.com/feed/',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['commercial_space', 'satellite', 'launch'],
      isActive: true,
      createdAt: new Date(),
    },
    {
      name: 'Space.com',
      sourceType: 'rss',
      feedUrl: 'https://www.space.com/feeds/all',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['astronomy', 'space_science', 'technology'],
      isActive: true,
      createdAt: new Date(),
    },
    {
      name: 'JAXA プレスリリース',
      sourceType: 'rss',
      feedUrl: 'https://www.jaxa.jp/rss/press_j.rss',
      category: 'news',
      language: 'ja',
      defaultRelevanceTags: ['jaxa', 'japanese_space', 'satellites'],
      isActive: true,
      createdAt: new Date(),
    },
    {
      name: 'ESA Top News',
      sourceType: 'rss',
      feedUrl: 'https://www.esa.int/rssfeed/Our_Activities/Space_News',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['esa', 'european_space', 'missions'],
      isActive: true,
      createdAt: new Date(),
    },
    {
      name: 'Space Industry News',
      sourceType: 'rss',
      feedUrl: 'https://spacenews.com/category/business/feed/',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['business', 'commercial_space', 'industry'],
      isActive: true,
      createdAt: new Date(),
    },
    {
      name: 'Satellite Industry News',
      sourceType: 'rss',
      feedUrl: 'https://spacewatch.global/feed/',
      category: 'news',
      language: 'en',
      defaultRelevanceTags: ['satellites', 'telecommunications', 'earth_observation'],
      isActive: true,
      createdAt: new Date(),
    },
  ];

  console.log('Inserting space industry feed sources...');
  for (const source of spaceFeedSources) {
    await db.insert(feedSources).values(source);
    console.log(`✅ Added: ${source.name}`);
  }

  console.log('✅ Space industry media sources seeded successfully!');
}

seedSpaceMedia()
  .catch((error) => {
    console.error('❌ Seed process failed:', error);
    process.exit(1);
  })
  .then(() => {
    console.log('✅ Seed process completed');
    process.exit(0);
  });

