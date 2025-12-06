import { db } from '@/lib/db/drizzle';
import { difyApps, NewDifyApp, teams, teamMembers } from '@/lib/db/schema';
import { desc, eq } from 'drizzle-orm';
import { getUser } from '@/lib/db/queries';

export async function getDifyApps(teamId?: number) {
  const user = await getUser();
  if (!user) return [];

  // TODO: 本来はユーザーが所属するチームのIDでフィルタリングすべき
  // 今回は仮の実装として、最初のチームを取得して使用するか、全件取得する
  
  // 簡易実装: 全件取得（本番ではチーム分離が必須）
  const apps = await db
    .select()
    .from(difyApps)
    .orderBy(desc(difyApps.createdAt));
    
  return apps;
}

export async function getDifyAppById(id: number) {
  const [app] = await db
    .select()
    .from(difyApps)
    .where(eq(difyApps.id, id));
  return app;
}

export async function addDifyApp(app: NewDifyApp) {
  const [newApp] = await db
    .insert(difyApps)
    .values(app)
    .returning();
  return newApp;
}

