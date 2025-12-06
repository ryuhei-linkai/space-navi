'use server';

import { addDifyApp } from '@/lib/hub/service';
import { getUser } from '@/lib/db/queries';
import { NewDifyApp } from '@/lib/db/schema';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db/drizzle';
import { teams, teamMembers } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function registerDifyApp(formData: FormData) {
  const user = await getUser();
  if (!user) throw new Error('User not authenticated');

  const name = formData.get('name') as string;
  const description = formData.get('description') as string;
  const mcpEndpoint = formData.get('mcpEndpoint') as string;
  const tagsString = formData.get('tags') as string;
  
  // タグの処理
  const tags = tagsString 
    ? tagsString.split(',').map(t => t.trim()).filter(t => t.length > 0)
    : [];

  // チームIDの取得（簡易的にユーザーが所属する最初のチームを使用）
  const memberInfo = await db.query.teamMembers.findFirst({
    where: eq(teamMembers.userId, user.id),
  });

  // チームがない場合はデフォルトチームを作成するかエラーにするが、
  // ここでは簡略化のためチームID:1をフォールバックとして使用（開発用）
  // 本番では適切なチーム参加フローが必要
  const teamId = memberInfo?.teamId || 1;

  const newApp: NewDifyApp = {
    teamId,
    name,
    description,
    mcpEndpoint,
    tags,
    createdBy: user.id,
  };

  await addDifyApp(newApp);
  revalidatePath('/hub');
}

