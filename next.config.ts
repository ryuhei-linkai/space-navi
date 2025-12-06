import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone', // Docker用の最適化
  experimental: {
    ppr: true,
    clientSegmentCache: true,
    nodeMiddleware: true,
    // Turbopack用の設定
    turbo: {
      resolveAlias: {
        // zod v3/v4 のインポートを zod にエイリアス（v3で統一）
        'zod/v3': 'zod',
        'zod/v4': 'zod',
      },
    },
  },
};

export default nextConfig;
