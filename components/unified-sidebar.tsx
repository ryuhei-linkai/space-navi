'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import useSWR from 'swr';
import Image from 'next/image';
import { 
  Sparkles, 
  MessageSquare, 
  Lightbulb,
  Globe,
  Newspaper,
  LayoutGrid,
  Settings,
  ChevronDown,
  ChevronRight,
  Plus,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Target,
  Menu,
  X
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { signOut } from '@/app/(login)/actions';
import { User } from '@/lib/db/schema';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type Conversation = {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export function UnifiedSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isChatHistoryOpen, setIsChatHistoryOpen] = useState(true);
  const [isAIHubOpen, setIsAIHubOpen] = useState(true);
  const [isOpen, setIsOpen] = useState(true);
  const [width, setWidth] = useState(256); // 初期幅: 256px (w-64)
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  
  // スマホでは初期状態を閉じる
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) {
        setIsOpen(false);
      } else {
        setIsOpen(true);
      }
    };
    
    // 初回チェック
    handleResize();
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  const { data: user } = useSWR<User>('/api/user', fetcher);
  const { data: conversationsData } = useSWR<{ conversations: Conversation[] }>(
    '/api/conversations',
    fetcher
  );
  const { data: workflowsData } = useSWR<{ workflows: any[] }>(
    '/api/workflows',
    fetcher,
    {
      refreshInterval: 5000, // 5秒ごとに更新（生成中のワークフローをチェック）
    }
  );

  const conversations = conversationsData?.conversations || [];
  const unreadCount = workflowsData?.workflows?.filter((w: any) => w.isUnread)?.length || 0;

  // リサイズ処理
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      
      const newWidth = e.clientX;
      if (newWidth >= 200 && newWidth <= 400) {
        setWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  const handleNewChat = async () => {
    try {
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '新しい会話' }),
      });

      if (response.ok) {
        const { conversation } = await response.json();
        router.push(`/chat/${conversation.id}`);
      }
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  };

  return (
    <>
      {/* 背景オーバーレイ（スマホのみ） */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 sm:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
      
      {/* サイドバー本体 */}
      <div 
        ref={sidebarRef}
        className={`
          h-screen flex flex-col transition-all duration-300 relative overflow-hidden
          sm:relative sm:h-screen
          fixed inset-y-0 left-0 z-50
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          sm:translate-x-0
        `}
        style={{ 
          backgroundColor: '#f9f8f7',
          width: isOpen ? `${width}px` : '0px',
          minWidth: isOpen ? '200px' : '0px',
        }}
      >
        {isOpen && (
          <>
            {/* ヘッダー */}
            <div className="p-4 flex items-center justify-between flex-shrink-0">
              <Link href="/start" className="flex items-center hover:opacity-80 transition-opacity">
                <div className="w-6 h-6">
                  <Image 
                    src="/images/nabi.png" 
                    alt="SPACE NAVI" 
                    width={24} 
                    height={24}
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="ml-2 text-xl font-semibold text-gray-900" suppressHydrationWarning>SPACE NAVI</span>
              </Link>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-gray-300 rounded-lg transition-colors"
                title="サイドバーを閉じる"
              >
                <PanelLeftClose className="h-5 w-5 text-gray-600" />
              </button>
            </div>

            {/* メインメニュー */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-3 space-y-3">
                {/* NAVIモード（目立たせる） */}
                <Link
                  href="/navi"
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all relative overflow-hidden group ${
                    pathname.startsWith('/navi')
                      ? 'shadow-md'
                      : 'bg-gray-200 text-gray-900 hover:bg-gray-300 hover:shadow-sm'
                  }`}
                  style={pathname.startsWith('/navi') ? {
                    background: 'linear-gradient(135deg, #0080FF 0%, #4DA8FF 100%)',
                  } : {}}
                >
                  {pathname.startsWith('/navi') && (
                    <div 
                      className="absolute inset-0 opacity-30"
                      style={{
                        background: 'linear-gradient(to bottom, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%)',
                      }}
                    />
                  )}
                  <div className="relative z-10 w-6 h-6 flex-shrink-0 flex items-center justify-center">
                    <Image 
                      src="/images/navi.png" 
                      alt="NAVI" 
                      width={20} 
                      height={20}
                      className="object-contain"
                    />
                  </div>
                  <div className={`flex-1 min-w-0 ${pathname.startsWith('/navi') ? 'relative z-10' : ''}`}>
                    <p className={`font-semibold text-sm ${pathname.startsWith('/navi') ? 'text-white' : ''}`}>NAVIモード</p>
                    <p className={`text-xs ${
                      pathname.startsWith('/navi') ? 'text-white/80' : 'text-gray-600'
                    }`}>
                      ヒアリングから始める
                    </p>
                  </div>
                </Link>

                {/* TABIモード（目立たせる） */}
                <Link
                  href="/chat"
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all relative overflow-hidden group ${
                    pathname.startsWith('/chat')
                      ? 'shadow-md'
                      : 'bg-gray-200 text-gray-900 hover:bg-gray-300 hover:shadow-sm'
                  }`}
                  style={pathname.startsWith('/chat') ? {
                    background: 'linear-gradient(135deg, #FF7722 0%, #FFB088 100%)',
                  } : {}}
                >
                  {pathname.startsWith('/chat') && (
                    <div 
                      className="absolute inset-0 opacity-30"
                      style={{
                        background: 'linear-gradient(to bottom, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 100%)',
                      }}
                    />
                  )}
                  <div className="relative z-10 w-6 h-6 flex-shrink-0 flex items-center justify-center">
                    <Image 
                      src="/images/tabi.png" 
                      alt="TABI" 
                      width={20} 
                      height={20}
                      className="object-contain"
                    />
                  </div>
                  <div className={`flex-1 min-w-0 ${pathname.startsWith('/chat') ? 'relative z-10' : ''}`}>
                    <p className={`font-semibold text-sm ${pathname.startsWith('/chat') ? 'text-white' : ''}`}>TABIモード</p>
                    <p className={`text-xs ${
                      pathname.startsWith('/chat') ? 'text-white/80' : 'text-gray-600'
                    }`}>
                      直接チャットする
                    </p>
                  </div>
                </Link>

                {/* 宇宙広場セクション */}
                <div className="pt-2 mt-2 border-t border-gray-200">
                  <button
                    onClick={() => setIsAIHubOpen(!isAIHubOpen)}
                    className="w-full flex items-center justify-between px-3 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5" />
                      <span className="font-medium text-sm" suppressHydrationWarning>宇宙広場</span>
                    </div>
                    {isAIHubOpen ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>

                  {isAIHubOpen && (
                    <div className="mt-2 space-y-1 ml-2">
                      <Link
                        href="/aihub"
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                          pathname === '/aihub'
                            ? 'bg-gray-300 text-gray-900'
                            : 'text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        <Sparkles className="h-4 w-4" />
                        <span className="text-sm">Top</span>
                      </Link>
                      
                      <Link
                        href="/aihub/use-cases"
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                          pathname.startsWith('/aihub/use-cases')
                            ? 'bg-gray-300 text-gray-900'
                            : 'text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        <Globe className="h-4 w-4" />
                        <span className="text-sm">ユースケース広場</span>
                      </Link>
                      
                      <Link
                        href="/aihub/tool-plaza"
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                          pathname.startsWith('/aihub/tool-plaza')
                            ? 'bg-gray-300 text-gray-900'
                            : 'text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        <LayoutGrid className="h-4 w-4" />
                        <span className="text-sm">ツール広場</span>
                      </Link>
                      
                      <Link
                        href="/aihub/media"
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                          pathname.startsWith('/aihub/media')
                            ? 'bg-gray-300 text-gray-900'
                            : 'text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        <Newspaper className="h-4 w-4" />
                        <span className="text-sm">メディア広場</span>
                      </Link>
                    </div>
                  )}
                </div>

                {/* My Flows */}
                <Link
                  href="/my-flows"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors relative ${
                    pathname.startsWith('/my-flows')
                      ? 'bg-gray-300 text-gray-900'
                      : 'text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Target className="h-5 w-5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">My Flows</p>
                    <p className="text-xs text-gray-600">保存済みワークフロー</p>
                  </div>
                  {/* 未読バッジ */}
                  {unreadCount > 0 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center shadow-md">
                      <span className="text-white text-xs font-bold">{unreadCount}</span>
                    </div>
                  )}
                </Link>

                {/* 設定 */}
                <Link
                  href="/dashboard"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                    pathname.startsWith('/dashboard')
                      ? 'bg-gray-300 text-gray-900'
                      : 'text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Settings className="h-5 w-5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">設定</p>
                    <p className="text-xs text-gray-600">アカウント設定</p>
                  </div>
                </Link>

                {/* チャット履歴セクション */}
                <div className="pt-2 mt-2 border-t border-gray-200">
                  <button
                    onClick={() => setIsChatHistoryOpen(!isChatHistoryOpen)}
                    className="w-full flex items-center justify-between px-3 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5" />
                      <span className="font-medium text-sm">チャット履歴</span>
                    </div>
                    {isChatHistoryOpen ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>

                  {isChatHistoryOpen && (
                    <div className="mt-2 space-y-1">
                      <button
                        onClick={handleNewChat}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                        <span>新しいチャット</span>
                      </button>
                      
                      <div className="max-h-64 overflow-y-auto space-y-1">
                        {conversations.slice(0, 10).map((conv) => (
                          <Link
                            key={conv.id}
                            href={`/chat/${conv.id}`}
                            className={`block px-3 py-2 text-sm rounded-lg transition-colors ${
                              pathname === `/chat/${conv.id}`
                                ? 'bg-gray-300 text-gray-900 font-medium'
                                : 'text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            <p className="truncate">
                              {conv.title || '新しい会話'}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* フッター：ユーザー情報 */}
            <div className="p-4 flex-shrink-0">
              {user && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Avatar className="h-8 w-8">
                      <AvatarImage alt={user.name || ''} />
                      <AvatarFallback className="text-xs bg-gray-300 text-gray-700">
                        {user.email.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {user.name || user.email}
                      </p>
                      <p className="text-xs text-gray-600 truncate">{user.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="p-2 hover:bg-gray-300 rounded-lg transition-colors flex-shrink-0"
                    title="ログアウト"
                  >
                    <LogOut className="h-4 w-4 text-gray-600" />
                  </button>
                </div>
              )}
            </div>

            {/* リサイズハンドル（PC のみ） */}
            <div
              className="hidden sm:block absolute top-0 right-0 w-1 h-full cursor-ew-resize hover:bg-gray-400 transition-colors"
              onMouseDown={() => setIsResizing(true)}
              style={{ backgroundColor: 'transparent' }}
            />
          </>
        )}
      </div>

      {/* ハンバーガーメニューボタン（スマホのみ、閉じている時） */}
      {!isOpen && (
        <>
          {/* スマホ用ハンバーガーボタン */}
          <button
            onClick={() => setIsOpen(true)}
            className="sm:hidden fixed top-4 left-4 z-50 p-3 bg-white rounded-lg shadow-lg hover:bg-gray-100 transition-colors"
            title="メニューを開く"
          >
            <Menu className="h-6 w-6 text-gray-900" />
          </button>
          
          {/* PC用開くボタン */}
          <div className="hidden sm:flex items-start p-2" style={{ backgroundColor: '#f9f8f7' }}>
            <button
              onClick={() => setIsOpen(true)}
              className="p-2 hover:bg-gray-300 rounded-lg transition-colors"
              title="サイドバーを開く"
            >
              <PanelLeftOpen className="h-5 w-5 text-gray-600" />
            </button>
          </div>
        </>
      )}
    </>
  );
}
