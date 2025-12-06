import { AppCard } from '@/components/hub/app-card';
import { RegisterAppModal } from '@/components/hub/register-app-modal';
import { getDifyApps } from '@/lib/hub/service';

export default async function HubPage() {
  const apps = await getDifyApps();

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My AI Hub</h1>
          <p className="text-muted-foreground">社内専用のAIツールライブラリ</p>
        </div>
        <RegisterAppModal />
      </div>

      {apps.length === 0 ? (
        <div className="text-center py-20 bg-muted/30 rounded-lg border-2 border-dashed">
          <h3 className="text-lg font-medium text-muted-foreground mb-2">アプリがまだ登録されていません</h3>
          <p className="text-sm text-muted-foreground mb-6">
            右上の「新規追加」ボタンから、Difyアプリを登録して共有しましょう。
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {apps.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      )}
    </div>
  );
}

