import { UnifiedSidebar } from '@/components/unified-sidebar';

export default function NaviLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-white">
      {/* サイドバー */}
      <UnifiedSidebar />
      
      {/* 境界線（細い縦線） */}
      <div style={{ width: '0.5px', backgroundColor: '#d1d5db' }} />
      
      {/* メインコンテンツ */}
      <div className="flex-1 overflow-auto">
        <main className="h-full">
        {children}
      </main>
      </div>
    </div>
  );
}
