import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import { getUser, getTeamForUser } from '@/lib/db/queries';
import { SWRConfig } from 'swr';
import { AppLayout } from '@/components/app-layout';

export const metadata: Metadata = {
  title: 'NAVI - やりたい、が動き出す。',
  description: 'AIに何を頼めばいいかわからない、そんなあなたのための新しいAIの入り口。話すだけで、やりたいことが明確になり、AIが実行計画を作り、自動で動き出す。'
};

export const viewport: Viewport = {
  maximumScale: 1
};

const manrope = Manrope({ subsets: ['latin'] });

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`bg-white dark:bg-gray-950 text-black dark:text-white ${manrope.className}`}
    >
      <body className="min-h-[100dvh] bg-gray-50">
        <SWRConfig
          value={{
            fallback: {
              // We do NOT await here
              // Only components that read this data will suspend
              '/api/user': getUser(),
              '/api/team': getTeamForUser()
            }
          }}
        >
          <AppLayout>{children}</AppLayout>
        </SWRConfig>
      </body>
    </html>
  );
}
