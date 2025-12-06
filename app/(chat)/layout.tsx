import { UnifiedSidebar } from '@/components/unified-sidebar';

export default function ChatLayout({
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
      <div className="flex-1 flex flex-col overflow-hidden">
          {children}
      </div>
    </div>
  );
}
